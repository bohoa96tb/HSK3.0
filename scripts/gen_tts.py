#!/usr/bin/env python3
"""Generate bilingual Vietnamese-Chinese Summary audio via Gemini 3.8 TTS.

Reads GEMINI_API_KEY from `<repo_root>/.env`, calls the Gemini Interactions API
(api_version="v1beta") in a single request with style metadata separated into
`speech_metadata` annotations, and transcodes the returned WAV audio to mono
24 kHz MP3 using ffmpeg.
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

from google import genai

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_MODEL = "gemini-3.8-flash-tts"
LITE_MODEL = "gemini-3.8-flash-lite-tts"
DEFAULT_VOICE = "Kore"
DEFAULT_BITRATE = "64k"
DEFAULT_STYLE = (
    "Giọng giáo viên tiếng Trung - Việt ấm áp, tự nhiên, thân thiện và rõ ràng. "
    "Nói tiếng Việt mạch lạc, nhịp độ vừa phải; khi đọc từ vựng hoặc câu ví dụ "
    "tiếng Trung thì phát âm chuẩn Bắc Kinh, rõ thanh điệu, ngắt nghỉ nhẹ nhàng "
    "trước và sau mỗi ví dụ."
)
DRY_RUN_SAMPLE = (
    "Chào bạn, hôm nay chúng ta cùng ôn tập nhanh bài học nhé. "
    "Ví dụ đầu tiên: 你好，请问你叫什么名字？ "
    "Hãy chú ý phát âm rõ từng thanh điệu."
)


def load_dotenv(env_path: Path) -> dict[str, str]:
    """Parse key=value pairs from a .env file without external dependencies."""
    values: dict[str, str] = {}
    if not env_path.is_file():
        return values

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip()
        if len(val) >= 2 and (
            (val.startswith('"') and val.endswith('"'))
            or (val.startswith("'") and val.endswith("'"))
        ):
            val = val[1:-1]
        if key:
            values[key] = val
    return values


def resolve_api_key() -> str:
    """Resolve GEMINI_API_KEY from `<repo_root>/.env` (falling back to env)."""
    dotenv_values = load_dotenv(REPO_ROOT / ".env")
    api_key = dotenv_values.get("GEMINI_API_KEY") or os.environ.get("GEMINI_API_KEY", "")
    api_key = api_key.strip()
    if not api_key:
        raise RuntimeError(
            "Không tìm thấy GEMINI_API_KEY trong file .env ở thư mục gốc dự án."
        )
    return api_key


def resolve_ffmpeg() -> str:
    """Locate the ffmpeg executable across PATH and common user bin folders."""
    found = shutil.which("ffmpeg")
    if found:
        return found

    candidates = [
        Path.home() / ".local" / "bin" / "ffmpeg.exe",
        Path.home() / ".local" / "bin" / "ffmpeg",
        Path("C:/ffmpeg/bin/ffmpeg.exe"),
    ]
    for candidate in candidates:
        if candidate.is_file():
            return str(candidate)

    raise RuntimeError(
        "Không tìm thấy ffmpeg. Vui lòng cài đặt ffmpeg hoặc thêm vào PATH."
    )


def extract_audio_payload(response: Any) -> tuple[bytes, str, int | None, int | None]:
    """Extract raw audio bytes and metadata from an Interactions API response."""
    audio_obj = getattr(response, "output_audio", None)

    if audio_obj is None:
        steps = getattr(response, "steps", None) or []
        for step in reversed(steps):
            if getattr(step, "type", None) != "model_output":
                continue
            for item in reversed(getattr(step, "content", None) or []):
                if getattr(item, "type", None) == "audio":
                    audio_obj = item
                    break
            if audio_obj is not None:
                break

    if audio_obj is None:
        raise RuntimeError("Phản hồi từ Gemini không có dữ liệu audio (output_audio trống).")

    data = getattr(audio_obj, "data", None)
    if not data:
        uri = getattr(audio_obj, "uri", None)
        raise RuntimeError(
            f"Audio trả về không có inline base64 data (uri={uri!r})."
        )

    audio_bytes = base64.b64decode(data) if isinstance(data, str) else bytes(data)
    mime_type = str(getattr(audio_obj, "mime_type", None) or "audio/wav")
    sample_rate = getattr(audio_obj, "sample_rate", None)
    channels = getattr(audio_obj, "channels", None)
    return audio_bytes, mime_type, sample_rate, channels


def is_rate_limit_error(exc: Exception) -> bool:
    """Return True if the exception represents an HTTP 429 / quota exhaustion."""
    for attr in ("code", "status_code", "http_status"):
        if getattr(exc, attr, None) == 429:
            return True
    name = type(exc).__name__.lower()
    if "ratelimit" in name:
        return True
    msg = str(exc)
    return "429" in msg or "RESOURCE_EXHAUSTED" in msg


def transcode_to_mp3(
    ffmpeg_bin: str,
    audio_bytes: bytes,
    mime_type: str,
    sample_rate: int | None,
    channels: int | None,
    output_path: Path,
    bitrate: str,
) -> None:
    """Transcode returned WAV/PCM bytes to mono 24 kHz MP3 via ffmpeg."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    is_wav = audio_bytes[:4] == b"RIFF" or "wav" in mime_type.lower()

    with tempfile.TemporaryDirectory() as tmp_dir:
        ext = ".wav" if is_wav else ".pcm"
        temp_in = Path(tmp_dir) / f"tts_input{ext}"
        temp_in.write_bytes(audio_bytes)

        cmd = [ffmpeg_bin, "-y"]
        if not is_wav and "l16" in mime_type.lower():
            cmd.extend([
                "-f", "s16le",
                "-ar", str(sample_rate or 24000),
                "-ac", str(channels or 1),
            ])
        cmd.extend([
            "-i", str(temp_in),
            "-ac", "1",
            "-ar", "24000",
            "-b:a", bitrate,
            "-codec:a", "libmp3lame",
            str(output_path),
        ])

        proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if proc.returncode != 0:
            raise RuntimeError(
                f"ffmpeg lỗi (exit {proc.returncode}): {proc.stderr.strip()}"
            )


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Tạo file MP3 Summary song ngữ Việt-Trung bằng Gemini 3.8 TTS."
    )
    parser.add_argument(
        "script_file",
        nargs="?",
        help="Đường dẫn file kịch bản text thuần (UTF-8).",
    )
    parser.add_argument(
        "-o",
        "--output",
        help="Đường dẫn file MP3 đầu ra (vd: audio/summary/hsk2-l09.mp3).",
    )
    parser.add_argument(
        "--lite",
        action="store_true",
        help=f"Chuyển sang model nhẹ {LITE_MODEL} (mặc định: {DEFAULT_MODEL}).",
    )
    parser.add_argument(
        "--voice",
        default=DEFAULT_VOICE,
        help=f"Tên giọng đọc (mặc định: {DEFAULT_VOICE}).",
    )
    parser.add_argument(
        "--bitrate",
        default=DEFAULT_BITRATE,
        help=f"Bitrate MP3 đầu ra (mặc định: {DEFAULT_BITRATE}).",
    )
    parser.add_argument(
        "--style",
        default=DEFAULT_STYLE,
        help="Mô tả tông giọng trong speech_metadata annotation.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Kiểm tra cấu hình, ffmpeg và in payload dự kiến mà không gọi API.",
    )
    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()

    try:
        api_key = resolve_api_key()
        ffmpeg_bin = resolve_ffmpeg()
    except RuntimeError as exc:
        print(f"Lỗi cấu hình: {exc}", file=sys.stderr)
        return 1

    if args.script_file:
        script_path = Path(args.script_file)
        if not script_path.is_file():
            print(f"Lỗi: Không tìm thấy file kịch bản: {script_path}", file=sys.stderr)
            return 1
        script_text = script_path.read_text(encoding="utf-8").strip()
    elif args.dry_run:
        script_text = DRY_RUN_SAMPLE
    else:
        parser.error("Cần truyền đường dẫn file kịch bản (hoặc dùng --dry-run để kiểm tra).")
        return 2

    if not script_text:
        print("Lỗi: Kịch bản rỗng.", file=sys.stderr)
        return 1

    if not args.output and not args.dry_run:
        parser.error("Cần truyền tham số -o / --output cho file MP3 đầu ra.")
        return 2

    output_path = Path(args.output) if args.output else Path("audio/summary/dry-run.mp3")
    model = LITE_MODEL if args.lite else DEFAULT_MODEL

    payload = {
        "model": model,
        "input": [
            {
                "type": "text",
                "text": script_text,
                "annotations": [
                    {
                        "type": "speech_metadata",
                        "style": args.style,
                    }
                ],
            }
        ],
        "response_format": {
            "type": "audio",
            "mime_type": "audio/wav",
        },
        "generation_config": {
            "speech_config": [
                {
                    "voice": args.voice,
                }
            ]
        },
    }

    if args.dry_run:
        masked_key = f"{api_key[:6]}...{api_key[-4:]}" if len(api_key) > 10 else "***"
        summary = {
            "dry_run": True,
            "api_version": "v1beta",
            "api_key_loaded": masked_key,
            "ffmpeg": ffmpeg_bin,
            "output": str(output_path),
            "mp3_encode": {"channels": 1, "sample_rate": 24000, "bitrate": args.bitrate},
            "script_chars": len(script_text),
            "script_words": len(script_text.split()),
            "request": payload,
        }
        print(json.dumps(summary, ensure_ascii=False, indent=2))
        return 0

    client = genai.Client(
        api_key=api_key,
        http_options={
            "api_version": "v1beta",
            "retry_options": {"attempts": 1},
        },
    )

    try:
        response = client.interactions.create(**payload)
    except Exception as exc:
        if is_rate_limit_error(exc):
            print(
                "Lỗi 429 (Rate limit / Quota exceeded): Dừng ngay và không tự động retry. "
                "Vui lòng thử chạy lại với cờ --lite (--lite dùng gemini-3.8-flash-lite-tts).",
                file=sys.stderr,
            )
            return 2
        print(f"Lỗi khi gọi Gemini Interactions API: {exc}", file=sys.stderr)
        return 1

    try:
        audio_bytes, mime_type, sample_rate, channels = extract_audio_payload(response)
        transcode_to_mp3(
            ffmpeg_bin=ffmpeg_bin,
            audio_bytes=audio_bytes,
            mime_type=mime_type,
            sample_rate=sample_rate,
            channels=channels,
            output_path=output_path,
            bitrate=args.bitrate,
        )
    except Exception as exc:
        print(f"Lỗi xử lý audio đầu ra: {exc}", file=sys.stderr)
        return 1

    size_kb = output_path.stat().st_size / 1024
    print(f"Đã tạo audio thành công: {output_path} ({size_kb:.1f} KB, model={model}, voice={args.voice})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

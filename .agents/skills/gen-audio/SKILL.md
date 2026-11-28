---
name: gen-audio
description: Quy trình tạo audio Summary song ngữ Việt-Trung bằng Gemini 3.8 TTS cho lệnh /gen-audio trong dự án HSK3.0.
---

# Skill `/gen-audio` — Tạo audio Summary song ngữ Việt-Trung

Thực hiện đúng theo workflow tại [gen-audio.md](file:///c:/HSK3.0/.agents/workflows/gen-audio.md):

1. **Đọc bài học & vị trí Summary:** Đọc dữ liệu bài học `<id>` trong `data/content.json` và kiểm tra cách gắn audio phần Summary tại `src/app.js` (`sectionSummaryHtml`), `src/audio-review.js`, `schemas/content.schema.json`.
2. **Soạn kịch bản (250–450 từ):** Viết lời đọc song ngữ Việt-Trung thuần văn bản — không Markdown, không ghi chú/chỉ dẫn giọng đọc trong lời thoại, tách câu ngắn, ngắt rõ trước và sau mỗi ví dụ tiếng Trung, bám sát nội dung bài học.
3. **Chốt duyệt bắt buộc:** Dừng lại gửi toàn bộ kịch bản cho người dùng; chỉ chạy tiếp khi người dùng nhắn **"OK"**.
4. **Sinh MP3 & dọn tạm:** Lưu tạm ra `.tmp_<id>_script.txt`, chạy `.venv` Python (`scripts/gen_tts.py .tmp_<id>_script.txt -o audio/summary/<id>.mp3`), rồi xóa `.tmp_<id>_script.txt`. Nếu gặp HTTP 429 thì dừng ngay, không retry, gợi ý dùng `--lite`.
5. **Gắn vào Summary:** Cập nhật đường dẫn tương đối `audio/summary/<id>.mp3` vào dữ liệu/giao diện Summary của bài `<id>` và chạy kiểm tra hợp lệ (`validate.mjs`, `node --test`).

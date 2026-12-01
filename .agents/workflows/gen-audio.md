---
description: Quy trình tạo audio Summary song ngữ Việt-Trung bằng Gemini 3.8 TTS cho một bài học HSK3.0
---

# Quy trình `/gen-audio` — Tạo audio Summary song ngữ Việt-Trung

Quy trình này dùng để tạo file MP3 ôn tập/tóm tắt song ngữ Việt-Trung (`audio/summary/<id>.mp3`) cho một bài học cụ thể (ví dụ `hsk2-l09`) bằng `scripts/gen_tts.py` (Gemini 3.8 TTS Interactions API).

## Bước 1 — Đọc dữ liệu bài học và kiểm tra vị trí gắn Summary

1. Xác định mã bài học `<id>` do người dùng chỉ định (ví dụ: `hsk2-l09`).
2. Đọc dữ liệu bài học trong `data/content.json` (`pilot` hoặc `additionalLessons`) và `writingSets` nếu có, nắm rõ:
   - Tiêu đề bài học, mục tiêu chính.
   - Từ vựng trọng tâm (`prepWords`), điểm ngữ pháp (`knowledgePoints`), hội thoại/mẫu câu (`reader` / `summaryPoints`).
   - Tuyệt đối không bịa thêm từ vựng/ví dụ ngoài nội dung bài học trong `data/content.json` (tuân thủ `AGENTS.md`).
3. Kiểm tra vị trí hiển thị và cấu hình dữ liệu phần Summary hiện tại trong `src/app.js` (`sectionSummaryHtml`), `src/audio-review.js`, và `schemas/content.schema.json`.

## Bước 2 — Soạn kịch bản song ngữ Việt-Trung (250–450 từ)

1. Độ dài mục tiêu: **250–450 từ** (tính tổng cả phần tiếng Việt và tiếng Trung).
2. **Định dạng thuần văn bản để đọc (verbatim transcript):**
   - **Không** chứa ký hiệu Markdown (`**`, `*`, `#`, `` ` ``, `-`, `>`), không chứa ghi chú sân khấu/chỉ dẫn giọng đọc (`[cười]`, `(đọc chậm)`, `Giáo viên:`, `Ví dụ 1:` kiểu gạch đầu dòng).
   - Không đọc tên ký hiệu/dấu câu (`+`, `/`, `→`).
   - Tách câu ngắn, mạch lạc, tự nhiên như giáo viên giảng bài cho người mới học.
   - Ngắt rõ ràng **trước và sau mỗi ví dụ tiếng Trung** (dùng xuống dòng / dấu chấm câu rõ hoặc thẻ `<short pause>` hợp lệ nếu cần, đảm bảo người nghe kịp phân biệt phần giải thích tiếng Việt và câu tiếng Trung).
3. Chỉ giữ đúng nội dung đã xác minh trong bài học.
4. **Đa dạng cách dẫn câu ví dụ (bắt buộc, chốt 2026-11-29):** tuyệt đối không dùng cụm "là như sau" (số lần xuất hiện trong kịch bản phải bằng 0). Thay bằng các câu dẫn ngắn, tự nhiên và luôn thay đổi luân phiên, ví dụ: "Hãy nghe câu mẫu.", "Trong bài ta có câu.", "Ví dụ.", "Chẳng hạn.", "Khi thấy ngại, ta nói." — không lặp lại một mẫu dẫn quá 2 lần trong cùng một kịch bản.
5. **Mọi câu ví dụ tiếng Trung đều phải có câu dịch tiếng Việt đi kèm (bắt buộc, chốt 2026-11-29):** ngay sau mỗi câu tiếng Trung phải có một câu tiếng Việt dịch đúng nghĩa của chính câu đó, lấy từ dữ liệu bài học (`exampleVi` / nghĩa đã kiểm chứng trong `data/content.json`), không dịch tự do thêm ý. Trước khi gửi duyệt, tự kiểm tra từng câu tiếng Trung trong kịch bản đều đã có câu dịch đi kèm, không sót câu nào (kể cả câu tên bài và câu phủ định).
6. **Tên bộ thủ luôn gọi bằng âm Hán-Việt chuẩn (bắt buộc, chốt 2026-11-29):** gọi tên bộ thủ theo mẫu "bộ + âm Hán-Việt", ví dụ: 扌 là bộ Thủ, 木 là bộ Mộc, 口 là bộ Khẩu, 冫 là bộ Băng. Không dùng cách gọi mô tả đời thường kiểu "bộ tay", "bộ hai chấm nước", "bộ chấm nước" trong kịch bản.
7. **Phân biệt "Chữ" và "Từ" theo số âm tiết (bắt buộc, chốt 2026-11-29):** từ vựng 1 âm tiết gọi là "Chữ" (ví dụ: Chữ 远, Chữ 但, Chữ 万); từ vựng từ 2 âm tiết trở lên gọi là "Từ" (ví dụ: Từ 公交车, Từ 车站, Từ 打车, Từ 网上, Từ 外国, Từ 教室, Từ 过来). Không gọi chung mọi mục từ vựng là "Chữ".
8. **Tránh lặp cụm "nghĩa là" trong phần liệt kê từ vựng (bắt buộc, chốt 2026-11-29):** ở phần liệt kê từ vựng, dùng mẫu chấm nghỉ tự nhiên "Chữ/Từ + từ vựng. + nghĩa tiếng Việt." (ví dụ: "Từ 公交车. Xe buýt." / "Chữ 远. Xa.") thay cho mẫu "Chữ/Từ + từ vựng + nghĩa là + nghĩa" lặp lại ở mọi dòng; cụm "nghĩa là" không xuất hiện quá 2 lần trong toàn kịch bản.
9. **Mọi con số trong kịch bản phải viết bằng chữ (bắt buộc, chốt 2026-11-29):** không để chữ số Ả Rập trong câu tiếng Trung lẫn câu tiếng Việt (ví dụ: viết "都十二点了" thay cho "都12点了", viết "Đã mười hai giờ rồi" thay cho "Đã 12 giờ rồi"), để tránh TTS đọc lệch số khi tạo audio.
10. **Không viết công thức bằng ký hiệu chữ cái (bắt buộc, chốt 2026-12-01):** không để các chuỗi ký hiệu kiểu "A A B B", "A一A", "ABAB" trong kịch bản, vì TTS sẽ đọc thành tiếng chuỗi chữ cái khó hiểu. Thay vào đó diễn đạt bằng lời và kèm một ví dụ thật (ví dụ: viết "Tính từ hai âm tiết thì lặp từng chữ một, như 高兴 láy thành 高高兴兴." thay cho "láy theo mẫu A A B B").

## Bước 3 — Dừng lại chờ người dùng duyệt kịch bản (BẮT BUỘC)

1. Gửi **toàn bộ kịch bản nguyên văn** (kèm ước lượng số từ) cho người dùng xem trước.
2. **BẮT BUỘC dừng lại ở đây**, tuyệt đối không gọi `scripts/gen_tts.py` hay tạo file audio trước khi người dùng xác nhận.
3. Chỉ tiếp tục sang Bước 4 khi người dùng nhắn **"OK"** (hoặc yêu cầu sửa xong và xác nhận **"OK"**).

## Bước 4 — Tạo file `audio/summary/<id>.mp3` và dọn file tạm

1. Ghi kịch bản đã được duyệt ra file tạm `.tmp_<id>_script.txt` (UTF-8, tại thư mục gốc repo; file này đã được liệt kê trong `.gitignore`).
2. Chạy `scripts/gen_tts.py` bằng Python trong `.venv`:
   - Windows:
     ```powershell
     .\.venv\Scripts\python.exe scripts/gen_tts.py .tmp_<id>_script.txt -o audio/summary/<id>.mp3
     ```
   - Linux/macOS:
     ```bash
     .venv/bin/python scripts/gen_tts.py .tmp_<id>_script.txt -o audio/summary/<id>.mp3
     ```
   - Các cờ hỗ trợ: `--lite` (chuyển sang `gemini-3.8-flash-lite-tts` nếu gặp lỗi 429), `--voice` (mặc định `Kore`), `--bitrate` (mặc định `64k`), `--dry-run`.
   - Nếu gặp lỗi `429`, **dừng ngay, không tự động retry** và báo người dùng cân nhắc chạy lại với `--lite`.
3. Xóa ngay file tạm `.tmp_<id>_script.txt` sau khi chạy xong (dù thành công hay lỗi, trừ khi cần giữ lại để debug theo yêu cầu).

## Bước 5 — Gắn đường dẫn tương đối vào phần Summary và kiểm tra

1. Cập nhật đường dẫn tương đối `audio/summary/<id>.mp3` vào dữ liệu/giao diện phần Summary của bài `<id>` (trong `data/content.json`, cập nhật `schemas/content.schema.json` nếu thêm trường mới, và nối trình phát audio trong `src/app.js` / `sectionSummaryHtml` hoặc `src/audio-review.js`).
2. Kiểm tra `git status` đảm bảo không còn `.tmp_<id>_script.txt`, không lộ `.env`, và chạy kiểm tra hợp lệ của dự án (`node scripts/validate.mjs`, `node --test tests/*.test.mjs`).

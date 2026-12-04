# PRACTICE_ATTRIBUTION — Hình minh họa Bài 10 HSK 2 (`assets/hsk2-lesson-10/`)

Theo chuẩn D19 & `.agent/rules/lesson-images.md`: mọi hình trong thư mục này đều là tranh raster `.webp` sinh mới bằng pipeline của dự án (`scripts/gen-image-cf.mjs` qua Cloudflare Workers AI `@cf/black-forest-labs/flux-2-klein-4b`) theo cùng Art Direction các bài trước (tuyệt đối không dùng ảnh chụp sách và không dùng `<svg>` vẽ tay). Hai ảnh dùng chung giữ bản sao trùng byte: `wb-p2-soccer.webp` (từ `assets/hsk2-lesson-08/wb-p2-soccer.webp`) và `wb-r1-basketball.webp` (từ `assets/hsk2-lesson-01/wb-r1-basketball.webp`).

| File | Dùng cho | Cảnh mô phỏng | Kích thước | Trạng thái |
| --- | --- | --- | --- | --- |
| `context-exam.webp` | Trang Bắt đầu (ảnh ngữ cảnh) | Phòng học đang thi, học sinh ngồi viết bài, giáo viên đứng phía trước (Textbook tr.084) | 1280×853 | Đã sinh |
| `warm-exam.webp` | Khởi động: 考试 | Nam sinh ngồi bàn viết bài thi, đồng hồ treo tường (Textbook tr.084) | 800×800 | Đã sinh |
| `warm-wrong.webp` | Khởi động: 错 | Tờ giấy có dấu nhân đỏ lớn ở giữa, bút đỏ bên cạnh (Textbook tr.084) | 800×800 | Đã sinh |
| `warm-paper.webp` | Khởi động: 题 | Tờ đề thi có các dòng câu hỏi và bút chì vàng trên bàn (Textbook tr.084) | 800×800 | Đã sinh |
| `warm-notebook.webp` | Khởi động: 本子 | Vở mở có dòng kẻ và cây bút xanh đặt trên (Textbook tr.084) | 800×800 | Đã sinh |
| `warm-door.webp` | Khởi động: 门 | Cánh cửa gỗ sáng hé mở, chậu cây bên cạnh (Textbook tr.084) | 800×800 | Đã sinh |
| `warm-laugh.webp` | Khởi động: 笑 | Hai học sinh cười vui vẻ (Textbook tr.084) | 800×800 | Đã sinh |
| `desc-fork.webp` | Tự luyện nhìn hình: ngã ba đường | Cậu bé đứng trước ngã ba đường công viên, phân vân trái/phải (Textbook tr.092) | 800×800 | Đã sinh |
| `desc-wash.webp` | Tự luyện nhìn hình: rửa tay | Hai bàn tay rửa xà phòng dưới vòi nước (Textbook tr.092) | 800×800 | Đã sinh |
| `desc-rain.webp` | Tự luyện nhìn hình: sắp mưa | Mây mưa kéo tới, những giọt mưa đầu tiên, hai em nhỏ đang chơi (Textbook tr.092) | 800×800 | Đã sinh |
| `desc-cinema.webp` | Tự luyện nhìn hình: rạp phim | Trong rạp, khán giả ngồi trước màn hình lớn sắp chiếu (Textbook tr.092) | 800×800 | Đã sinh |
| `wb-q1-catdoor.webp` | Workbook Nghe Q1 · C (đáp án) | Mèo cam ló đầu sau cánh cửa hé mở (WB tr.091) | 880×587 | Đã sinh |
| `wb-q1-catbed.webp` | Workbook Nghe Q1 · A | Mèo cam ngủ cuộn tròn trên giường chăn xanh (WB tr.091) | 880×587 | Đã sinh |
| `wb-q1-search.webp` | Workbook Nghe Q1 · B | Cậu bé tìm kiếm quanh phòng, mở ngăn kéo bàn (WB tr.091) | 880×587 | Đã sinh |
| `wb-q2-exam.webp` | Workbook Nghe Q2 · C (đáp án) | Học sinh trong lớp lặng lẽ làm bài thi, giáo viên quan sát (WB tr.091) | 880×587 | Đã sinh |
| `wb-q2-dorm.webp` | Workbook Nghe Q2 · B | Hai sinh viên trò chuyện cười đùa trong phòng ký túc (WB tr.091) | 880×587 | Đã sinh |
| `wb-q2-laptop.webp` | Workbook Nghe Q2 · A | Sinh viên ngồi bàn dùng laptop, sách bên cạnh (WB tr.091) | 880×587 | Đã sinh |
| `wb-q3-celebrate.webp` | Workbook Nghe Q3 · B (đáp án) | Nam sinh giơ hai tay ăn mừng, cầm bài thi (WB tr.091) | 880×587 | Đã sinh |
| `wb-q3-study.webp` | Workbook Nghe Q3 · A | Nữ sinh đọc sách ở bàn dưới đèn buổi tối (WB tr.091) | 880×587 | Đã sinh |
| `wb-q3-tired.webp` | Workbook Nghe Q3 · C | Học sinh mệt, gục đầu trên bàn cạnh chồng sách (WB tr.091) | 880×587 | Đã sinh |
| `wb-p2-baozi.webp` | Workbook Nghe Q4–Q6 · A (đáp án Q4) | Xửng tre đựng bánh bao trắng trên bàn ăn (WB tr.092) | 880×587 | Đã sinh |
| `wb-p2-writing.webp` | Workbook Nghe Q4–Q6 · B (đáp án Q6) | Tay viết nét bút vào cuốn vở mở (WB tr.092) | 880×587 | Đã sinh |
| `wb-p2-car.webp` | Workbook Nghe Q4–Q6 · C (đáp án Q5) | Trong ô tô nhìn từ ghế sau, tài xế và hành khách phía trước (WB tr.092) | 880×587 | Đã sinh |
| `wb-p2-soccer.webp` | Workbook Nghe Q4–Q6 · D (ví dụ) | Bản sao trùng byte của `assets/hsk2-lesson-08/wb-p2-soccer.webp` (WB tr.092) | 880×587 | Đã có |
| `wb-r1-notebook.webp` | Workbook Đọc Q11–Q13 · A (đáp án Q12) | Vở gáy xoắn trên bàn học cạnh bút chì (WB tr.093) | 880×587 | Đã sinh |
| `wb-r1-exampaper.webp` | Workbook Đọc Q11–Q13 · B (đáp án Q13) | Nữ sinh mỉm cười giơ bài thi có dấu tick đỏ và sao vàng (WB tr.093) | 880×587 | Đã sinh |
| `wb-r1-backpack.webp` | Workbook Đọc Q11–Q13 · C (đáp án Q11) | Kệ cửa hàng đồ dùng học tập với nhiều ba lô màu sắc (WB tr.093) | 880×587 | Đã sinh |
| `wb-r1-basketball.webp` | Workbook Đọc Q11–Q13 · D (ví dụ) | Bản sao trùng byte của `assets/hsk2-lesson-01/wb-r1-basketball.webp` (WB tr.093) | 880×587 | Đã có |

Quyền: tranh do dự án tạo ra cho mục đích minh họa học tập; việc vẽ lại hình không tạo quyền đối với nội dung câu hỏi, văn bản sách hay audio gốc (ba lớp quyền này vẫn ở trạng thái `unknown` — xem `docs/SOURCE_AUDIT.md`).

# PRACTICE_ATTRIBUTION — Hình minh họa Bài 9 HSK 2 (`assets/hsk2-lesson-09/`)

Theo chuẩn D19 & `.agent/rules/lesson-images.md`: mọi hình trong thư mục này đều là tranh raster `.webp` sinh mới bằng công cụ tạo ảnh (`image-generator` và `scripts/gen-image-cf.mjs` qua Cloudflare Workers AI `@cf/black-forest-labs/flux-2-klein-4b`) theo cùng Art Direction Bài 3 HSK 2 (tuyệt đối không dùng ảnh chụp sách và không dùng `<svg>` vẽ tay). Hai ảnh dùng chung giữ bản sao trùng byte: `wb-p2-soccer.webp` (từ `assets/hsk2-lesson-08/wb-p2-soccer.webp`) và `wb-r1-basketball.webp` (từ `assets/hsk2-lesson-01/wb-r1-basketball.webp`).

| File | Dùng cho | Cảnh mô phỏng | Kích thước | Trạng thái |
| --- | --- | --- | --- | --- |
| `context-milktea.webp` | Trang Bắt đầu (ảnh ngữ cảnh) | Vương Nhất Tuyết cầm cốc trà sữa trò chuyện cùng Lưu Minh ngoài cửa hàng cạnh quán cà phê (Textbook tr.076) | 1280×853 | Đã sinh |
| `warm-coffee.webp` | Khởi động: 咖啡 | Tách cà phê latte trên đĩa nhỏ đặt trên bàn gỗ sáng (Textbook tr.073) | 800×800 | Đã sinh |
| `warm-entrance.webp` | Khởi động: 门口 | Lối cửa ra vào sáng sủa có hai chậu cây xanh hai bên (Textbook tr.073) | 800×800 | Đã sinh |
| `warm-height.webp` | Khởi động: 个子 | Bố đo chiều cao cho bé trai cạnh thước tường không số (Textbook tr.073) | 800×800 | Đã sinh |
| `warm-walk.webp` | Khởi động: 走路 | Chàng trai bước đi bộ trên vỉa hè phố ban ngày (Textbook tr.073) | 800×800 | Đã sinh |
| `desc-classroom.webp` | Tự luyện nhìn hình: phòng học | Học viên ngồi học ở bàn gần cửa lớp học sáng nắng (Textbook tr.081) | 800×800 | Đã sinh |
| `desc-supermarket.webp` | Tự luyện nhìn hình: siêu thị | Lối đi siêu thị sáng sủa với các kệ hàng không nhãn chữ (Textbook tr.081) | 800×800 | Đã sinh |
| `desc-clothes.webp` | Tự luyện nhìn hình: chọn áo | Cô gái mỉm cười so sánh hai chiếc áo trên giá treo gỗ (Textbook tr.081) | 800×800 | Đã sinh |
| `desc-height.webp` | Tự luyện nhìn hình: so chiều cao | Bé trai bên trái thấp hơn bé trai bên phải đứng cạnh thước đo không số (Textbook tr.081) | 800×800 | Đã sinh |
| `wb-q1-girl.webp` | Workbook Nghe Q1 · A | Cô gái mặc áo trắng đứng trong công viên ban ngày (WB tr.083) | 880×587 | Đã sinh |
| `wb-q1-tallboy.webp` | Workbook Nghe Q1 · B (đáp án) | Nam sinh dáng cao đứng ngoài sân gạch tòa nhà ban ngày (WB tr.083) | 880×587 | Đã sinh (CF · flux-2-klein-4b) |
| `wb-q1-gift.webp` | Workbook Nghe Q1 · C | Cô gái mỉm cười mở hộp quà nhỏ trên bàn ăn gỗ sáng (WB tr.083) | 880×587 | Đã sinh |
| `wb-q2-driving.webp` | Workbook Nghe Q2 · A | Phụ nữ lái ô tô trên phố ban ngày (WB tr.083) | 880×587 | Đã sinh |
| `wb-q2-subway.webp` | Workbook Nghe Q2 · B | Bên trong toa tàu điện ngầm sáng sủa không bảng chữ (WB tr.083) | 880×587 | Đã sinh |
| `wb-q2-walking.webp` | Workbook Nghe Q2 · C (đáp án) | Hai người đi bộ qua vạch sang đường buổi sáng nắng (WB tr.083) | 880×587 | Đã sinh (CF · flux-2-klein-4b) |
| `wb-q3-dress.webp` | Workbook Nghe Q3 · A | Cô gái mặc váy trắng đội mũ rơm ngoài đồng cỏ nắng (WB tr.084) | 880×587 | Đã sinh (CF · flux-2-klein-4b) |
| `wb-q3-whitepants.webp` | Workbook Nghe Q3 · B (đáp án) | Quần dài trắng treo gọn trên móc gỗ trong tủ sáng (WB tr.084) | 880×587 | Đã sinh (CF · flux-2-klein-4b) |
| `wb-q3-shirts.webp` | Workbook Nghe Q3 · C | Người đàn ông đứng cạnh giá áo sơ mi trắng trong tiệm sáng (WB tr.084) | 880×587 | Đã sinh (CF · flux-2-klein-4b) |
| `wb-p2-brothers.webp` | Workbook Nghe Q4–Q6 · A (đáp án Q6) | Hai cha con / hai anh em khoác vai so chiều cao (con cao hơn bố) (WB tr.084) | 880×587 | Đã sinh (CF · flux-2-klein-4b) |
| `wb-p2-sofa.webp` | Workbook Nghe Q4–Q6 · B (đáp án Q5) | Cô gái ngồi sofa dùng laptop cạnh chú mèo trắng nhỏ nằm bên cạnh (WB tr.084) | 880×587 | Đã sinh (CF · flux-2-klein-4b) |
| `wb-p2-apple.webp` | Workbook Nghe Q4–Q6 · C (đáp án Q4) | Hai bàn tay rửa quả táo đỏ dưới vòi nước bếp sáng (WB tr.084) | 880×587 | Đã sinh (CF · flux-2-klein-4b) |
| `wb-p2-soccer.webp` | Workbook Nghe Q4–Q6 · D (ví dụ) | Bản sao trùng byte của `assets/hsk2-lesson-08/wb-p2-soccer.webp` (WB tr.084) | 880×587 | Đã có |
| `wb-r1-students.webp` | Workbook Đọc Q11–Q13 · A (đáp án Q13) | Ba học sinh đeo cặp đi bộ cùng nhau tới trường (WB tr.086) | 880×587 | Đã sinh (CF · flux-2-klein-4b) |
| `wb-r1-cafe.webp` | Workbook Đọc Q11–Q13 · B (đáp án Q12) | Cậu bé ngồi bàn ngoài quán cà phê đọc sách cạnh tách cà phê (WB tr.086) | 880×587 | Đã sinh (CF · flux-2-klein-4b) |
| `wb-r1-restaurant.webp` | Workbook Đọc Q11–Q13 · C (đáp án Q11) | Nhà hàng bàn ăn bát đũa bên cạnh tòa nhà trung tâm thương mại ban ngày (WB tr.086) | 880×587 | Đã sinh (CF · flux-2-klein-4b) |
| `wb-r1-basketball.webp` | Workbook Đọc Q11–Q13 · D (ví dụ) | Bản sao trùng byte của `assets/hsk2-lesson-01/wb-r1-basketball.webp` (WB tr.086) | 880×587 | Đã có |

Quyền: tranh do dự án tạo ra cho mục đích minh họa học tập; việc vẽ lại hình không tạo quyền đối với nội dung câu hỏi, văn bản sách hay audio gốc (ba lớp quyền này vẫn ở trạng thái `unknown` — xem `docs/SOURCE_AUDIT.md`).

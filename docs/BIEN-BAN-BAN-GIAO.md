**CÔNG TY CP DỊCH VỤ KỸ THUẬT PHATECO** &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; **CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM**
Số: ……/BBBG-COMPASS &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Độc lập – Tự do – Hạnh phúc

Hải Phòng, ngày …… tháng …… năm 20……

# BIÊN BẢN BÀN GIAO
## Ứng dụng phân tích hộp thư điều hành PHATECO Compass

### I. Thời gian, địa điểm
- Thời gian: ……… giờ, ngày …… / …… / 20……
- Địa điểm: Trụ sở Công ty, 5A/613 Thiên Lôi, Hải Phòng

### II. Thành phần
**Bên giao:** Ông Nguyễn Đức Dũng – Giám đốc Chất lượng (người khởi xướng và chủ trì dự án)

**Bên nhận:**
1. Ông/Bà …………………………… – Chức vụ: ……………………
2. Ông/Bà …………………………… – Chức vụ: ……………………
3. Đại diện IT: ……………………… – Chức vụ: ……………………

### III. Nội dung bàn giao

#### 1. Sản phẩm

| STT | Hạng mục | Mô tả | Vị trí |
|---|---|---|---|
| 1 | Ứng dụng PHATECO Compass (phiên bản 3.0) | Đọc Gmail chế độ chỉ đọc, 5 chuyên mục: Biên bản họp, Trao đổi khách hàng, Dự án, Đấu thầu & báo giá, Chiến lược & đánh giá; Báo cáo tổng hợp; nhận định AI tùy chọn | Kho mã GitHub (địa chỉ ở mục 5) |
| 2 | Tệp chạy trên máy Windows | `Chay-Compass.bat` + `tools/start-compass.ps1` (máy chủ cục bộ http://localhost:8765) | Trong kho mã |
| 3 | Hộp thư mẫu trình diễn | Dữ liệu hư cấu để tập sử dụng, không cần đăng nhập (`index.html?demo`) | `mock/` |
| 4 | Công cụ tạo dữ liệu nền | `tools/build-baseline.js` – đọc thư mục biên bản .doc/.docx thành dữ liệu sẵn | `tools/` |
| 5 | Tài liệu | Hướng dẫn cài đặt (IT), hướng dẫn sử dụng, kiến trúc & thêm chuyên mục, bài học kinh nghiệm, biên bản này | `docs/` |
| 6 | Dữ liệu nội bộ (không có trong kho mã) | Bộ biên bản gốc 12/2021 – 12/2026 đã sắp xếp; dữ liệu nền đã phân tích; đánh giá – khuyến nghị nội bộ | Máy bên giao: `D:\Cong-viec\07_Hop Phateco` – bàn giao trực tiếp khi cần |

#### 2. Hiện trạng tại thời điểm bàn giao
- Đã chạy thử toàn bộ chuyên mục bằng hộp thư mẫu: không lỗi; giao diện hiển thị đúng trên máy tính và điện thoại (rộng 400 px).
- Bộ đọc biên bản đã đối chiếu 64/64 biên bản .doc: khớp hoàn toàn với cách đọc chuẩn.
- **Chưa** có Google OAuth Client ID của công ty → chưa đăng nhập Gmail thật được. Đây là việc IT cần làm trước khi sử dụng (mục IV.1).
- Các chuyên mục Khách hàng, Dự án, Đấu thầu dùng quy tắc từ khóa; độ chính xác cần được kiểm chứng trên hộp thư thật trong 2–4 tuần đầu.

#### 3. Cách lãnh đạo sử dụng (sau khi IT cấu hình)
1. Mở Compass (bấm đúp `Chay-Compass.bat` hoặc địa chỉ web nội bộ).
2. Bấm **Kết nối Gmail** → nhập email công ty → **Đăng nhập và cấp quyền** → Cho phép.
3. Chọn chuyên mục → **Chạy**. Ứng dụng tự tìm thư, tải tệp, phân tích.
4. **Báo cáo** → chọn chuyên mục → **Xuất báo cáo HTML** hoặc **In / lưu PDF**.

#### 4. Nguyên tắc bảo mật
- Compass chỉ xin quyền **đọc** Gmail; không gửi, sửa, xóa thư.
- Thư và kết quả chỉ lưu trong trình duyệt trên máy người dùng; không có máy chủ trung gian.
- Không đưa thư mục `data/`, tệp biên bản hay báo cáo xuất ra lên kho mã hoặc trang công khai.
- Khóa API Claude (nếu dùng) là của từng người, lưu trên máy; chỉ số liệu tổng hợp được gửi khi bấm "Viết nhận định".

#### 5. Địa chỉ kho mã
- Kho chính: https://github.com/phateco/compass (khi được cấp quyền)
- Kho tạm: https://github.com/nguyenducdungvn/ptc-compass

### IV. Việc bên nhận cần thực hiện

| STT | Việc | Người thực hiện | Thời hạn |
|---|---|---|---|
| 1 | Tạo Google OAuth Client ID (Internal, gmail.readonly), điền vào `config.js` theo `docs/HUONG-DAN-CAI-DAT.md` | IT | …… |
| 2 | Chọn cách phát hành (từng máy / máy chủ nội bộ / GitHub Pages) và khai báo địa chỉ trong Google Cloud | IT | …… |
| 3 | Chuyển kho mã về tài khoản tổ chức `phateco` | IT + bên giao | …… |
| 4 | Dùng thử 2–4 tuần, ghi nhận sai lệch của từng chuyên mục | Bên nhận | …… |
| 5 | Ban hành mẫu biên bản có mã đầu việc, trạng thái, hạn cụ thể; gửi bản Word kèm bản scan | Phòng Hành chính | …… |

### V. Ý kiến các bên
……………………………………………………………………………………………………………
……………………………………………………………………………………………………………

Biên bản được lập thành …… bản có giá trị như nhau, mỗi bên giữ …… bản.

| BÊN GIAO | BÊN NHẬN | ĐẠI DIỆN IT |
|:---:|:---:|:---:|
| *(ký, ghi rõ họ tên)* | *(ký, ghi rõ họ tên)* | *(ký, ghi rõ họ tên)* |
| | | |
| **Nguyễn Đức Dũng** | | |

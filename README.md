# PHATECO Compass – La bàn điều hành

Compass đọc hộp thư Gmail công ty (chế độ **chỉ đọc**), tự tìm thư theo từng chuyên mục, tải tệp đính kèm, phân tích và lập báo cáo tổng hợp cho lãnh đạo. Toàn bộ xử lý diễn ra trong trình duyệt của người dùng: không có máy chủ trung gian, không lưu dữ liệu lên kho mã này.

## Chuyên mục

| Chuyên mục | Compass tự làm gì |
|---|---|
| **Biên bản họp** | Tìm thư biên bản giao ban / tổng kết / họp nội bộ, tải tệp .doc/.docx/.pdf, trích sản lượng, PHHĐ, thu hồi, chi, công nợ, hiệu suất thiết bị – nhân sự, toàn bộ đầu việc; đo kỷ luật điều hành (việc lặp lại, không ghi hạn); kiểm tra chất lượng số liệu. |
| **Trao đổi khách hàng** | Gom thư theo đối tác bên ngoài: khối lượng trao đổi, xu hướng 90 ngày, thời gian phản hồi, thư khách đang chờ trả lời, dấu hiệu rủi ro, điểm sức khỏe quan hệ. |
| **Dự án** | Tự gợi ý dự án từ tiêu đề thư (hoặc dùng danh sách nhập tay), xác định giai đoạn chào giá → hợp đồng → triển khai → nghiệm thu → thanh toán, đối tác, tài liệu theo loại, việc chờ, rủi ro. |
| **Đấu thầu & báo giá** | Nhận diện yêu cầu báo giá / mời thầu, báo giá đã gửi, kết quả; tỷ lệ phản hồi, thời gian phản hồi, tỷ lệ thắng, hạn nộp sắp tới. |
| **Chiến lược & đánh giá** | Bối cảnh thị trường Việt Nam, ma trận lĩnh vực mới có trọng số, lộ trình 2027–2030; thêm kết quả 5 năm và chấm điểm quản trị nếu có dữ liệu nội bộ. |
| **Báo cáo tổng hợp** | Gộp các chuyên mục thành một báo cáo HTML / PDF có logo; tùy chọn nhận định do Claude viết. |

## Chạy nhanh

- **Xem thử không cần đăng nhập:** mở `index.html?demo` qua máy chủ cục bộ (hộp thư mẫu hư cấu).
- **Trên Windows:** bấm đúp `Chay-Compass.bat` → trình duyệt mở `http://localhost:8765`.
- **Trang web nội bộ / GitHub Pages:** đưa cả thư mục lên một địa chỉ https, khai báo địa chỉ đó trong Google Cloud (xem hướng dẫn).

Đăng nhập Google chỉ chạy qua `http://localhost` hoặc `https://` – không chạy khi mở tệp trực tiếp (`file://`).

## Tài liệu

- [Hướng dẫn cài đặt cho IT (một lần)](docs/HUONG-DAN-CAI-DAT.md)
- [Hướng dẫn sử dụng cho lãnh đạo](docs/HUONG-DAN-SU-DUNG.md)
- [Biên bản bàn giao](docs/BIEN-BAN-BAN-GIAO.md)
- [Bài học kinh nghiệm](docs/BAI-HOC-KINH-NGHIEM.md)
- [Kiến trúc và cách thêm chuyên mục](docs/KIEN-TRUC.md)

## Cấu trúc

```
index.html            khung ứng dụng
config.js             cấu hình chung (Client ID Google, tên miền nội bộ)
css/compass.css       giao diện
js/engine.js          đọc .doc/.docx, trích chỉ số và đầu việc biên bản
js/analytics.js       phân tích thư: khách hàng, dự án, đấu thầu
js/gmail.js           đăng nhập Google + Gmail API (chỉ đọc) + chế độ trình diễn
js/mod-*.js           các chuyên mục
js/insights-public.js nội dung chiến lược dùng chung
js/app.js             điều hướng, lưu đệm, báo cáo, nhận định AI
mock/                 hộp thư mẫu hư cấu (tools/make_mock.py)
tools/                máy chủ cục bộ Windows, tạo dữ liệu nền từ thư mục biên bản
test/                 kiểm thử bằng Node
data/                 dữ liệu nội bộ – bị .gitignore chặn, không commit
```

## Kiểm thử

```
node test/analytics.test.js
python3 tools/make_mock.py   # tạo lại hộp thư mẫu
```

## Bảo mật

- Quyền Gmail duy nhất: `gmail.readonly`. Compass không gửi, sửa hay xóa thư.
- Thư, tệp và kết quả lưu trong IndexedDB của trình duyệt trên máy người dùng, tách theo tài khoản.
- Khóa API Claude (nếu dùng) chỉ lưu trên máy; khi bấm "Viết nhận định", chỉ số liệu tổng hợp và tiêu đề thư được gửi đi.
- Không commit thư mục `data/`, tệp biên bản hay báo cáo xuất ra.

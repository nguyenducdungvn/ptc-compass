# Thư mục dữ liệu nội bộ (không đưa lên kho mã)

Các tệp tùy chọn trong thư mục này được Compass tự nạp nếu có:

- `baseline.js` – biên bản đã phân tích sẵn (`window.COMPASS_BASELINE = {generated, meetings, docs}`), tạo bằng `node tools/build-baseline.js <thư mục biên bản>`.
- `insights-private.js` – kết quả 5 năm, chấm điểm quản trị, khuyến nghị nội bộ (`window.COMPASS_INSIGHTS_PRIVATE`).

`.gitignore` đã chặn mọi tệp ở đây (trừ README này). Không commit dữ liệu thật của công ty.

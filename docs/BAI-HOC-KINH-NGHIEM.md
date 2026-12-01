# Bài học kinh nghiệm – Dự án PHATECO Compass

Thời gian: 01/12/2026 · Người thực hiện: Nguyễn Đức Dũng cùng trợ lý Claude
Phạm vi: phân tích biên bản họp 12/2021 – 12/2026 từ hộp thư, sau đó mở rộng thành ứng dụng đọc hộp thư cho nhiều chuyên mục.

## 1. Những gì đã làm được

- Tìm và tải về khoảng 100 tệp: giao ban tuần (2021–6/2022), giao ban tháng (7/2022 – nay), tổng kết quý / 6 tháng / năm, họp nội bộ, tài liệu ĐHĐCĐ.
- Trích tự động chuỗi chỉ số tháng (sản lượng, phát hành hóa đơn, thu hồi, chi, công nợ, hợp đồng ký, hiệu suất thiết bị và nhân sự, tuyển dụng) và gần 3.800 đầu việc.
- Lập công cụ phân tích dưới góc độ quản trị, rồi nâng thành **Compass**: tự đăng nhập Gmail, có 4 chuyên mục đọc thư và 1 chuyên mục chiến lược, xuất báo cáo, nhận định AI tùy chọn.

## 2. Về nguồn dữ liệu

1. **Quy ước đặt tiêu đề email là tài sản.** Phòng Hành chính gửi đều đặn với tiêu đề "Biên bản họp giao ban Công ty Tháng MM/YYYY", nên tìm kiếm gần như không sót. Nên giữ và mở rộng quy ước này cho các loại họp khác.
2. **Biên bản scan làm mất bảng số.** PDF scan phải nhận dạng chữ (OCR); chữ đọc được nhưng bảng số bị vỡ. Bản Word cho kết quả chính xác 100%. → Gửi kèm bản Word (hoặc PDF xuất từ Word) cùng bản scan có chữ ký.
3. **Không phải cuộc họp nào cũng có biên bản qua email.** Họp Ban lãnh đạo hằng tuần và họp HĐQT cuối năm chỉ có thư mời / chương trình. Những quyết định quan trọng nhất lại ít dấu vết nhất.
4. **Tệp lớn cần đường tải khác.** Có tệp trên 12 MB vượt giới hạn công cụ trợ lý; Compass dùng Gmail API trực tiếp nên không còn giới hạn này.
5. **Định dạng đổi theo thời gian.** Giao ban chuyển từ tuần sang tháng (7/2022); chỉ số hợp đồng ký và hiệu suất nhân sự chỉ xuất hiện từ 2024–2025. Phân tích chuỗi thời gian phải chấp nhận khoảng trống.

## 3. Về kỹ thuật

1. **Mẫu biên bản chuẩn giúp máy đọc được.** Cấu trúc A (tồn tại kỳ trước) / B (kết luận) / mục La Mã theo phòng ban / cột Trách nhiệm – Thời hạn cho phép tách đầu việc tự động.
2. **Kiểm chứng chéo trước khi tin.** Bộ đọc .doc viết lại bằng JavaScript được đối chiếu với LibreOffice trên 64 biên bản: khớp hoàn toàn. Bài học: mỗi lần đổi cách đọc phải chạy lại phép so sánh này.
3. **Phân loại theo dòng tiêu đề, không theo toàn văn.** Lần đầu phân loại theo từ khóa trong cả văn bản bị nhầm (biên bản tháng có chữ "tổng kết"); chuyển sang đọc dòng "BIÊN BẢN HỌP …" thì đúng 100%.
4. **Số liệu trong biên bản có lỗi chép.** Công cụ phát hiện hai tháng liền có cùng số chi tiền – nhiều khả năng chép từ kỳ trước. Nay có tab *Chất lượng dữ liệu* tự cảnh báo.
5. **`file://` không đăng nhập được Google.** Ứng dụng đăng nhập cần chạy qua `http://localhost` hoặc `https`. Giải pháp: tệp `Chay-Compass.bat` dựng máy chủ cục bộ bằng PowerShell có sẵn trên Windows.

## 4. Về quản trị (phát hiện từ dữ liệu)

1. **Tỷ lệ đầu việc lặp lại là thước đo kỷ luật điều hành tốt.** Tỷ lệ chép lại từ kỳ trước tăng đều qua các năm trong khi mục "tồn tại kỳ trước" thu hẹp: việc chưa xong không bị gọi tên mà được viết lại thành chỉ đạo mới.
2. **Biên bản nên là sổ việc.** Mỗi đầu việc cần mã, hạn cụ thể, trạng thái; họp mở đầu bằng tỷ lệ hoàn thành kỳ trước.
3. **Dòng tiền cần nhịp theo dõi riêng.** Số liệu công nợ, dở dang chưa phát hành hóa đơn và chi – thu đã có sẵn trong biên bản nhưng chưa được đặt thành chỉ tiêu có ngưỡng cảnh báo.
4. **Nhận định chuyên gia phải tách khỏi số đo.** Chấm điểm 1–5 và ma trận lĩnh vực mới là ước lượng để thảo luận; số đo tự cập nhật, nhận định cần người hiệu chỉnh.

## 5. Về bảo mật và chia sẻ

1. **Dữ liệu nội bộ không lên kho mã.** Mã nguồn dùng chung được; số liệu tài chính, biên bản, đánh giá nội bộ để trong `data/` (bị chặn khỏi git).
2. **Đăng trang công khai bị chặn với dữ liệu nhạy cảm** – đúng như mong muốn. Báo cáo chỉ nên chia sẻ qua kênh nội bộ.
3. **Quyền tối thiểu.** Chỉ xin quyền đọc Gmail; ứng dụng Google để chế độ *Internal* để chỉ tài khoản công ty dùng được.
4. **AI chỉ nhận số tổng hợp.** Khi viết nhận định, không gửi nội dung thư hay tệp đính kèm.

## 6. Nếu làm lại

- Thống nhất mẫu biên bản có **mã đầu việc** và **trạng thái** ngay từ đầu.
- Yêu cầu mọi cuộc họp cấp lãnh đạo có biên bản gửi qua email (hoặc lưu trên Base có thể xuất).
- Đặt Client ID Google trước, để lãnh đạo khác dùng được ngay từ ngày đầu.
- Đặt quy ước tiêu đề email cho dự án ("[Mã dự án] nội dung") để chuyên mục Dự án nhận diện chính xác hơn gợi ý tự động.

## 7. Việc tiếp theo đề xuất

| Việc | Người chủ trì gợi ý | Thời hạn |
|---|---|---|
| Tạo Client ID Google, cấu hình `config.js` | IT | 2 tuần |
| Ban hành mẫu biên bản có mã đầu việc + trạng thái | Phòng Hành chính | Q1/2027 |
| Gửi bản Word của các biên bản tổng kết đang là scan | Thư ký các cuộc họp | Q1/2027 |
| Thử Compass với 3–5 lãnh đạo, thu góp ý | Người bàn giao | Q1/2027 |
| Thêm chuyên mục Công nợ & thanh toán, An toàn – sự cố | Nhóm phát triển | Q2/2027 |

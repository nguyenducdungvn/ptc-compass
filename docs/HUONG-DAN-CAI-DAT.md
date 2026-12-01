# Hướng dẫn cài đặt PHATECO Compass (dành cho IT, làm một lần)

Mục tiêu: sau khi làm xong, mỗi lãnh đạo chỉ cần mở Compass, nhập email, bấm **Đăng nhập và cấp quyền** là ứng dụng tự đọc hộp thư và lập báo cáo.

## 1. Tạo Google OAuth Client ID (khoảng 15 phút)

Thực hiện bằng tài khoản quản trị Google Workspace của phateco.com.

1. Vào https://console.cloud.google.com → tạo dự án mới, ví dụ `phateco-compass`, **thuộc tổ chức phateco.com**.
2. **APIs & Services → Library** → tìm **Gmail API** → **Enable**.
3. **APIs & Services → OAuth consent screen** (Google Auth Platform → Branding/Audience):
   - User type: **Internal** (chỉ tài khoản phateco.com dùng được; không cần Google thẩm định ứng dụng).
   - App name: `PHATECO Compass`; logo: `assets/logo.png`; email hỗ trợ: email IT.
   - Data access / Scopes: thêm `https://www.googleapis.com/auth/gmail.readonly`.
4. **Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**, tên `Compass web`.
   - **Authorized JavaScript origins**: thêm mọi địa chỉ sẽ mở Compass, ví dụ
     - `http://localhost:8765` (chạy bằng Chay-Compass.bat trên từng máy)
     - `https://nguyenducdungvn.github.io` (nếu dùng GitHub Pages)
     - `https://compass.phateco.com` (nếu đặt trên máy chủ nội bộ có https)
   - Không cần Redirect URI.
5. Sao chép **Client ID** (dạng `1234-abc.apps.googleusercontent.com`) và điền vào `config.js`:
   ```js
   clientId: '1234-abc.apps.googleusercontent.com',
   ```
   Client ID không phải mật khẩu; có thể để trong mã nguồn.

Nếu Google Workspace có chặn ứng dụng bên thứ ba: **Admin console → Security → Access and data control → API controls → Manage third-party app access** → thêm Client ID ở trên, đặt **Trusted**.

## 2. Chọn cách phát hành

| Cách | Khi nào dùng | Ghi chú |
|---|---|---|
| **A. Chạy trên từng máy** (`Chay-Compass.bat`) | Ít người dùng, không có máy chủ | Sao chép cả thư mục Compass vào máy; bấm đúp tệp .bat. Cần Windows PowerShell (có sẵn). Origin: `http://localhost:8765`. |
| **B. GitHub Pages** | Kho mã công khai hoặc tài khoản GitHub trả phí | Settings → Pages → Branch `main`, thư mục `/`. Chỉ mã nguồn lên mạng, không có dữ liệu. |
| **C. Máy chủ web nội bộ** | Muốn một địa chỉ chung | Bất kỳ máy chủ tĩnh nào có https (IIS, Nginx). Sao chép thư mục, không cần cơ sở dữ liệu. |

Dù chọn cách nào, dữ liệu thư vẫn chỉ nằm trong trình duyệt của từng người.

## 3. Dữ liệu nội bộ tùy chọn (thư mục `data/`)

Không đưa lên kho mã. Đặt trực tiếp trên máy hoặc máy chủ nội bộ:

- `data/baseline.js` – biên bản đã phân tích sẵn, giúp lần đầu không phải tải lại hàng trăm tệp. Tạo bằng:
  ```
  node tools/build-baseline.js "D:\Cong-viec\07_Hop Phateco\01_Bien-ban-goc"
  ```
- `data/insights-private.js` – kết quả 5 năm, chấm điểm quản trị, khuyến nghị nội bộ.

## 4. Nhận định AI (tùy chọn)

Mỗi người có thể nhập khóa API Claude trong **Cài đặt**. Compass chỉ gửi số liệu tổng hợp và tiêu đề thư, không gửi nội dung thư hay tệp. Nếu công ty dùng chung một khóa, nên đặt hạn mức chi tiêu trên console.anthropic.com.

## 5. Kiểm tra sau cài đặt

1. Mở Compass → **Kết nối Gmail** → nhập email → Google hỏi quyền "Xem email của bạn" → Cho phép.
2. Góc trên hiện email màu xanh.
3. Vào **Biên bản họp** → **Chạy**. Nhật ký hiện "Tìm thấy … thư".

## Lỗi thường gặp

| Thông báo | Cách xử lý |
|---|---|
| `idpiframe_initialization_failed` / `origin_mismatch` | Địa chỉ đang mở chưa có trong Authorized JavaScript origins (mục 1.4). |
| "Đăng nhập Google không chạy khi mở tệp trực tiếp" | Đang mở `file://`. Dùng Chay-Compass.bat hoặc địa chỉ web. |
| `access_denied` / "app blocked" | Ứng dụng chưa được Trusted trong Admin console, hoặc consent screen không phải Internal. |
| Cửa sổ đăng nhập không hiện | Trình duyệt chặn popup – cho phép popup cho địa chỉ Compass. |
| Gmail API 403 `accessNotConfigured` | Chưa Enable Gmail API trong dự án Google Cloud. |

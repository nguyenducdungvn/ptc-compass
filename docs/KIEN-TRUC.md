# Kiến trúc PHATECO Compass và cách thêm chuyên mục

## Nguyên tắc

1. **Chạy hoàn toàn trên trình duyệt.** Không có máy chủ ứng dụng; tệp tĩnh có thể đặt ở bất cứ đâu.
2. **Chỉ đọc.** Phạm vi OAuth duy nhất `gmail.readonly`.
3. **Dữ liệu nằm trên máy người dùng** (IndexedDB `compass-v3`, khóa `<email>|<chuyên mục>`).
4. **Mã nguồn tách khỏi dữ liệu nội bộ.** `data/` bị `.gitignore` chặn.

## Luồng xử lý

```
Đăng nhập Google (GIS token client) ─► Gmail API: messages.list(q) ─► messages.get(full) ─► chuẩn hóa thư
        └─ chế độ trình diễn: mock/mock-data.js                        │
                                                                       ▼
                                   chuyên mục.run(api)  ─► kết quả + thư đã tải ─► IndexedDB
                                                                       │
                     chuyên mục.render(kết quả) ◄──────────────────────┘
                     chuyên mục.report(kết quả)  ─► báo cáo HTML / in PDF
                     chuyên mục.digest(kết quả)  ─► Claude API (tùy chọn) ─► nhận định
```

Lần cập nhật sau chỉ tải thư chưa có trong bộ đệm (so theo id thư).

## Thư chuẩn hóa (`CompassGmail.normalize`)

```js
{ id, threadId, date /*ISO*/, labels, from: {name,email}, to: [...], cc: [...],
  subject, snippet, body /*văn bản, đã cắt phần trích dẫn*/, attachments: [{id, filename, mimeType, size}] }
```

## Đọc biên bản (`js/engine.js`)

- `.doc` (Word 97–2003): tự đọc cấu trúc CFB và bảng mảnh văn bản (piece table), không cần thư viện.
- `.docx`: giải nén `word/document.xml` bằng `DecompressionStream`.
- `.pdf`: pdf.js (tải từ cdnjs khi cần); PDF scan không có lớp chữ → báo lỗi, chỉ ghi danh mục.
- `analyze(text)`: nhận loại biên bản theo dòng tiêu đề, trích KPI bằng biểu thức chính quy theo mẫu biên bản PHATECO (A – tồn tại kỳ trước, B – kết luận, mục La Mã theo phòng ban, cột Trách nhiệm / Thời hạn).
- `build(meetings)`: gộp thành chuỗi tháng, danh sách đầu việc, đánh dấu việc lặp lại (Jaccard ≥ 0,6 so với kỳ trước).

Đã kiểm chứng: 64/64 biên bản .doc cho kết quả KPI và số đầu việc trùng khớp với cách đọc bằng LibreOffice.

## Thêm một chuyên mục mới

Tạo `js/mod-ten.js` và thêm `<script>` vào `index.html` trước `js/app.js`:

```js
(function (G) {
  const { esc, kpis, table } = G.UI; const MODS = G.CompassModules = G.CompassModules || [];
  MODS.push({
    id: 'congno', name: 'Công nợ qua email', short: 'Công nợ', max: 2000,
    blurb: 'Theo dõi thư đối chiếu, đề nghị thanh toán, nhắc nợ.',
    defaultQuery: () => '("đối chiếu công nợ" OR "đề nghị thanh toán" OR invoice) newer_than:1y',
    async run(api) {                     // api.query, api.max, api.prev, api.gmail, api.log, api.progress
      const ids = await api.gmail.list(api.query, api.max);
      const msgs = await api.gmail.getMany(ids, (d, n) => api.progress(d / n));
      return { msgs, summary: msgs.length + ' thư' };
    },
    render(c, el, api) { el.innerHTML = kpis([[c.msgs.length, 'Thư']]); },
    report(c, api) { return [{ h: 'Tổng quan', html: kpis([[c.msgs.length, 'Thư']]) }]; },
    digest(c) { return { thu: c.msgs.length }; }
  });
})(window);
```

Gợi ý chuyên mục tiếp theo: Công nợ & thanh toán, An toàn – sự cố (HSE), Nhân sự – tuyển dụng (thư ứng viên), Chứng chỉ sắp hết hạn, Thiết bị – hiệu chuẩn.

## Kiểm thử

- `node test/analytics.test.js` – chạy phân tích trên hộp thư mẫu.
- Mở `index.html?demo` qua máy chủ cục bộ để chạy toàn bộ giao diện không cần đăng nhập.
- `python3 tools/make_mock.py` – sinh lại hộp thư mẫu (cần `python-docx`).

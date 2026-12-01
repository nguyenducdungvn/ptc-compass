"""Tạo hộp thư MẪU (hư cấu) cho chế độ trình diễn và kiểm thử: mock/mock-data.js
Mọi tên công ty, người, số liệu đều là giả lập. Chạy: python3 tools/make_mock.py"""
import base64, io, json, random, datetime as dt
from docx import Document

random.seed(7)
ME = 'giamdoc@congty-mau.vn'
INT = ['kinhdoanh@congty-mau.vn', 'ketoan@congty-mau.vn', 'kythuat@congty-mau.vn', 'hanhchinh@congty-mau.vn']
CUS = {
    'locdau-a.vn': ('Nhà máy Lọc dầu A', ['Trần Văn An', 'Lê Thu Hà']),
    'dienkhi-b.vn': ('Điện khí B', ['Phạm Minh Đức']),
    'dongtau-c.vn': ('Đóng tàu C', ['Nguyễn Hữu Tài', 'Vũ Lan']),
    'khaithac-d.com': ('Khai thác dầu khí D', ['John Miller']),
    'nhietdien-e.vn': ('Nhiệt điện E', ['Đỗ Quang Huy']),
}
msgs, atts = [], {}
mid = [0]

def addr(e, n=''):
    return {'name': n, 'email': e}

def msg(thread, ago, frm, to, subject, body, files=()):
    mid[0] += 1; i = f'm{mid[0]:04d}'
    a = []
    for fn, data in files:
        aid = f'a{mid[0]:04d}{len(a)}'; atts[aid] = base64.urlsafe_b64encode(data).decode()
        a.append({'id': aid, 'filename': fn, 'mimeType': 'application/octet-stream', 'size': len(data)})
    msgs.append({'id': i, 'threadId': thread, 'ago': ago + random.random() * 0.4, 'labels': [], 'from': frm, 'to': to, 'cc': [], 'subject': subject,
                 'snippet': body[:140], 'body': body, 'attachments': a})

def ext(dom, k=0):
    n = CUS[dom][1][k % len(CUS[dom][1])]; return addr(f'{n.split()[-1].lower()}@{dom}', n)

T = [0]
def thread():
    T[0] += 1; return f't{T[0]:03d}'

# --- Dự án & khách hàng ---
P = [('locdau-a.vn', 'Kiểm tra PAUT lò phản ứng R-101', 300), ('dienkhi-b.vn', 'Giám sát chế tạo bồn LNG T-02', 210),
     ('dongtau-c.vn', 'Đo chiều dày tàu Hải Âu', 150), ('khaithac-d.com', 'Đánh giá FFS giàn WHP-3', 120), ('nhietdien-e.vn', 'Kiểm tra ống lò hơi tổ máy 2', 80)]
for dom, pj, start in P:
    t = thread(); c = ext(dom)
    msg(t, start, c, [addr(ME)], f'Đề nghị báo giá dự án {pj}', f'Kính gửi Quý công ty, đề nghị báo giá dự án {pj}. Hạn nộp báo giá: 15/{random.randint(1,12)}/2026.')
    msg(t, start - 2, addr('kinhdoanh@congty-mau.vn', 'Phòng Kinh doanh'), [c], f'RE: Đề nghị báo giá dự án {pj}', 'Chúng tôi gửi báo giá kèm theo.', [(f'Bao gia {pj}.pdf', b'%PDF-1.4 mau')])
    t2 = thread()
    msg(t2, start - 20, c, [addr(ME)], f'Hợp đồng dự án {pj}', 'Gửi quý công ty dự thảo hợp đồng / PO.', [(f'Hop dong {pj}.docx', b'PK mau')])
    msg(t2, start - 22, addr(ME), [c], f'RE: Hợp đồng dự án {pj}', 'Đã ký, gửi lại bản scan.')
    t3 = thread()
    msg(t3, start - 35, addr('kythuat@congty-mau.vn', 'Phòng Kỹ thuật'), [c], f'Kế hoạch huy động nhân sự dự án {pj}', 'Kế hoạch triển khai và quy trình kiểm tra.', [('Procedure NDT.pdf', b'%PDF mau')])
    msg(t3, start - 36, c, [addr('kythuat@congty-mau.vn')], f'RE: Kế hoạch huy động nhân sự dự án {pj}', 'Đồng ý kế hoạch.')
    if start > 100:
        t4 = thread()
        msg(t4, start - 70, addr('kythuat@congty-mau.vn'), [c], f'Báo cáo kết quả kiểm tra dự án {pj}', 'Gửi báo cáo kết quả.', [('Report final.pdf', b'%PDF mau')])
        msg(t4, start - 75, c, [addr('kythuat@congty-mau.vn')], f'RE: Báo cáo kết quả kiểm tra dự án {pj}', 'Đề nghị làm biên bản nghiệm thu, xác nhận khối lượng.')
        t5 = thread()
        msg(t5, start - 100, addr('ketoan@congty-mau.vn', 'Kế toán'), [c], f'Hóa đơn và đề nghị thanh toán dự án {pj}', 'Gửi hóa đơn, đề nghị thanh toán.', [('Hoa don 0012.pdf', b'%PDF mau')])
        if dom in ('locdau-a.vn', 'dienkhi-b.vn'):
            msg(t5, start - 140, addr('ketoan@congty-mau.vn'), [c], f'RE: Hóa đơn và đề nghị thanh toán dự án {pj}', 'Công nợ đã quá hạn 45 ngày, đề nghị quý công ty thanh toán gấp.')
    if dom == 'dongtau-c.vn':
        t6 = thread(); msg(t6, 12, ext(dom, 1), [addr(ME)], f'Khiếu nại chậm tiến độ dự án {pj}', 'Đội kiểm tra đến chậm 2 ngày, đề nghị giải trình.')
    if dom == 'nhietdien-e.vn':
        t7 = thread(); msg(t7, 9, ext(dom), [addr(ME)], f'Yêu cầu bổ sung nhân sự dự án {pj}', 'Đề nghị bổ sung 2 kỹ thuật viên ECT trong tuần tới.')

# --- Đấu thầu & báo giá thêm ---
for k in range(14):
    dom = random.choice(list(CUS)); c = ext(dom); t = thread(); ago = random.randint(5, 330)
    subj = random.choice(['Mời chào giá dịch vụ UTM', 'Request for quotation - NDT services', 'Thư mời thầu gói kiểm tra định kỳ', 'Yêu cầu báo giá kiểm tra bồn bể'])
    msg(t, ago, c, [addr('kinhdoanh@congty-mau.vn')], f'{subj} #{k+1}', f'Hạn nộp: {random.randint(1,28)}/{random.randint(1,12)}/2026. Đề nghị gửi báo giá.')
    if random.random() < 0.7:
        msg(t, ago - 2, addr('kinhdoanh@congty-mau.vn'), [c], f'RE: {subj} #{k+1}', 'Gửi báo giá.', [(f'Bao gia {k+1}.pdf', b'%PDF')])
        r = random.random()
        if ago > 40 and r < 0.35:
            msg(t, ago - 30, c, [addr('kinhdoanh@congty-mau.vn')], f'RE: {subj} #{k+1}', 'Chúng tôi xin thông báo quý công ty đã trúng thầu, PO sẽ gửi sau.')
        elif ago > 40 and r < 0.6:
            msg(t, ago - 30, c, [addr('kinhdoanh@congty-mau.vn')], f'RE: {subj} #{k+1}', 'Rất tiếc báo giá của quý công ty không trúng thầu lần này.')

# --- Biên bản họp giao ban (6 tháng, số liệu giả) ---
def minute(month, year, sl, phhd, th, chi, cn, ndt, repeat):
    d = Document(); d.add_paragraph('CÔNG TY CỔ PHẦN MẪU')
    d.add_paragraph(f'Hà Nội, ngày 03 tháng {month:02d} năm {year}')
    d.add_paragraph(f'BIÊN BẢN HỌP GIAO BAN CÔNG TY THÁNG {month:02d} NĂM {year}')
    d.add_paragraph('IV/Nội dung:')
    t = d.add_table(rows=0, cols=4)
    def row(*c):
        r = t.add_row().cells
        for i, v in enumerate(c): r[i].text = v
    pm, py = (month - 1, year) if month > 1 else (12, year - 1)
    row('STT', 'Nội dung công việc', 'Trách nhiệm', 'Thời hạn')
    row('A', 'ĐIỂM TỒN TẠI BIÊN BẢN HỌP KỲ TRƯỚC', '', '')
    row('1', 'Hoàn thiện hồ sơ thanh toán dự án lò phản ứng R-101', 'Mr An', f'T{month:02d}/{str(year)[2:]}')
    row('B', f'KẾT LUẬN HỌP THÁNG {month:02d}/{year}', '', '')
    row('I', 'Phòng Kinh doanh', '', '')
    row('1', f'Sản lượng tháng {pm:02d}/{str(py)[2:]}: ~ {sl} tỷ đồng', '', '')
    row('2', f'- Giá trị PHHĐ T{pm:02d}/{str(py)[2:]} (cả VAT): ~ {phhd} tỷ đồng (đạt ~{random.randint(70,120)}% KH)\n- Thu hồi công nợ T{pm:02d}/{str(py)[2:]}: ~ {th} tỷ đồng (đạt ~{random.randint(60,120)}% KH)', '', '')
    row('3', 'Tăng cường marketing, tìm kiếm khách hàng mới lĩnh vực điện khí LNG.', 'P.KD', 'Thường xuyên')
    row('4', f'Hiệu suất sử dụng thiết bị NDT công nghệ cao T{pm:02d}/{str(py)[2:]}: {ndt}%', '', '')
    row('II', 'Phòng Kế toán', '', '')
    row('1', f'Công nợ phải thu hồi: ~ {cn} tỷ đồng trong đó công nợ thu hồi dần: ~ {cn-3} tỷ đồng.', '', '')
    row('2', f'- Chi T{pm:02d}/{str(py)[2:]}: ~ {chi} tỷ đồng', '', '')
    row('3', 'Rà soát và thúc giục các phòng ban làm thanh toán chi phí, hoàn tạm ứng đúng hạn.' if repeat else f'Lập kế hoạch dòng tiền tháng {month}.', 'P.Kế toán', 'Thường xuyên' if repeat else f'T{month:02d}/{str(year)[2:]}')
    row('III', 'Phòng Hành chính', '', '')
    row('1', f'Tuyển dụng: 02 kỹ sư, 03 kỹ thuật viên. Tỷ lệ tuyển dụng nhân sự đạt {random.randint(40,80)}% so với yêu cầu.', 'P.HC', '')
    row('2', 'Tổ chức đào tạo an toàn lao động cho nhân sự mới.', 'P.HC', f'T{month:02d}/{str(year)[2:]}')
    row('IV', 'Ngành Hàng hải', '', '')
    row('1', f'Hiệu suất sử dụng nhân sự tháng {pm:02d}/{py}: {random.randint(60,80)}%', '', '')
    row('2', 'Chuẩn bị hồ sơ thầu kiểm tra tàu Hải Âu.', 'Ngành HH', 'ASAP')
    d.add_paragraph('Cuộc họp kết thúc vào hồi 11h cùng ngày.')
    b = io.BytesIO(); d.save(b); return b.getvalue()

data = [(6, 2026, 31.2, 28.4, 25.1, 30.2, 88, 18, 0), (7, 2026, 35.6, 40.1, 30.5, 33.0, 95, 21, 1), (8, 2026, 29.8, 26.0, 33.2, 35.4, 101, 17, 1),
        (9, 2026, 42.3, 38.7, 28.9, 39.1, 112, 24, 1), (10, 2026, 47.0, 52.5, 41.0, 44.2, 118, 26, 1), (11, 2026, 51.4, 49.8, 39.5, 52.7, 126, 22, 1)]
today = dt.date(2026, 12, 1)
for (mo, y, sl, ph, th, chi, cn, ndt, rep) in data:
    ago = (today - dt.date(y, mo, 3)).days
    msg(thread(), ago, addr('hanhchinh@congty-mau.vn', 'Phòng Hành chính'), [addr(ME)], f'Biên bản họp giao ban Công ty Tháng {mo:02d}/{y}',
        f'Kính gửi các anh chị, gửi biên bản họp giao ban tháng {mo:02d}/{y}.', [(f'T{mo:02d}-{y}.docx', minute(mo, y, sl, ph, th, chi, cn, ndt, rep))])
# thư rác/không liên quan
for k in range(6):
    msg(thread(), random.randint(1, 200), addr('newsletter@shop.vn', 'Shop'), [addr(ME)], 'Khuyến mãi cuối tuần', 'Giảm giá 50%')

out = {'note': 'Hộp thư MẪU hư cấu cho chế độ trình diễn. Không phải dữ liệu thật.', 'messages': msgs, 'attachments': atts}
js = ('/* Hộp thư MẪU hư cấu – chỉ dùng cho chế độ trình diễn và kiểm thử. */\n(function(){const D=' + json.dumps(out, ensure_ascii=False) +
      ';const now=Date.now();D.messages.forEach(m=>{m.date=new Date(now-m.ago*864e5).toISOString();delete m.ago;});window.COMPASS_MOCK=D;})();\n')
open('mock/mock-data.js', 'w').write(js)
print(len(msgs), 'thư,', len(atts), 'tệp đính kèm')

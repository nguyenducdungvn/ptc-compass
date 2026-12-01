/* PHATECO Compass – bộ đọc biên bản (.doc/.docx/.txt) và trích xuất chỉ số, đầu việc.
   Dùng chung cho trình duyệt và Node (dựng dữ liệu gốc). */
(function (G) {
  'use strict';
  // ---------- Đọc .doc (Word 97-2003): CFB + bảng mảnh văn bản ----------
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function readCFB(buf) {
    const b = buf;
    if (u32(b, 0) !== 0xE011CFD0) throw new Error('Không phải tệp Word 97-2003');
    const ss = 1 << u16(b, 0x1E), mss = 1 << u16(b, 0x20);
    const nFat = u32(b, 0x2C), dirStart = u32(b, 0x30), cutoff = u32(b, 0x38);
    const mfStart = u32(b, 0x3C), nMf = u32(b, 0x40); let difStart = u32(b, 0x44), nDif = u32(b, 0x48);
    const sec = s => 512 + s * ss;
    const fatSecs = [];
    for (let i = 0; i < 109 && fatSecs.length < nFat; i++) fatSecs.push(u32(b, 0x4C + i * 4));
    while (nDif-- > 0 && difStart < 0xFFFFFFFA) { const o = sec(difStart); for (let i = 0; i < ss / 4 - 1 && fatSecs.length < nFat; i++) fatSecs.push(u32(b, o + i * 4)); difStart = u32(b, o + ss - 4); }
    const fat = []; fatSecs.forEach(s => { const o = sec(s); for (let i = 0; i < ss / 4; i++) fat.push(u32(b, o + i * 4)); });
    const chain = (st, f) => { const r = []; let s = st, g = 0; while (s < 0xFFFFFFFA && g++ < 1e6) { r.push(s); s = f[s]; } return r; };
    const readBig = (st, size) => { const c = chain(st, fat), out = new Uint8Array(c.length * ss); c.forEach((s, i) => out.set(b.subarray(sec(s), sec(s) + ss), i * ss)); return size != null ? out.subarray(0, size) : out; };
    const dir = readBig(dirStart), ents = [];
    for (let o = 0; o + 128 <= dir.length; o += 128) { const nl = u16(dir, o + 64); let name = ''; for (let i = 0; i < nl / 2 - 1; i++) name += String.fromCharCode(u16(dir, o + i * 2)); ents.push({ name, type: dir[o + 66], start: u32(dir, o + 116), size: u32(dir, o + 120) }); }
    const root = ents[0]; const ministream = root ? readBig(root.start, root.size) : new Uint8Array();
    const mfat = []; if (nMf) { const m = readBig(mfStart); for (let i = 0; i < m.length / 4; i++) mfat.push(u32(m, i * 4)); }
    return function get(name) {
      const e = ents.find(x => x.name === name && x.type === 2); if (!e) return null;
      if (e.size < cutoff) { const c = chain(e.start, mfat), out = new Uint8Array(c.length * mss); c.forEach((s, i) => out.set(ministream.subarray(s * mss, s * mss + mss), i * mss)); return out.subarray(0, e.size); }
      return readBig(e.start, e.size);
    };
  }
  const CP1252 = { 0x80: 8364, 0x82: 8218, 0x83: 402, 0x84: 8222, 0x85: 8230, 0x86: 8224, 0x87: 8225, 0x88: 710, 0x89: 8240, 0x8A: 352, 0x8B: 8249, 0x8C: 338, 0x8E: 381, 0x91: 8216, 0x92: 8217, 0x93: 8220, 0x94: 8221, 0x95: 8226, 0x96: 8211, 0x97: 8212, 0x98: 732, 0x99: 8482, 0x9A: 353, 0x9B: 8250, 0x9C: 339, 0x9E: 382, 0x9F: 376 };
  function docText(buf) {
    const get = readCFB(buf); const wd = get('WordDocument'); if (!wd) throw new Error('Thiếu WordDocument');
    const flags = u16(wd, 0x0A); const tbl = get((flags & 0x0200) ? '1Table' : '0Table');
    // FibRgFcLcb97: fcClx ở chỉ số 33
    const csw = u16(wd, 32), rgwEnd = 34 + csw * 2, cslw = u16(wd, rgwEnd), lwEnd = rgwEnd + 2 + cslw * 4;
    const fcLcb = lwEnd + 2; const fcClx = u32(wd, fcLcb + 33 * 8), lcbClx = u32(wd, fcLcb + 33 * 8 + 4);
    const ccpText = u32(wd, rgwEnd + 2 + 3 * 4);
    let clx = tbl.subarray(fcClx, fcClx + lcbClx), p = 0;
    while (clx[p] === 1) { p += 3 + u16(clx, p + 1); }
    if (clx[p] !== 2) throw new Error('Không đọc được bảng mảnh');
    const lcb = u32(clx, p + 1), plc = clx.subarray(p + 5, p + 5 + lcb), n = (lcb - 4) / 12;
    let out = '';
    for (let i = 0; i < n; i++) {
      const cs = u32(plc, i * 4), ce = u32(plc, (i + 1) * 4), pcd = 4 * (n + 1) + i * 8, fc = u32(plc, pcd + 2);
      const comp = (fc & 0x40000000) !== 0; let off = fc & 0x3FFFFFFF; const len = Math.min(ce, ccpText) - cs; if (len <= 0) continue;
      if (comp) { off >>= 1; for (let k = 0; k < len; k++) { const c = wd[off + k]; out += String.fromCharCode(CP1252[c] || c); } }
      else { for (let k = 0; k < len; k++) out += String.fromCharCode(u16(wd, off + k * 2)); }
    }
    // bỏ mã trường (giữ kết quả), ký tự điều khiển
    out = out.replace(/\x13[^\x13\x14\x15]*\x14/g, '').replace(/\x13[^\x13\x14\x15]*\x15/g, '').replace(/[\x13\x14\x15]/g, '');
    return out.replace(/\x07/g, '\n').replace(/[\r\x0b\x0c]/g, '\n').replace(/[\x00-\x08\x0e-\x1f]/g, '').normalize('NFC');
  }
  // ---------- Đọc .docx ----------
  async function inflateRaw(data) {
    const ds = new DecompressionStream('deflate-raw'); const s = new Blob([data]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function zipEntry(buf, want) {
    const b = buf; let e = b.length - 22; while (e >= 0 && u32(b, e) !== 0x06054b50) e--; if (e < 0) throw new Error('Tệp zip hỏng');
    let cd = u32(b, e + 16); const nEnt = u16(b, e + 10);
    for (let i = 0; i < nEnt; i++) {
      const meth = u16(b, cd + 10), csz = u32(b, cd + 20), nl = u16(b, cd + 28), xl = u16(b, cd + 30), cl = u16(b, cd + 32), lho = u32(b, cd + 42);
      const name = new TextDecoder().decode(b.subarray(cd + 46, cd + 46 + nl));
      if (name === want) { const ln = u16(b, lho + 26), lx = u16(b, lho + 28), st = lho + 30 + ln + lx, d = b.subarray(st, st + csz); return meth === 0 ? d : await inflateRaw(d); }
      cd += 46 + nl + xl + cl;
    }
    return null;
  }
  async function docxText(buf) {
    const x = await zipEntry(buf, 'word/document.xml'); if (!x) throw new Error('Thiếu word/document.xml');
    let s = new TextDecoder().decode(x);
    s = s.replace(/<w:tab\/>/g, '\t').replace(/<w:br[^>]*\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '');
    return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').normalize('NFC');
  }
  async function extractText(name, buf) {
    const ext = name.toLowerCase().split('.').pop();
    if (ext === 'doc') return docText(buf);
    if (ext === 'docx') return docxText(buf);
    if (ext === 'txt') return new TextDecoder().decode(buf).normalize('NFC');
    throw new Error('Định dạng chưa hỗ trợ: .' + ext);
  }
  // ---------- Phân tích nội dung ----------
  const num = s => { s = String(s).trim().replace(/[.,]$/, ''); const c = (s.match(/,/g) || []).length, d = (s.match(/\./g) || []).length;
    if (c === 1 && d === 0) s = s.replace(',', '.'); else if (d >= 1 && c === 1) s = s.replace(/\./g, '').replace(',', '.'); else if (c > 1) s = s.replace(/,/g, ''); const v = parseFloat(s); return isNaN(v) ? null : v; };
  const ym = (m, y) => { y = +y; if (y < 100) y += 2000; return y + '-' + String(+m).padStart(2, '0'); };
  const N = '([\\d]+(?:[.,]\\d+)*)';
  const PAT = {
    san_luong: new RegExp('Sản lượng (?:tháng|T)\\s*(\\d{1,2})/(\\d{2,4})[^:\\n]*:\\s*~?\\s*' + N + '\\s*tỷ', 'gi'),
    phhd: new RegExp('PHHĐ\\s*(?:tháng\\s*|T)\\s*(\\d{1,2})/(\\d{2,4})[^:\\n]*:\\s*~?\\s*' + N + '\\s*tỷ', 'gi'),
    thu_hoi: new RegExp('Thu hồi công nợ\\s*(?:tháng\\s*|T)\\s*(\\d{1,2})/(\\d{2,4})[^:\\n]*:\\s*~?\\s*' + N + '\\s*tỷ', 'gi'),
    hd_ky: new RegExp('Hợp đồng ký kết trong\\s*(?:tháng\\s*|T)\\s*(\\d{1,2})/(\\d{2,4})[^:\\n]*:\\s*~?\\s*' + N + '\\s*tỷ', 'gi'),
    chi: new RegExp('(?<![Kk]ế hoạch )\\bChi\\s*(?:tháng\\s*|T)\\s*(\\d{1,2})/(\\d{2,4})[^:\\n]*:\\s*~?\\s*' + N + '\\s*tỷ', 'g'),
    ndt_hs: new RegExp('Hiệu suất sử dụng thiết bị NDT[^\\n]*?T\\s*(\\d{1,2})/(\\d{2,4})\\s*:\\s*' + N + '\\s*%', 'gi')
  };
  const P_CN = new RegExp('Công nợ phải thu(?: hồi)?\\s*:\\s*~?\\s*' + N + '\\s*tỷ', 'i');
  const P_DD = new RegExp('(?:Sản lượng|SL)[^\\n:]*chưa PHHĐ[^\\n:]*:\\s*~?\\s*' + N + '\\s*tỷ', 'i');
  const P_TD = new RegExp('[Tt]ỷ lệ tuyển dụng[^\\n]*?đạt\\s*' + N + '\\s*%');
  const P_NS = new RegExp('Hiệu suất sử dụng nhân sự([^\\n:]*?)(?:tháng|T)\\s*(\\d{1,2})/(\\d{2,4})\\s*:\\s*' + N + '\\s*%', 'gi');
  const ROMAN = /^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV)$/;
  const OWN = /^(P\.|Mr|Ms|Mrs|Phòng|Các |Ngành|Ban |TT|VP|Văn phòng|Trung tâm|PKD|P\.KD|BGĐ|TGĐ|PTGĐ|Đơn vị|Kế toán|Toàn|Tổ |Bộ phận)/i;
  const DL = /^(T\d{1,2}\/\d{2,4}|Thường xuyên|ASAP|Hàng (tháng|tuần|quý|năm)|Quý|Năm \d{4}|Tuần|Cuối|Đầu|Trước|Trong|\d{1,2}\/\d{1,2}|Ngay|Theo|Liên tục|Khi|Hoàn thành|Phụ thuộc)/i;
  function parseItems(lines) {
    const items = []; let dept = null, cur = null, mode = null;
    for (const x of lines) if (x.trim().startsWith('IV') && x.includes('Nội dung')) { mode = 'new'; break; }
    for (let i = 0; i < lines.length; i++) {
      const L = lines[i].trim();
      if ((L === 'A' || L === 'B' || L === 'C') && i + 1 < lines.length) { const nx = lines[i + 1].trim().toUpperCase(); if (nx.includes('TỒN TẠI') || nx.includes('KIỂM ĐIỂM')) { mode = 'carry'; dept = 'Tồn tại kỳ trước'; i++; continue; } if (nx.includes('KẾT LUẬN')) { mode = 'new'; i++; continue; } }
      if (mode && ROMAN.test(L) && i + 1 < lines.length) { dept = lines[i + 1].trim().replace(/:$/, ''); i++; continue; }
      if (mode && /^\d{1,2}\s*$/.test(L)) { cur = { mode, dept, text: [], owner: [], deadline: '' }; items.push(cur); continue; }
      if (L.startsWith('Cuộc họp kết thúc')) break;
      if (cur && L && L !== ' ') { if (DL.test(L) && L.length < 45) cur.deadline = L; else if (OWN.test(L) && L.length < 45 && cur.text.length) cur.owner.push(L); else cur.text.push(L); }
    }
    return items.map(it => ({ ...it, text: it.text.join(' ').trim(), owner: it.owner.join(', ') })).filter(it => it.text);
  }
  function normDept(x) {
    if (!x) return 'Khác'; const u = x.toLowerCase();
    if (u.includes('tồn tại')) return 'Tồn tại kỳ trước'; if (u.includes('kinh doanh')) return 'Kinh doanh'; if (u.includes('kế toán')) return 'Kế toán';
    if (u.includes('hành chính')) return 'Hành chính - Nội chính'; if (u.includes('kthh') || u.includes('hàng hải')) return 'Ngành Hàng hải';
    if (u.includes('ktcn') || u.includes('công nghiệp')) return 'Ngành Công nghiệp'; if (u.includes('chất lượng')) return 'Chất lượng & Đào tạo';
    if (u.includes('công nghệ hàn')) return 'Công nghệ hàn & ISO'; if (u.includes('hà nội') || u.includes('thương mại')) return 'VP Hà Nội & Thương mại';
    if (u.includes('pnic')) return 'Trung tâm PNIC'; if (u.includes('tgđ') || u.includes('khác')) return 'Chỉ đạo TGĐ / khác'; return 'Khác';
  }
  const TOP = {
    'Công nợ & dòng tiền': /công nợ|thu hồi|phhđ|hóa đơn|hoá đơn|quyết toán|thanh toán|tạm ứng|dòng tiền|nguồn tiền|ngân hàng|tín dụng|thuế/i,
    'Kinh doanh & marketing': /marketing|khách hàng|hồ sơ thầu|hs thầu|báo giá|chào giá|đấu thầu|gói thầu|ký kết|hợp đồng(?! lao)|tìm kiếm (công )?việc|thị trường/i,
    'Nhân sự & tuyển dụng': /tuyển|nhân sự|nghỉ việc|lương|thưởng|hợp đồng lao động|bảo hiểm|chế độ|thu nhập/i,
    'Đào tạo & chứng chỉ': /đào tạo|chứng chỉ|level|api ?5|iso ?9712|thi lấy|ôn thi|khóa học|khoá học|asnt|học viên/i,
    'An toàn - HSE': /an toàn|tai nạn|hse|pccc|bảo hộ|sức khỏe|sức khoẻ|cháy nổ|giao thông/i,
    'Chất lượng & ISO': /iso|chất lượng|đăng kiểm|dnv|abs\b|lloyd|\bkr\b|\blr\b|đánh giá|khiếu nại|quy trình|vilas|17025|17024/i,
    'Thiết bị & đầu tư': /thiết bị|máy |đầu tư|hiệu chuẩn|bảo dưỡng|mua sắm|xưởng|vật tư|paut|ect\b|công nghệ cao|cnc/i,
    'Chuyển đổi số & công nghệ': /phần mềm|base\b|\bai\b|số hóa|số hoá|chuyển đổi số|website|ứng dụng|cntt|email|hệ thống quản lý/i,
    'Tiến độ & tác nghiệp dự án': /tiến độ|dự án|công trường|triển khai|xnkl|nghiệm thu|khối lượng|offshore|nhiệt điện|nhà máy/i,
    'Hành chính & cơ sở vật chất': /văn phòng|\bvp\b|xe |tài sản|điện năng|năng lượng mặt trời|sửa chữa vp|trụ sở|nhà ở|hồ sơ nhân sự|con dấu/i
  };
  const topics = t => { const r = Object.keys(TOP).filter(k => TOP[k].test(t)); return r.length ? r : ['Khác']; };
  const toks = s => new Set((s.toLowerCase().match(/[\p{L}\p{N}_]+/gu) || []).filter(w => w.length > 2));
  function classify(t, fname) {
    const lines = t.slice(0, 3000).split('\n').map(x => x.trim().toUpperCase());
    const title = lines.find(x => /BI[ÊE]N B[ẢA]N/.test(x) && x.length < 160) || '';
    const h = title + ' ' + (fname || '').toUpperCase();
    if (/TỔNG KẾT|TONG.?KET/.test(h)) return 'TongKet';
    if (/TUẦN|TUAN/.test(h)) return 'GiaoBanTuan';
    if (/GIAO BAN|GIAO.?BAN/.test(h) || /\bT\d{1,2}[-_ ]\d{2,4}/.test((fname || '').toUpperCase())) return 'GiaoBanThang';
    return 'NoiBo';
  }
  /* Phân tích một biên bản. Trả về {date, cat, kpi, items[]} */
  function analyze(text, fname) {
    const t = text.replace(/﻿/g, '');
    const m = t.match(/ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})/i);
    const date = m ? `${m[3]}-${String(+m[2]).padStart(2, '0')}-${String(+m[1]).padStart(2, '0')}` : null;
    const cat = classify(t, fname); const kpi = {};
    for (const k in PAT) { PAT[k].lastIndex = 0; let g; while ((g = PAT[k].exec(t))) { const key = ym(g[1], g[2]); const v = num(g[3]); let pct = null;
      if (k === 'phhd' || k === 'thu_hoi') { const e = t.indexOf('\n', g.index); const line = t.slice(g.index, e < 0 ? t.length : e); const pm = line.match(/tỷ[^%\n]*?(\d+(?:[.,]\d+)?)\s*%/); if (pm) pct = num(pm[1]); }
      (kpi[k] = kpi[k] || {}); if (!(key in kpi[k])) kpi[k][key] = [v, pct]; } }
    let g = t.match(P_CN); if (g) kpi.cong_no = num(g[1]);
    g = t.match(P_DD); if (g) kpi.do_dang = num(g[1]);
    g = t.match(P_TD); if (g) kpi.tuyen_dung = num(g[1]);
    const items = (cat === 'TongKet') ? [] : parseItems(t.split('\n'));
    const ns = []; items.forEach(it => { P_NS.lastIndex = 0; let q; while ((q = P_NS.exec(it.text))) ns.push([normDept(it.dept), ym(q[2], q[3]), num(q[4])]); });
    if (ns.length) kpi.hsns = ns;
    return { date, cat, kpi, items: items.map(it => ({ carry: it.mode === 'carry', dept: normDept(it.dept), text: it.text.slice(0, 420), owner: it.owner, deadline: it.deadline, topics: topics(it.text) })) };
  }
  /* Gộp các biên bản (đã sắp theo ngày) thành dữ liệu cho ứng dụng */
  function build(meetings) {
    const S = {}, R = [], M = []; let prev = null;
    const set = (k, m, v) => { if (v == null) return; (S[k] = S[k] || {}); if (!(m in S[k])) S[k][m] = v; };
    meetings.filter(x => x.cat !== 'TongKet').sort((a, b) => (a.date || a.period || '').localeCompare(b.date || b.period || '')).forEach(x => {
      const d = x.date || x.period || ''; const k = x.kpi || {};
      ['san_luong', 'phhd', 'thu_hoi', 'chi', 'hd_ky', 'ndt_hs'].forEach(key => { if (!k[key]) return; const ks = Object.keys(k[key]).sort(); const a = ks[0];
        set(key, a, k[key][a][0]); if (k[key][a][1] != null) set(key + '_pct', a, k[key][a][1]); if (ks.length > 1 && (key === 'phhd' || key === 'thu_hoi')) set(key + '_kh', ks[1], k[key][ks[1]][0]); });
      const mo = d.slice(0, 7); if (mo) { if (k.cong_no != null) S.cong_no = Object.assign(S.cong_no || {}, { [mo]: k.cong_no }); if (k.do_dang != null) S.do_dang = Object.assign(S.do_dang || {}, { [mo]: k.do_dang }); if (k.tuyen_dung != null) S.tuyen_dung = Object.assign(S.tuyen_dung || {}, { [mo]: k.tuyen_dung }); }
      (k.hsns || []).forEach(([dep, m, v]) => set('hsns_' + dep, m, v));
      const cur = []; let rep = 0;
      (x.items || []).forEach(it => { let repeated = false;
        if (!it.carry) { const tk = toks(it.text); cur.push(tk); if (prev && tk.size >= 5) for (const p of prev) { if (p.size < 5) continue; let inter = 0; tk.forEach(w => { if (p.has(w)) inter++; }); if (inter / (tk.size + p.size - inter) >= 0.6) { repeated = true; break; } } }
        if (repeated) rep++;
        R.push([d, x.cat, it.dept, it.carry ? 1 : 0, it.text, it.owner, it.deadline, it.topics, repeated ? 1 : 0]); });
      M.push({ date: x.date, period: x.period, cat: x.cat, n: (x.items || []).length, carry: (x.items || []).filter(i => i.carry).length, repeat: rep });
      if (cur.length) prev = cur;
    });
    for (const k in S) S[k] = Object.fromEntries(Object.entries(S[k]).sort());
    return { S, R, M };
  }
  G.CompassEngine = { docText, docxText, extractText, analyze, build, normDept, topics };
})(typeof window !== 'undefined' ? window : globalThis);

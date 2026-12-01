/* PHATECO Compass – chuyên mục Biên bản họp: tự tìm thư biên bản, tải tệp đính kèm, trích chỉ số và đầu việc. */
(function (G) {
  'use strict';
  const { $, $$, esc, f1, f0, dmy, monthsBetween, line, bars, kpis, table } = G.UI;
  const E = G.CompassEngine; const MODS = G.CompassModules = G.CompassModules || [];
  const CN = { GiaoBanTuan: 'Giao ban tuần', GiaoBanThang: 'Giao ban tháng', TongKet: 'Tổng kết', NoiBo: 'Họp nội bộ', DHDCD: 'ĐHĐCĐ', BoTro: 'Bổ trợ', Khac: 'Khác' };
  const C = { san_luong: ['Sản lượng', 'var(--ink)'], phhd: ['PHHĐ', 'var(--navy2)'], thu_hoi: ['Thu hồi công nợ', 'var(--grn)'], chi: ['Chi tiền', 'var(--red)'], hd_ky: ['HĐ ký mới', 'var(--amb)'], cong_no: ['Công nợ phải thu', 'var(--vio)'] };
  const TOPICS = ['Tiến độ & tác nghiệp dự án', 'Nhân sự & tuyển dụng', 'Thiết bị & đầu tư', 'Đào tạo & chứng chỉ', 'Kinh doanh & marketing', 'Công nợ & dòng tiền', 'Chất lượng & ISO', 'Hành chính & cơ sở vật chất', 'An toàn - HSE', 'Chuyển đổi số & công nghệ'];
  let pdfjs = null;
  async function pdfText(buf) {
    if (!pdfjs) { await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; s.onload = ok; s.onerror = () => no(new Error('không tải được bộ đọc PDF')); document.head.appendChild(s); }); pdfjs = G.pdfjsLib; pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; }
    const doc = await pdfjs.getDocument({ data: buf }).promise; let t = '';
    for (let i = 1; i <= doc.numPages; i++) { const c = await (await doc.getPage(i)).getTextContent(); let ly = null; c.items.forEach(it => { const y = Math.round(it.transform[5]); t += (ly !== null && y !== ly ? '\n' : ' ') + it.str; ly = y; }); t += '\n'; }
    return t;
  }
  async function readOne(name, bytes) {
    const ext = name.toLowerCase().split('.').pop();
    if (ext === 'pdf') { const t = await pdfText(bytes); if (t.replace(/\s/g, '').length < 300) throw new Error('PDF scan, không có lớp chữ'); return t; }
    return E.extractText(name, bytes);
  }
  function compute(c) {
    const map = new Map(); (c.meetings || []).forEach(m => map.set(m.cat + '|' + (m.date || m.period || m.file), m));
    const ms = [...map.values()]; const D = E.build(ms); D.meetings = ms; D.docs = c.docs || [];
    D.last = ms.map(m => m.date || '').filter(Boolean).sort().pop() || '';
    const ks = Object.keys(D.S.san_luong || {}).concat(Object.keys(D.S.cong_no || {})).sort(); D.months = monthsBetween(ks[0], ks[ks.length - 1]);
    return D;
  }
  const sumY = (D, k, y) => Object.entries(D.S[k] || {}).filter(([m]) => m.startsWith(y)).reduce((a, [, v]) => a + v, 0);
  const cntY = (D, k, y) => Object.keys(D.S[k] || {}).filter(m => m.startsWith(y)).length;
  const lastOf = (D, k) => { const e = Object.entries(D.S[k] || {}).sort(); return e.length ? e[e.length - 1] : [null, null]; };
  const roll = (D, k) => { const o = {}, S = D.S[k] || {}; D.months.forEach((m, i) => { let a = 0, n = 0; for (let j = i - 2; j <= i; j++) { const v = S[D.months[j]]; if (v != null) { a += v; n++; } } if (n === 3) o[m] = a / 3; }); return o; };
  function headline(D) {
    const S = D.S; const Yc = (Object.keys(S.san_luong || {}).sort().pop() || '').slice(0, 4), Yp = String(+Yc - 1);
    const [cnM, cnV] = lastOf(D, 'cong_no'); const cnPrev = cnM ? (S.cong_no[(+cnM.slice(0, 4) - 1) + cnM.slice(4)] ?? null) : null;
    const net = sumY(D, 'thu_hoi', Yc) - sumY(D, 'chi', Yc); const nd = Object.values(S.ndt_hs || {}).slice(-12); const ndA = nd.length ? nd.reduce((a, b) => a + b, 0) / nd.length : null;
    const ph = Object.values(S.phhd || {}).slice(-3); const dso = cnV && ph.length ? cnV / (ph.reduce((a, b) => a + b, 0) / ph.length) * 30 : null; const [, ddV] = lastOf(D, 'do_dang');
    return { Yc, Yp, nC: cntY(D, 'san_luong', Yc), slC: sumY(D, 'san_luong', Yc), slP: sumY(D, 'san_luong', Yp), hdC: sumY(D, 'hd_ky', Yc), cnM, cnV, cnPrev, net, ndA, dso, ddV };
  }
  function quality(D) {
    const w = [];
    ['san_luong', 'phhd', 'thu_hoi', 'chi', 'cong_no'].forEach(k => { const e = Object.entries(D.S[k] || {}).sort(); for (let i = 1; i < e.length; i++) if (e[i][1] === e[i - 1][1] && e[i][1] > 1) w.push([C[k][0], `${e[i - 1][0]} và ${e[i][0]} cùng giá trị ${f1(e[i][1])} tỷ – có thể chép nhầm số kỳ trước`]);
      const vals = e.map(x => x[1]).sort((a, b) => a - b); const med = vals[vals.length >> 1]; e.forEach(([m, v]) => { if (med && v > med * 3.5) w.push([C[k][0], `${m}: ${f1(v)} tỷ cao bất thường (gấp ${f1(v / med)} lần trung vị)`]); }); });
    const ms = D.months.filter(m => m >= (Object.keys(D.S.san_luong || {}).sort()[0] || '9')); ms.forEach(m => { if (D.S.san_luong && D.S.san_luong[m] == null) w.push(['Sản lượng', `${m}: không tìm thấy số liệu trong biên bản`]); });
    D.meetings.filter(m => m.cat !== 'TongKet' && !(m.items || []).length).forEach(m => w.push(['Định dạng', `${m.label || m.file} (${m.date || ''}): không nhận ra bảng đầu việc – kiểm tra mẫu biên bản`]));
    return w;
  }
  /* Nạp tệp từ thư mục trên máy (dùng khi biên bản không qua email) */
  async function importFolder(c, files, api) {
    const known = new Set((c.docs || []).map(d => (d.f || '').toLowerCase().split('/').pop())); let n = 0;
    for (const f of files) { const name = f.name; const ext = name.split('.').pop().toLowerCase(); if (!['doc', 'docx', 'txt', 'pdf'].includes(ext) || known.has(name.toLowerCase()) || name.startsWith('~$')) continue;
      try { const t = await readOne(name, new Uint8Array(await f.arrayBuffer())); const a = E.analyze(t, name); a.file = f.webkitRelativePath || name; a.label = name; a.period = a.date || ''; if (a.cat !== 'TongKet') c.meetings.push(a); c.docs.push({ p: a.date || '—', c: a.cat, l: name, f: a.file }); n++; api.log(`+ ${name}: ${CN[a.cat]} ${a.date || ''} – ${a.items.length} đầu việc`); }
      catch (e) { c.docs.push({ p: '—', c: 'Khac', l: name, f: f.webkitRelativePath || name, note: e.message }); api.log(`! ${name}: ${e.message}`); } }
    return n;
  }
  MODS.push({
    id: 'meetings', name: 'Biên bản họp', short: 'Biên bản họp', max: 600,
    blurb: 'Tìm thư biên bản giao ban, họp quý, tổng kết, họp nội bộ; tải tệp đính kèm, trích sản lượng – công nợ – dòng tiền và toàn bộ đầu việc để đánh giá cách điều hành.',
    defaultQuery: () => 'subject:("biên bản họp" OR "biên bản giao ban" OR BBH OR "nội dung họp") has:attachment newer_than:5y',
    async run(api) {
      const g = api.gmail; const c = api.prev ? JSON.parse(JSON.stringify(api.prev)) : { meetings: [], docs: [], processed: [] }; c.meetings ||= []; c.docs ||= []; c.processed ||= [];
      api.progress(.02, 'Đang tìm thư biên bản…');
      const ids = await g.list(api.query, api.max); const done = new Set(c.processed); const need = ids.filter(i => !done.has(i));
      api.log(`Tìm thấy ${ids.length} thư, ${need.length} thư chưa xử lý.`);
      const msgs = await g.getMany(need, (d, n) => api.progress(.05 + .25 * d / n, `Đọc thư ${d}/${n}…`)); let k = 0, nMeet = 0;
      for (const m of msgs) { k++; api.progress(.3 + .68 * k / Math.max(1, msgs.length), `Xử lý tệp đính kèm ${k}/${msgs.length}…`);
        for (const a of m.attachments) { const ext = a.filename.toLowerCase().split('.').pop(); const isTK = /tổng kết|tong ket|quý|đhđcđ|cổ đông/i.test(m.subject);
          if (!['doc', 'docx', 'pdf', 'txt', 'xls', 'xlsx', 'ppt', 'pptx'].includes(ext)) continue;
          let bytes = null; try { bytes = await g.attachment(m.id, a.id); await api.saveFile(a.filename, bytes, 'Bien-ban/' + m.date.slice(0, 4)); } catch (e) { api.log('! Không tải được ' + a.filename + ': ' + e.message); continue; }
          if (!['doc', 'docx', 'pdf', 'txt'].includes(ext)) { c.docs.push({ p: m.date.slice(0, 10), c: isTK ? 'TongKet' : 'Khac', l: m.subject, f: a.filename, msg: m.id }); continue; }
          try { const t = await readOne(a.filename, bytes); const r = E.analyze(t, a.filename); if (isTK) r.cat = 'TongKet'; r.file = a.filename; r.msg = m.id; r.label = m.subject; if (!r.date) r.date = m.date.slice(0, 10); r.period = r.date;
            if (r.cat !== 'TongKet') { c.meetings.push(r); nMeet++; } c.docs.push({ p: r.date, c: r.cat, l: m.subject, f: a.filename, msg: m.id, n: r.items.length }); api.log(`+ ${a.filename}: ${CN[r.cat]} ${r.date} – ${r.items.length} đầu việc`); }
          catch (e) { c.docs.push({ p: m.date.slice(0, 10), c: isTK ? 'TongKet' : 'Khac', l: m.subject, f: a.filename, msg: m.id, note: e.message }); api.log(`! ${a.filename}: ${e.message}`); } }
        c.processed.push(m.id); }
      c.summary = `${compute(c).meetings.length} biên bản`; api.log(`Thêm ${nMeet} biên bản mới.`);
      return c;
    },
    emptyExtra(api) { return G.COMPASS_BASELINE && !api.gmail.demoMode ? `<div class="note b">Có sẵn dữ liệu biên bản đã phân tích trước (${G.COMPASS_BASELINE.meetings.length} biên bản, đến ${esc(G.COMPASS_BASELINE.generated || '')}). <button id="mBase" type="button">Nạp dữ liệu có sẵn</button> Sau đó bấm Cập nhật để lấy thêm biên bản mới từ Gmail.</div>` : ''; },
    afterEmpty(el, api) { const b = $('#mBase'); if (b) b.onclick = async () => { const B = G.COMPASS_BASELINE; await api.save('meetings', { meetings: B.meetings, docs: B.docs, processed: B.docs.map(d => d.msg).filter(x => x && x !== '-'), at: new Date().toISOString(), summary: B.meetings.length + ' biên bản (dữ liệu có sẵn)' }); api.rerender(); }; },
    render(c, el, api) {
      const D = compute(c); const h = headline(D); const S = D.S;
      el.innerHTML = kpis([[f1(h.slC) + ' tỷ', `Sản lượng ${h.nC} tháng ${h.Yc}${h.slP ? ` (${h.Yp}: ${f1(h.slP)} tỷ)` : ''}`], [h.hdC ? f1(h.hdC) + ' tỷ' : '–', `Hợp đồng ký ${h.Yc}`], [f1(h.cnV) + ' tỷ', `Công nợ phải thu (${h.cnM || ''})${h.cnPrev ? ', cùng kỳ ' + f1(h.cnPrev) : ''}`, h.cnPrev && h.cnV > h.cnPrev * 1.3], [(h.net >= 0 ? '+' : '−') + f1(Math.abs(h.net)) + ' tỷ', `Thu hồi trừ chi tiền ${h.Yc}`, h.net < 0], ['~' + f1(h.dso) + ' ngày', 'Số ngày thu tiền ước tính', h.dso > 75], ['~' + f1(h.ndA) + '%', 'Hiệu suất thiết bị NDT CNC (12 tháng)', h.ndA != null && h.ndA < 30]]) +
        `<p class="src">${D.meetings.length} biên bản · ${D.docs.length} tệp · dữ liệu đến ${dmy(D.last)}. Số "~" trong biên bản là số tạm tính.</p>
        <nav class="sub" id="mTabs">${['Tổng quan', 'Vận hành tháng', 'Điều hành', 'Tra cứu đầu việc', 'Tài liệu', 'Chất lượng dữ liệu'].map((t, i) => `<button type="button" data-t="${i}" aria-selected="${i ? 'false' : 'true'}">${t}</button>`).join('')}<button type="button" id="mImp" class="noprint">Nạp từ thư mục…</button><input type="file" id="mPick" webkitdirectory multiple hidden></nav><div id="mPane"></div>`;
      const panes = [p0, p1, p2, p3, p4, p5]; const show = i => { $$('#mTabs [data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t == i)); panes[i]($('#mPane'), D, h, api); };
      $('#mTabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) show(+b.dataset.t); }; show(0);
      $('#mImp').onclick = () => $('#mPick').click();
      $('#mPick').onchange = async e => { const box = $('#runbox'); if (box) box.classList.remove('hide'); const n = await importFolder(c, [...e.target.files], api); if (n) { c.at = new Date().toISOString(); await api.save('meetings', c); api.rerender(); } else api.log('Không có tệp mới.'); };
    },
    report(c, api) { const D = compute(c); const h = headline(D); const byY = gov(D);
      return [{ html: kpis([[f1(h.slC) + ' tỷ', `Sản lượng ${h.nC} tháng ${h.Yc}`], [f1(h.cnV) + ' tỷ', 'Công nợ phải thu mới nhất'], [(h.net >= 0 ? '+' : '−') + f1(Math.abs(h.net)) + ' tỷ', `Thu hồi trừ chi ${h.Yc}`, h.net < 0], ['~' + f1(h.dso) + ' ngày', 'Số ngày thu tiền']]) },
        { h: 'Chỉ số 12 tháng gần nhất', html: table(['Tháng', { t: 'Sản lượng', n: 1 }, { t: 'PHHĐ', n: 1 }, { t: 'Thu hồi', n: 1 }, { t: 'Chi', n: 1 }, { t: 'Công nợ', n: 1 }], D.months.slice(-12).reverse().map(m => [m, f1(D.S.san_luong?.[m]), f1(D.S.phhd?.[m]), f1(D.S.thu_hoi?.[m]), f1(D.S.chi?.[m]), f1(D.S.cong_no?.[m])])) },
        { h: 'Kỷ luật điều hành qua biên bản', html: table(['Năm', { t: 'Cuộc họp', n: 1 }, { t: 'Đầu việc', n: 1 }, { t: 'Lặp lại kỳ trước', n: 1 }, { t: 'Không ghi hạn', n: 1 }], Object.keys(byY.y).sort().map(y => { const o = byY.y[y]; return [y, byY.mc[y] || 0, o.n, pct(o.rep, o.nw), pct(o.nod, o.n)]; })) },
        { h: 'Cảnh báo chất lượng dữ liệu', html: '<ul>' + quality(D).slice(0, 15).map(w => `<li><b>${esc(w[0])}</b>: ${esc(w[1])}</li>`).join('') + '</ul>' }]; },
    digest(c) { const D = compute(c); const h = headline(D); const g = gov(D); return { tom_tat: h, thang_gan_nhat: D.months.slice(-12).map(m => ({ thang: m, san_luong: D.S.san_luong?.[m], phhd: D.S.phhd?.[m], thu_hoi: D.S.thu_hoi?.[m], chi: D.S.chi?.[m], cong_no: D.S.cong_no?.[m] })), dieu_hanh: Object.fromEntries(Object.entries(g.y).map(([y, o]) => [y, { dau_viec: o.n, lap_lai: o.rep, khong_han: o.nod }])), canh_bao: quality(D).slice(0, 10).map(w => w.join(': ')) }; }
  });
  const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';
  function gov(D) { const y = {}; D.R.forEach(r => { const k = r[0].slice(0, 4); const o = y[k] ??= { n: 0, c: 0, rep: 0, nod: 0, tx: 0, nw: 0 }; o.n++; if (r[3]) o.c++; else o.nw++; if (r[8]) o.rep++; if (!r[6]) o.nod++; if (/^(Thường xuyên|Hàng|Liên tục)/i.test(r[6])) o.tx++; }); const mc = {}; D.M.forEach(m => { const k = (m.date || m.period || '').slice(0, 4); mc[k] = (mc[k] || 0) + 1; }); return { y, mc }; }
  // ---------- các tab ----------
  function p0(el, D, h) {
    el.innerHTML = `<div class="g2"><div class="panel"><h3>Sản lượng, thu hồi và chi tiền</h3><p class="src">Bình quân trượt 3 tháng, tỷ đồng</p><div class="legend">${['san_luong', 'thu_hoi', 'chi'].map(k => `<span><span class="sw" style="background:${C[k][1]}"></span> ${C[k][0]}</span>`).join('')}</div><div class="fig" id="q0"><svg></svg></div></div>
      <div class="panel r"><h3>Công nợ phải thu</h3><p class="src">Số dư báo cáo tại mỗi cuộc họp, tỷ đồng</p><div class="fig sm" id="q1"><svg></svg></div>${h.ddV ? `<div class="note">Vốn bị giữ ≈ công nợ ${f1(h.cnV)} + sản lượng chưa phát hành hóa đơn ${f1(h.ddV)} = ${f1(h.cnV + h.ddV)} tỷ.</div>` : ''}</div></div>`;
    line('#q0', ['san_luong', 'thu_hoi', 'chi'].map(k => ({ d: roll(D, k), c: C[k][1], w: 2.5 })), { months: D.months });
    line('#q1', [{ d: D.S.cong_no, c: 'var(--red)', w: 2.5, dots: 1 }], { months: D.months });
  }
  function p1(el, D) {
    const keys = Object.keys(C); const sel = new Set(['san_luong', 'thu_hoi', 'chi', 'cong_no']);
    el.innerHTML = `<div class="legend" id="q2l"></div><div class="fig" id="q2" style="min-height:360px"><svg></svg></div>
      <div class="g3" style="margin-top:20px"><div class="panel"><h3>% đạt kế hoạch PHHĐ và thu hồi</h3><div class="legend"><span><span class="sw" style="background:var(--navy2)"></span>PHHĐ</span><span><span class="sw" style="background:var(--grn)"></span>Thu hồi</span></div><div class="fig sm" id="q3"><svg></svg></div></div>
      <div class="panel r"><h3>Hiệu suất thiết bị NDT công nghệ cao (%)</h3><div class="fig sm" id="q4"><svg></svg></div></div>
      <div class="panel"><h3>Hiệu suất nhân sự theo ngành (%)</h3><div class="legend"><span><span class="sw" style="background:var(--red)"></span>Hàng hải</span><span><span class="sw" style="background:var(--navy2)"></span>Công nghiệp</span><span><span class="sw" style="background:var(--amb)"></span>CNH & GS</span></div><div class="fig sm" id="q5"><svg></svg></div></div>
      <div class="panel"><h3>Tỷ lệ tuyển dụng đáp ứng (%)</h3><div class="fig sm" id="q6"><svg></svg></div></div></div>
      <h3>Bảng số liệu tháng</h3><div class="scroll" id="q7"></div>`;
    const draw = () => { $('#q2l').innerHTML = keys.map(k => `<label><input type="checkbox" data-k="${k}" ${sel.has(k) ? 'checked' : ''}> <span class="sw" style="background:${C[k][1]}"></span>${C[k][0]}</label>`).join(''); line('#q2', [...sel].map(k => ({ d: D.S[k], c: C[k][1], dots: 1 })), { months: D.months }); };
    draw(); $('#q2l').onchange = e => { const k = e.target.dataset.k; e.target.checked ? sel.add(k) : sel.delete(k); draw(); };
    const after = a => D.months.filter(m => m >= a); const first = k => Object.keys(D.S[k] || {}).sort()[0] || D.months[0];
    line('#q3', [{ d: D.S.phhd_pct, c: 'var(--navy2)', dots: 1 }, { d: D.S.thu_hoi_pct, c: 'var(--grn)', dots: 1 }], { months: after(first('phhd_pct')), ref: 100 });
    line('#q4', [{ d: D.S.ndt_hs, c: 'var(--red)', w: 2.5, dots: 1 }], { months: after(first('ndt_hs')), max: 100 });
    line('#q5', [{ d: D.S['hsns_Ngành Hàng hải'], c: 'var(--red)', dots: 1 }, { d: D.S['hsns_Ngành Công nghiệp'], c: 'var(--navy2)', dots: 1 }, { d: D.S['hsns_Công nghệ hàn & ISO'], c: 'var(--amb)', dots: 1 }], { months: after(first('hsns_Ngành Hàng hải')), max: 110, ref: 100 });
    line('#q6', [{ d: D.S.tuyen_dung, c: 'var(--amb)', w: 2.5, dots: 1 }], { months: after(first('tuyen_dung')), max: 100 });
    const tk = ['san_luong', 'phhd', 'thu_hoi', 'chi', 'hd_ky', 'cong_no', 'do_dang', 'ndt_hs', 'tuyen_dung'], tn = ['Sản lượng', 'PHHĐ', 'Thu hồi', 'Chi', 'HĐ ký', 'Công nợ', 'Chưa PHHĐ', 'HS NDT %', 'Tuyển dụng %'];
    $('#q7').innerHTML = table(['Tháng', ...tn.map(t => ({ t, n: 1 }))], [...D.months].reverse().map(m => [m, ...tk.map(k => f1(D.S[k]?.[m]))]));
  }
  function p2(el, D) {
    const g = gov(D); const ys = Object.keys(g.y).sort(); const yl = ys[ys.length - 1];
    el.innerHTML = `<h3>Đầu việc lặp lại năm ${yl}: ${pct(g.y[yl]?.rep, g.y[yl]?.nw)}</h3><p>Tỷ lệ đầu việc gần trùng lời với kỳ trước cao nghĩa là việc chưa xong được chép lại thành chỉ đạo mới thay vì được theo dõi là tồn tại.</p>
      <div class="scroll">${table(['Năm', { t: 'Cuộc họp', n: 1 }, { t: 'Đầu việc', n: 1 }, { t: 'BQ/họp', n: 1 }, { t: 'Tồn tại kỳ trước', n: 1 }, { t: 'Lặp lại', n: 1 }, { t: 'Không ghi hạn', n: 1 }, { t: '"Thường xuyên"', n: 1 }], ys.map(y => { const o = g.y[y]; return [y, g.mc[y] || 0, o.n, Math.round(o.n / (g.mc[y] || 1)), `${o.c} (${pct(o.c, o.n)})`, pct(o.rep, o.nw), pct(o.nod, o.n), pct(o.tx, o.n)]; }))}</div>
      <div class="g2" style="margin-top:20px"><div class="panel"><h3>Chủ đề giao việc theo năm (% đầu việc)</h3><div class="scroll" id="q8"></div></div><div class="panel r"><h3>Khách hàng bị nhắc nợ nhiều nhất</h3><div class="bars" id="q9"></div></div></div>
      <div class="panel"><h3>Khối lượng đầu việc theo đơn vị</h3><div class="bars" id="q10"></div></div>`;
    const tc = {}; D.R.forEach(r => { const y = r[0].slice(0, 4); r[7].forEach(t => { tc[t + y] = (tc[t + y] || 0) + 1; }); });
    $('#q8').innerHTML = '<table class="heat"><thead><tr><th>Chủ đề</th>' + ys.map(y => `<th class="n">${y}</th>`).join('') + '</tr></thead><tbody>' + TOPICS.map(t => '<tr><td>' + t + '</td>' + ys.map(y => { const v = (tc[t + y] || 0) / g.y[y].n * 100, a = Math.min(.85, v / 45); return `<td style="background:color-mix(in srgb,var(--navy) ${Math.round(a * 100)}%,transparent);color:${a > .5 ? '#fff' : 'inherit'}">${Math.round(v)}</td>`; }).join('') + '</tr>').join('') + '</tbody></table>';
    const deb = {}; D.R.forEach(r => { if (!/công nợ/i.test(r[4])) return; const re = /công nợ[^:]{0,80}:\s*([^.\n]+)/gi; let x; while ((x = re.exec(r[4]))) x[1].split(/,|;| và /).forEach(n => { n = n.trim().replace(/^[\s.…-]+|[\s.…-]+$/g, ''); if (n.length > 2 && n.length < 40 && !/tỷ|\d{2,}|đồng|%|khác|đến hạn/i.test(n)) deb[n] = (deb[n] || 0) + 1; }); });
    bars('#q9', Object.entries(deb).sort((a, b) => b[1] - a[1]).slice(0, 12), 0, 'red');
    const dc = {}; D.R.forEach(r => { dc[r[2]] = (dc[r[2]] || 0) + 1; }); bars('#q10', Object.entries(dc).sort((a, b) => b[1] - a[1]));
  }
  function p3(el, D) {
    const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); const RN = D.R.map(r => norm(r[4] + ' ' + r[5])); let lim = 100;
    const ys = [...new Set(D.R.map(r => r[0].slice(0, 4)))].sort(); const ds = [...new Set(D.R.map(r => r[2]))].sort();
    el.innerHTML = `<div class="form"><label class="f">Từ khóa<input id="sq" type="search" placeholder="vd: công nợ, PAUT, tuyển dụng"></label><label class="f">Năm<select id="sy"><option value="">Tất cả</option>${ys.map(y => `<option>${y}</option>`).join('')}</select></label><label class="f">Đơn vị<select id="sd"><option value="">Tất cả</option>${ds.map(d => `<option>${esc(d)}</option>`).join('')}</select></label><label class="f">Chủ đề<select id="st"><option value="">Tất cả</option>${TOPICS.concat(['Khác']).map(t => `<option>${t}</option>`).join('')}</select></label><label class="f">Lọc<select id="sr"><option value="">Tất cả</option><option value="rep">Chỉ việc lặp lại</option><option value="nodl">Không ghi thời hạn</option><option value="carry">Tồn tại kỳ trước</option></select></label></div>
      <p class="src" id="scnt"></p><div class="scroll" id="sres"></div><div class="row"><button type="button" id="smore">Xem thêm 100 dòng</button></div>`;
    const run = () => { const q = norm($('#sq').value.trim()), y = $('#sy').value, d = $('#sd').value, t = $('#st').value, f = $('#sr').value; const out = [];
      D.R.forEach((r, i) => { if (y && !r[0].startsWith(y)) return; if (d && r[2] !== d) return; if (t && !r[7].includes(t)) return; if (f === 'rep' && !r[8]) return; if (f === 'nodl' && r[6]) return; if (f === 'carry' && !r[3]) return; if (q && !q.split(/\s+/).every(w => RN[i].includes(w))) return; out.push(r); });
      out.sort((a, b) => b[0].localeCompare(a[0])); $('#scnt').textContent = `${out.length.toLocaleString('vi-VN')} đầu việc khớp`;
      $('#sres').innerHTML = table(['Ngày họp', 'Đơn vị', 'Phụ trách', 'Nội dung', 'Thời hạn', 'Ghi chú'], out.slice(0, lim).map(r => [esc(r[0]), esc(r[2]), esc(r[5]), esc(r[4]), esc(r[6] || '–'), (r[3] ? '<span class="tag">tồn tại</span>' : '') + (r[8] ? '<span class="tag r">lặp lại</span>' : '') + r[7].map(x => `<span class="tag">${esc(x)}</span>`).join('')]), 'stack');
      $('#smore').style.display = out.length > lim ? '' : 'none'; };
    ['#sq', '#sy', '#sd', '#st', '#sr'].forEach(s => $(s).addEventListener(s === '#sq' ? 'input' : 'change', () => { lim = 100; run(); })); $('#smore').onclick = () => { lim += 100; run(); }; run();
  }
  function p4(el, D, h, api) {
    const docs = [...D.docs].sort((a, b) => String(b.p).localeCompare(String(a.p)));
    el.innerHTML = `<p class="src">${docs.length} tệp. Bấm tên để mở thư gốc trên Gmail.</p><div class="scroll">${table(['Kỳ', 'Loại', 'Tài liệu', 'Tệp', 'Ghi chú'], docs.map(x => [esc(x.p), CN[x.c] || esc(x.c), x.msg && x.msg !== '-' ? `<a href="${api.gmail.webLink(x.msg)}" target="_blank" rel="noopener">${esc(x.l)}</a>` : esc(x.l), `<span style="overflow-wrap:anywhere;font-size:13px">${esc(x.f)}</span>`, x.note ? `<span class="tag r">${esc(x.note)}</span>` : (x.n != null ? x.n + ' đầu việc' : '')]), 'stack')}</div>`;
  }
  function p5(el, D) {
    const w = quality(D);
    el.innerHTML = `<p>Compass tự kiểm tra số liệu trích từ biên bản để phát hiện chép nhầm, thiếu kỳ hoặc biên bản sai mẫu. ${w.length ? `Có ${w.length} cảnh báo.` : 'Không có cảnh báo.'}</p>${w.length ? table(['Mục', 'Cảnh báo'], w.map(x => [esc(x[0]), esc(x[1])])) : ''}`;
  }
})(window);

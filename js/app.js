/* PHATECO Compass – khung ứng dụng: đăng nhập Gmail, chọn chuyên mục, chạy, lưu đệm, xuất báo cáo, nhận định AI. */
(function (G) {
  'use strict';
  const { $, $$, esc, f1, dmy } = G.UI; const GM = G.CompassGmail;
  const CFG = Object.assign({ clientId: '', org: 'PHATECO', internalDomains: [], aiModel: 'claude-sonnet-5-5', appUrl: '' }, G.COMPASS_CONFIG || {});
  const MODS = G.CompassModules = G.CompassModules || [];
  // ---------- cài đặt & lưu trữ ----------
  const SKEY = 'compass-settings';
  let S = {}; try { S = JSON.parse(localStorage.getItem(SKEY) || '{}'); } catch (e) {}
  S = Object.assign({ email: '', clientId: CFG.clientId, internal: CFG.internalDomains.join(', '), aiKey: '', aiModel: CFG.aiModel, queries: {}, max: {}, aliases: '', projects: '' }, S);
  const saveS = () => { try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (e) {} };
  const idb = (mode, fn) => new Promise((res, rej) => { const r = indexedDB.open('compass-v3', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => rej(r.error);
    r.onsuccess = () => { const tx = r.result.transaction('kv', mode); const q = fn(tx.objectStore('kv')); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }; });
  const kget = k => idb('readonly', s => s.get(k)).catch(() => null);
  const kset = (k, v) => idb('readwrite', s => s.put(v, k)).catch(e => console.warn(e));
  const kdel = k => idb('readwrite', s => s.delete(k)).catch(() => null);
  const acct = () => GM.account || S.email || 'chua-dang-nhap';
  const cacheKey = id => acct() + '|' + id;
  const ctx = () => G.CompassAnalytics.ctxOf(GM.account || S.email, S.internal.split(/[,\s]+/).filter(Boolean));
  const aliases = () => Object.fromEntries(S.aliases.split('\n').map(l => l.split('=').map(x => x.trim())).filter(x => x[0] && x[1]));
  // ---------- giao diện chung ----------
  const main = $('#main');
  function setChip() { const c = $('#acct'); if (GM.demoMode) { c.textContent = 'Dữ liệu mẫu (trình diễn)'; c.className = 'chip demo'; } else if (GM.account) { c.textContent = GM.account; c.className = 'chip on'; } else { c.textContent = 'Chưa kết nối Gmail'; c.className = 'chip'; } $('#btnConnect').textContent = GM.account ? 'Đổi tài khoản' : 'Kết nối Gmail'; }
  const api = {
    get gmail() { return GM; }, settings: S, saveSettings: saveS, ctx, aliases, cfg: CFG,
    log: m => { const l = $('#runlog'); if (l) { l.textContent += (l.textContent ? '\n' : '') + new Date().toLocaleTimeString('vi-VN') + '  ' + m; l.scrollTop = 1e9; } },
    progress: (f, label) => { const p = $('#runprog i'); if (p) p.style.width = Math.round(Math.min(1, f) * 100) + '%'; if (label) { const t = $('#runlbl'); if (t) t.textContent = label; } },
    load: id => kget(cacheKey(id)), save: (id, v) => kset(cacheKey(id), v),
    saveDir: null,
    async saveFile(name, bytes, sub) { if (!api.saveDir) return; try { let d = api.saveDir; for (const p of (sub || '').split('/').filter(Boolean)) d = await d.getDirectoryHandle(p, { create: true }); const fh = await d.getFileHandle(name.replace(/[\\/:*?"<>|]/g, '_'), { create: true }); const w = await fh.createWritable(); await w.write(bytes); await w.close(); } catch (e) { api.log('Không lưu được ' + name + ': ' + e.message); } },
    rerender: () => route()
  };
  G.CompassApp = api;
  // ---------- kết nối ----------
  function connectDialog() {
    const d = $('#dlgConnect'); $('#cEmail').value = S.email; $('#cClient').value = S.clientId; $('#cInternal').value = S.internal;
    $('#cErr').textContent = ''; $('#cClientRow').classList.toggle('hide', !!CFG.clientId && S.clientId === CFG.clientId); d.showModal();
  }
  async function doConnect() {
    S.email = $('#cEmail').value.trim(); S.clientId = $('#cClient').value.trim() || CFG.clientId; S.internal = $('#cInternal').value.trim(); saveS();
    if (!S.internal && S.email.includes('@')) { S.internal = S.email.split('@')[1]; saveS(); }
    $('#cErr').textContent = 'Đang mở cửa sổ đăng nhập Google…';
    try { const p = await GM.connect(S.clientId, S.email); if (p.emailAddress && !S.internal.includes(p.emailAddress.split('@')[1])) { S.internal = [p.emailAddress.split('@')[1], ...S.internal.split(/[,\s]+/).filter(Boolean)].join(', '); saveS(); } $('#dlgConnect').close(); setChip(); route(); }
    catch (e) { $('#cErr').textContent = e.message; }
  }
  async function doDemo() { await GM.demo(); S.internal = 'congty-mau.vn'; $('#dlgConnect').close(); setChip(); route(); }
  // ---------- trang chủ ----------
  async function home() {
    const cards = await Promise.all(MODS.map(async m => { const c = m.gmail === false ? null : await api.load(m.id); return [m, c]; }));
    main.innerHTML = `<header class="band hero"><div class="wrap">
      <h1>Chọn chuyên mục để Compass đọc hộp thư và lập báo cáo</h1>
      <p>Compass tìm thư theo từng chuyên mục, tải tệp đính kèm, tự phân tích và lập báo cáo tổng hợp. Mọi dữ liệu chỉ nằm trên máy này; Gmail được mở ở chế độ chỉ đọc.</p>
      <div class="mods">${cards.map(([m, c]) => `<div class="mod"><h3>${esc(m.name)}</h3><p>${esc(m.blurb)}</p><div class="meta">${m.gmail === false ? (m.available && !m.available() ? 'Chưa có dữ liệu riêng của công ty' : 'Không cần Gmail') : c ? 'Cập nhật ' + dmy(c.at) + (c.summary ? ' · ' + esc(c.summary) : '') : 'Chưa chạy'}</div><div class="row"><a class="btn" href="#m-${m.id}">${c || m.gmail === false ? 'Mở' : 'Bắt đầu'}</a></div></div>`).join('')}
        <div class="mod"><h3>Báo cáo tổng hợp</h3><p>Gộp kết quả mới nhất của mọi chuyên mục thành một báo cáo cho Ban lãnh đạo, kèm nhận định AI nếu đã cài khóa.</p><div class="meta">Xuất HTML hoặc in ra PDF</div><div class="row"><a class="btn" href="#report">Lập báo cáo</a></div></div>
      </div></div></header>
      <section class="band"><div class="wrap g2e">
        <div><h2>Bắt đầu nhanh</h2><ol class="rec"><li><b>Kết nối Gmail:</b> nhập email công ty, bấm Đăng nhập và cho phép quyền <i>chỉ đọc</i>.</li><li><b>Chọn chuyên mục</b> và bấm Chạy. Lần đầu có thể mất vài phút với hộp thư lớn.</li><li><b>Xem kết quả, xuất báo cáo</b>. Lần sau bấm Cập nhật: Compass chỉ đọc thư mới.</li></ol>
        <div class="row"><button id="hConnect">${GM.account ? 'Đổi tài khoản Gmail' : 'Kết nối Gmail'}</button><button class="ghost" id="hDemo">Xem thử bằng dữ liệu mẫu</button></div></div>
        <div><h2>Quyền riêng tư</h2><p>Compass chạy hoàn toàn trong trình duyệt của bạn. Thư được tải trực tiếp từ Google về máy, lưu trong bộ nhớ của trình duyệt này; không có máy chủ nào khác nhận dữ liệu. Nếu bật nhận định AI, chỉ các con số tổng hợp và tiêu đề thư được gửi tới Claude bằng khóa API của bạn.</p><p class="src">Phiên bản ${esc(G.COMPASS_VERSION || '')}. Xem docs/ để biết cách cài đặt và bàn giao.</p></div>
      </div></section>`;
    $('#hConnect').onclick = connectDialog; $('#hDemo').onclick = doDemo;
  }
  // ---------- trang chuyên mục ----------
  async function modulePage(m) {
    const cache = m.gmail === false ? null : await api.load(m.id);
    const q = m.gmail === false ? '' : (S.queries[m.id] || m.defaultQuery(S)); const max = S.max[m.id] || m.max || 1000;
    main.innerHTML = `<section class="band"><div class="wrap">
      <div class="row" style="justify-content:space-between;margin-top:0"><div><h1>${esc(m.name)}</h1><p class="src">${esc(m.blurb)}</p></div>
      <div class="row noprint">${m.gmail === false ? '' : `<button id="mRun">${cache ? 'Cập nhật' : 'Chạy'}</button>`}${cache || m.gmail === false ? '<button class="ghost" id="mRep">Xuất báo cáo</button><button class="ghost" id="mPrint">In / PDF</button>' : ''}</div></div>
      ${m.gmail === false ? '' : `<details class="noprint"><summary class="src" style="cursor:pointer;min-height:32px">Truy vấn Gmail và tùy chọn</summary>
        <div class="form" style="margin-top:8px"><label class="f">Truy vấn Gmail (cú pháp ô tìm kiếm Gmail)<textarea id="mQ">${esc(q)}</textarea></label>
        <div><label class="f">Số thư tối đa<input id="mMax" type="number" min="50" max="20000" step="50" value="${max}"></label>
        ${m.extraOptions ? m.extraOptions(S) : ''}
        <div class="row"><button class="ghost" id="mQReset" type="button">Truy vấn mặc định</button>${m.id === 'meetings' ? '<button class="ghost" id="mDir" type="button">Lưu tệp gốc vào thư mục…</button>' : ''}${cache ? '<button class="ghost" id="mClear" type="button">Xóa dữ liệu đệm</button>' : ''}</div></div></div></details>`}
      <div id="runbox" class="hide noprint"><div class="src" id="runlbl">Đang chạy…</div><div class="prog" id="runprog"><i></i></div><div class="log" id="runlog"></div></div>
      <div id="mBody" style="margin-top:12px"></div></div></section>`;
    if (m.gmail !== false) {
      $('#mRun').onclick = () => run(m);
      $('#mQReset').onclick = () => { $('#mQ').value = m.defaultQuery(S); delete S.queries[m.id]; saveS(); };
      const dirB = $('#mDir'); if (dirB) dirB.onclick = async () => { if (!G.showDirectoryPicker) { alert('Trình duyệt này không hỗ trợ chọn thư mục. Hãy dùng Chrome hoặc Edge.'); return; } try { api.saveDir = await G.showDirectoryPicker({ id: 'compass-save', mode: 'readwrite' }); dirB.textContent = 'Lưu tệp gốc vào: ' + api.saveDir.name; } catch (e) {} };
      const cl = $('#mClear'); if (cl) cl.onclick = async () => { await kdel(cacheKey(m.id)); route(); };
    }
    const rep = $('#mRep'); if (rep) { rep.onclick = () => exportReport([m.id]); $('#mPrint').onclick = () => printReport([m.id]); }
    const body = $('#mBody');
    if (m.gmail === false) { m.render(null, body, api); return; }
    if (!cache) { body.innerHTML = `<div class="note b">${GM.account ? 'Bấm <b>Chạy</b> để Compass tìm thư theo truy vấn trên và phân tích.' : 'Chưa kết nối Gmail. Bấm <b>Kết nối Gmail</b> ở góc trên, hoặc xem thử bằng dữ liệu mẫu.'}</div>` + (m.emptyExtra ? m.emptyExtra(api) : ''); m.afterEmpty && m.afterEmpty(body, api); return; }
    m.render(cache, body, api);
  }
  async function run(m) {
    if (!GM.account) { connectDialog(); return; }
    S.queries[m.id] = $('#mQ').value.trim(); S.max[m.id] = +$('#mMax').value || 1000; m.readOptions && m.readOptions(S); saveS();
    $('#runbox').classList.remove('hide'); $('#runlog').textContent = ''; $('#mRun').disabled = true;
    try {
      const prev = await api.load(m.id);
      const res = await m.run({ ...api, query: S.queries[m.id], max: S.max[m.id], prev });
      res.at = new Date().toISOString(); res.account = acct(); res.query = S.queries[m.id];
      await api.save(m.id, res); api.progress(1, 'Xong'); api.log('Hoàn tất.');
      m.render(res, $('#mBody'), api);
      const rb = $('#mRep'); if (!rb) { const r = $('#mRun').parentElement; r.insertAdjacentHTML('beforeend', '<button class="ghost" id="mRep">Xuất báo cáo</button><button class="ghost" id="mPrint">In / PDF</button>'); $('#mRep').onclick = () => exportReport([m.id]); $('#mPrint').onclick = () => printReport([m.id]); }
    } catch (e) { api.log('Lỗi: ' + e.message); console.error(e); }
    $('#mRun').disabled = false; $('#mRun').textContent = 'Cập nhật';
  }
  // ---------- báo cáo ----------
  async function collect(ids) { const out = []; for (const id of ids) { const m = MODS.find(x => x.id === id); if (!m || !m.report) continue; const c = m.gmail === false ? {} : await api.load(id); if (!c) continue; out.push({ m, c, sections: m.report(c, api) }); } return out; }
  async function reportHTML(ids, ai) {
    const parts = await collect(ids); const logo = $('#logo').src; const now = new Date();
    const css = `body{font:11pt/1.5 "Be Vietnam Pro",Arial,sans-serif;color:#0b1220;max-width:1000px;margin:24px auto;padding:0 20px}h1{font-size:22pt;color:#0A3F89;margin:8px 0}h2{font-size:15pt;color:#0A3F89;border-bottom:2px solid #0A3F89;padding-bottom:4px;margin-top:28px}h3{font-size:12pt;margin:16px 0 4px}table{border-collapse:collapse;width:100%;font-size:9.5pt;margin:6px 0}th,td{border:1px solid #cfd6e1;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f2f5fa}td.n{text-align:right}.kpis{display:flex;flex-wrap:wrap;gap:8px}.kpi{border:1px solid #cfd6e1;padding:6px 10px;min-width:150px}.kpi b{display:block;font-size:15pt}.kpi span{font-size:9pt;color:#4b5668}.kpi.al b{color:#DA251D}.ai{white-space:pre-wrap;background:#f2f5fa;border-left:4px solid #0A3F89;padding:10px}.src{color:#4b5668;font-size:9pt}.tag{border:1px solid #cfd6e1;padding:0 5px;font-size:8.5pt;margin-right:3px}header{display:flex;align-items:center;gap:16px;border-bottom:3px solid #DA251D;padding-bottom:10px}header img{height:54px}`;
    return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Báo cáo Compass ${now.toLocaleDateString('vi-VN')}</title><style>${css}</style></head><body>
      <header><img src="${logo}" alt="PHATECO"><div><div class="src">${esc(CFG.org)} · PHATECO Compass</div><h1>Báo cáo tổng hợp ${parts.length === 1 ? '– ' + esc(parts[0].m.name) : 'từ hộp thư'}</h1><div class="src">Tài khoản: ${esc(acct())} · Lập ngày ${now.toLocaleString('vi-VN')}${GM.demoMode ? ' · DỮ LIỆU MẪU HƯ CẤU' : ''}</div></div></header>
      ${ai ? `<h2>Nhận định tổng hợp (AI)</h2><div class="ai">${esc(ai)}</div><p class="src">Do Claude viết từ số liệu tổng hợp; cần người đọc kiểm tra trước khi dùng.</p>` : ''}
      ${parts.map(p => `<h2>${esc(p.m.name)}</h2><p class="src">Cập nhật ${p.c.at ? dmy(p.c.at) : ''}${p.c.query ? ' · Truy vấn: ' + esc(p.c.query) : ''}</p>` + p.sections.map(s => (s.h ? `<h3>${esc(s.h)}</h3>` : '') + s.html).join('')).join('')}
      <p class="src" style="margin-top:30px">Số liệu được trích tự động từ thư điện tử và tệp đính kèm; con số "~" trong biên bản là số tạm tính. Đối chiếu với sổ sách chính thức trước khi ra quyết định.</p></body></html>`;
  }
  async function exportReport(ids, ai) { const h = await reportHTML(ids, ai); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([h], { type: 'text/html' })); a.download = `Compass_bao-cao_${new Date().toISOString().slice(0, 10)}.html`; document.body.appendChild(a); a.click(); a.remove(); }
  async function printReport(ids, ai) { const h = await reportHTML(ids, ai); const w = G.open('', '_blank'); if (!w) { alert('Trình duyệt chặn cửa sổ mới. Hãy dùng Xuất báo cáo rồi in tệp HTML.'); return; } w.document.write(h); w.document.close(); setTimeout(() => w.print(), 600); }
  async function aiSummary(ids) {
    if (!S.aiKey) throw new Error('Chưa nhập khóa API Claude trong Cài đặt.');
    const parts = await collect(ids); const digest = parts.map(p => ({ chuyen_muc: p.m.name, cap_nhat: p.c.at, so_lieu: p.m.digest ? p.m.digest(p.c, api) : null }));
    const prompt = `Bạn là chuyên gia chiến lược và quản trị doanh nghiệp, am hiểu thị trường và các ngành công nghiệp Việt Nam. Dưới đây là số liệu tổng hợp tự động từ hộp thư của một lãnh đạo ${CFG.org} (công ty dịch vụ kỹ thuật, kiểm tra không phá hủy). Hãy viết bằng tiếng Việt, ngắn gọn, cho Ban lãnh đạo:\n1. Năm điểm chính (có số liệu dẫn chứng).\n2. Rủi ro cần xử lý ngay (khách hàng, dự án, thầu, dòng tiền).\n3. Năm khuyến nghị điều hành cụ thể, có người chủ trì gợi ý và thời hạn.\nKhông bịa số liệu ngoài dữ liệu được cung cấp; nếu dữ liệu thiếu thì nói rõ.\n\nDỮ LIỆU:\n${JSON.stringify(digest).slice(0, 60000)}`;
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': S.aiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: S.aiModel || CFG.aiModel, max_tokens: 2000, messages: [{ role: 'user', content: prompt }] }) });
    if (!r.ok) throw new Error('Claude API ' + r.status + ': ' + (await r.text()).slice(0, 200));
    const j = await r.json(); return (j.content || []).map(c => c.text || '').join('\n').trim();
  }
  async function reportPage() {
    const have = []; for (const m of MODS) { if (!m.report) continue; const c = m.gmail === false ? {} : await api.load(m.id); have.push([m, !!c, c]); }
    main.innerHTML = `<section class="band"><div class="wrap"><h1>Báo cáo tổng hợp</h1><p>Chọn chuyên mục đưa vào báo cáo. Chuyên mục chưa chạy sẽ bị bỏ qua.</p>
      <div class="card">${have.map(([m, ok, c]) => `<label style="display:flex;gap:10px;align-items:center;min-height:40px"><input type="checkbox" value="${m.id}" ${ok ? 'checked' : 'disabled'}> <b>${esc(m.name)}</b> <span class="src">${ok ? (c && c.at ? 'cập nhật ' + dmy(c.at) : 'sẵn có') : 'chưa có dữ liệu'}</span></label>`).join('')}</div>
      <div class="row"><button id="rAI" class="ghost">Viết nhận định bằng AI</button><button id="rExp">Xuất báo cáo HTML</button><button id="rPrint" class="ghost">In / lưu PDF</button></div>
      <p class="src">Nhận định AI cần khóa API Claude (Cài đặt). Chỉ số liệu tổng hợp và tiêu đề thư được gửi đi, không gửi nội dung thư hay tệp đính kèm.</p>
      <div id="rAIbox"></div></div></section>`;
    let ai = '';
    const ids = () => $$('.card input:checked').map(x => x.value);
    $('#rExp').onclick = () => exportReport(ids(), ai); $('#rPrint').onclick = () => printReport(ids(), ai);
    $('#rAI').onclick = async () => { $('#rAIbox').innerHTML = '<p class="src">Đang gọi Claude…</p>'; try { ai = await aiSummary(ids()); $('#rAIbox').innerHTML = `<h2>Nhận định AI</h2><div class="ai">${esc(ai)}</div><p class="src">Kiểm tra lại trước khi dùng. Nhận định sẽ được đưa vào báo cáo khi xuất.</p>`; } catch (e) { $('#rAIbox').innerHTML = `<div class="note">${esc(e.message)}</div>`; } };
  }
  // ---------- cài đặt ----------
  function settingsPage() {
    main.innerHTML = `<section class="band"><div class="wrap"><h1>Cài đặt</h1>
      <div class="form">
        <label class="f">Email đăng nhập<input id="sEmail" type="email" value="${esc(S.email)}"></label>
        <label class="f">Tên miền nội bộ (cách nhau dấu phẩy)<input id="sInt" value="${esc(S.internal)}"></label>
        <label class="f">Google OAuth Client ID${CFG.clientId ? ' (đã cấu hình sẵn)' : ''}<input id="sCid" value="${esc(S.clientId)}"></label>
        <label class="f">Khóa API Claude (tùy chọn, chỉ lưu trên máy này)<input id="sKey" type="password" value="${esc(S.aiKey)}" placeholder="sk-ant-…"></label>
        <label class="f">Mô hình Claude<input id="sModel" value="${esc(S.aiModel)}"></label>
      </div>
      <label class="f" style="margin-top:12px">Tên hiển thị cho đối tác (mỗi dòng: tênmiền = Tên công ty)<textarea id="sAli" placeholder="nsrp.com.vn = Lọc hóa dầu Nghi Sơn">${esc(S.aliases)}</textarea></label>
      <div class="row"><button id="sSave">Lưu</button><button class="ghost" id="sWipe">Xóa mọi dữ liệu đệm của tài khoản này</button></div><p class="src" id="sMsg"></p></div></section>`;
    $('#sSave').onclick = () => { S.email = $('#sEmail').value.trim(); S.internal = $('#sInt').value.trim(); S.clientId = $('#sCid').value.trim(); S.aiKey = $('#sKey').value.trim(); S.aiModel = $('#sModel').value.trim() || CFG.aiModel; S.aliases = $('#sAli').value; saveS(); $('#sMsg').textContent = 'Đã lưu.'; };
    $('#sWipe').onclick = async () => { for (const m of MODS) await kdel(cacheKey(m.id)); $('#sMsg').textContent = 'Đã xóa dữ liệu đệm của ' + acct() + '.'; };
  }
  // ---------- điều hướng ----------
  function route() {
    const h = location.hash.slice(1) || 'home';
    $$('#topnav a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + h.split('/')[0] ? 'true' : 'false'));
    if (h.startsWith('m-')) { const m = MODS.find(x => x.id === h.slice(2)); if (m) return modulePage(m); }
    if (h === 'report') return reportPage(); if (h === 'settings') return settingsPage();
    return home();
  }
  G.addEventListener('hashchange', route);
  $('#btnConnect').onclick = connectDialog; $('#cGo').onclick = doConnect; $('#cDemo').onclick = doDemo; $('#cCancel').onclick = () => $('#dlgConnect').close();
  $('#topnav').innerHTML = '<a href="#home">Trang chủ</a>' + MODS.map(m => `<a href="#m-${m.id}">${esc(m.short || m.name)}</a>`).join('') + '<a href="#report">Báo cáo</a><a href="#settings">Cài đặt</a>';
  setChip(); route();
  if (new URLSearchParams(location.search).has('demo')) doDemo();
})(window);

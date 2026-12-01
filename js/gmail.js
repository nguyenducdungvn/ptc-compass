/* PHATECO Compass – kết nối Gmail (chỉ đọc) trực tiếp từ trình duyệt.
   Dùng Google Identity Services (OAuth 2.0 token client). Không có máy chủ trung gian:
   thư và tệp đính kèm chỉ đi từ Google về máy người dùng. */
(function (G) {
  'use strict';
  const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
  const API = 'https://gmail.googleapis.com/gmail/v1/users/me';
  let token = null, tokenExp = 0, tokenClient = null, account = '';

  function loadGIS() {
    if (G.google?.accounts?.oauth2) return Promise.resolve();
    return new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = ok; s.onerror = () => no(new Error('Không tải được thư viện đăng nhập Google (cần mạng).'));
      document.head.appendChild(s);
    });
  }
  /* Đăng nhập + cấp quyền. email dùng làm gợi ý tài khoản. */
  async function connect(clientId, email) {
    if (!clientId) throw new Error('Chưa có Google OAuth Client ID. Xem docs/HUONG-DAN-CAI-DAT.md, mục 1.');
    if (location.protocol === 'file:') throw new Error('Đăng nhập Google không chạy khi mở tệp trực tiếp. Hãy mở bằng Chay-Compass.bat (http://localhost:8765) hoặc trang web nội bộ.');
    await loadGIS();
    return new Promise((ok, no) => {
      tokenClient = G.google.accounts.oauth2.initTokenClient({
        client_id: clientId, scope: SCOPE, hint: email || undefined, prompt: '',
        callback: r => { if (r.error) return no(new Error('Google từ chối: ' + r.error)); token = r.access_token; tokenExp = Date.now() + (r.expires_in - 60) * 1000; profile().then(p => { account = p.emailAddress; ok(p); }, no); },
        error_callback: e => no(new Error('Đăng nhập bị hủy hoặc chặn cửa sổ bật lên (' + (e.type || e.message) + ').'))
      });
      tokenClient.requestAccessToken();
    });
  }
  async function ensureToken() {
    if (token && Date.now() < tokenExp) return;
    if (!tokenClient) throw new Error('Chưa đăng nhập Gmail.');
    await new Promise((ok, no) => { tokenClient.callback = r => { if (r.error) return no(new Error(r.error)); token = r.access_token; tokenExp = Date.now() + (r.expires_in - 60) * 1000; ok(); }; tokenClient.requestAccessToken({ prompt: '' }); });
  }
  async function call(path, tries = 5) {
    await ensureToken();
    for (let i = 0; i < tries; i++) {
      const r = await fetch(API + path, { headers: { Authorization: 'Bearer ' + token } });
      if (r.ok) return r.json();
      if (r.status === 429 || r.status >= 500) { await new Promise(s => setTimeout(s, 500 * 2 ** i + Math.random() * 300)); continue; }
      if (r.status === 401) { token = null; await ensureToken(); continue; }
      const t = await r.text(); throw new Error(`Gmail API ${r.status}: ${t.slice(0, 200)}`);
    }
    throw new Error('Gmail API bận, thử lại sau.');
  }
  const profile = () => call('/profile');
  /* Liệt kê id thư khớp truy vấn (tối đa max). */
  async function list(q, max = 500, onProgress) {
    const ids = []; let pageToken = '';
    do {
      const r = await call(`/messages?q=${encodeURIComponent(q)}&maxResults=${Math.min(500, max - ids.length)}${pageToken ? '&pageToken=' + pageToken : ''}`);
      (r.messages || []).forEach(m => ids.push(m.id)); pageToken = r.nextPageToken || '';
      onProgress && onProgress(ids.length);
    } while (pageToken && ids.length < max);
    return ids;
  }
  const b64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const utf8 = u => new TextDecoder().decode(u);
  const hdr = (h, n) => (h.find(x => x.name.toLowerCase() === n) || {}).value || '';
  function addrs(v) { return (v || '').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s => s.trim()).filter(Boolean).map(s => { const m = s.match(/^(.*?)\s*<([^>]+)>$/); return m ? { name: m[1].replace(/"/g, '').trim(), email: m[2].toLowerCase() } : { name: '', email: s.replace(/[<>"]/g, '').toLowerCase() }; }); }
  /* Chuẩn hóa một thư Gmail về dạng dùng chung cho các chuyên mục. */
  function normalize(m, maxBody = 4000) {
    const h = m.payload?.headers || []; const atts = []; let body = '', html = '';
    (function walk(p) { if (!p) return; if (p.filename && p.body?.attachmentId) atts.push({ id: p.body.attachmentId, filename: p.filename, mimeType: p.mimeType, size: p.body.size || 0 });
      else if (p.mimeType === 'text/plain' && p.body?.data && !body) body = utf8(b64(p.body.data));
      else if (p.mimeType === 'text/html' && p.body?.data && !html) html = utf8(b64(p.body.data));
      (p.parts || []).forEach(walk); })(m.payload);
    if (!body && html) body = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<br\s*\/?>|<\/p>|<\/div>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
    body = body.split(/\n(?:>|On .+wrote:|Vào .+đã viết:|From: |-----Original)/)[0].slice(0, maxBody);
    return { id: m.id, threadId: m.threadId, date: new Date(+m.internalDate).toISOString(), labels: m.labelIds || [],
      from: addrs(hdr(h, 'from'))[0] || { name: '', email: '' }, to: addrs(hdr(h, 'to')), cc: addrs(hdr(h, 'cc')),
      subject: hdr(h, 'subject'), snippet: (m.snippet || '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&'), body, attachments: atts };
  }
  /* Tải đầy đủ nhiều thư, chạy song song có giới hạn. */
  async function getMany(ids, onProgress, conc = 6) {
    const out = new Array(ids.length); let i = 0, done = 0;
    async function worker() { while (i < ids.length) { const k = i++; try { out[k] = normalize(await call(`/messages/${ids[k]}?format=full`)); } catch (e) { out[k] = null; } done++; onProgress && onProgress(done, ids.length); } }
    await Promise.all(Array.from({ length: conc }, worker));
    return out.filter(Boolean);
  }
  async function attachment(msgId, attId) { const r = await call(`/messages/${msgId}/attachments/${attId}`); return b64(r.data); }
  const webLink = id => `https://mail.google.com/mail/?authuser=${encodeURIComponent(account)}#all/${id}`;

  /* Chế độ trình diễn: dùng hộp thư mẫu trong mock/mock-data.js (không đăng nhập). */
  const Mock = {
    on: false, account: 'demo@congty-mau.vn',
    async connect() { if (!G.COMPASS_MOCK) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'mock/mock-data.js'; s.onload = ok; s.onerror = () => no(new Error('Không có mock/mock-data.js')); document.head.appendChild(s); }); this.on = true; return { emailAddress: this.account }; },
    match(m, q) { // bộ lọc đơn giản: từ khóa trong tiêu đề/nội dung/tên tệp, after:, has:attachment, newer_than:
      const t = (m.subject + ' ' + m.body + ' ' + m.attachments.map(a => a.filename).join(' ')).toLowerCase();
      if (/has:attachment/.test(q) && !m.attachments.length) return false;
      const af = q.match(/after:(\d{4})\/(\d{1,2})\/(\d{1,2})/); if (af && new Date(m.date) < new Date(+af[1], +af[2] - 1, +af[3])) return false;
      const nt = q.match(/newer_than:(\d+)([dmy])/); if (nt) { const d = new Date(); const n = +nt[1]; if (nt[2] === 'd') d.setDate(d.getDate() - n); if (nt[2] === 'm') d.setMonth(d.getMonth() - n); if (nt[2] === 'y') d.setFullYear(d.getFullYear() - n); if (new Date(m.date) < d) return false; }
      const words = [...q.replace(/\b(has|after|before|newer_than|older_than|category|in|from|to|label):\S+/g, '').matchAll(/"([^"]+)"|([^\s()]+)/g)].map(x => (x[1] || x[2]).toLowerCase()).filter(w => !['or', 'and'].includes(w) && !w.startsWith('-') && !w.startsWith('subject:'));
      const subj = [...q.matchAll(/subject:\(([^)]*)\)|subject:"([^"]+)"/g)].flatMap(x => (x[1] || x[2]).split(/\s+OR\s+/i).map(s => s.replace(/"/g, '').toLowerCase().trim()));
      if (subj.length && !subj.some(w => m.subject.toLowerCase().includes(w))) return false;
      return !words.length || words.some(w => t.includes(w));
    },
    async list(q, max = 500) { return G.COMPASS_MOCK.messages.filter(m => this.match(m, q)).slice(0, max).map(m => m.id); },
    async getMany(ids, onProgress) { const r = G.COMPASS_MOCK.messages.filter(m => ids.includes(m.id)); onProgress && onProgress(r.length, r.length); return JSON.parse(JSON.stringify(r)); },
    async attachment(msgId, attId) { return b64(G.COMPASS_MOCK.attachments[attId]); }
  };
  G.CompassGmail = {
    connect: (cid, email) => Mock.on ? Mock.connect() : connect(cid, email),
    demo: () => Mock.connect(),
    list: (q, max, p) => Mock.on ? Mock.list(q, max) : list(q, max, p),
    getMany: (ids, p) => Mock.on ? Mock.getMany(ids, p) : getMany(ids, p),
    attachment: (m, a) => Mock.on ? Mock.attachment(m, a) : attachment(m, a),
    webLink, get account() { return Mock.on ? Mock.account : account }, get demoMode() { return Mock.on }, normalize
  };
})(window);

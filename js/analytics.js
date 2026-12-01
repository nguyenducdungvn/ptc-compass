/* PHATECO Compass – phân tích thư điện tử cho các chuyên mục Dự án, Khách hàng, Đấu thầu & báo giá.
   Hàm thuần (không phụ thuộc giao diện) để chạy được cả trong trình duyệt và Node khi kiểm thử. */
(function (G) {
  'use strict';
  const FREE = /^(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|icloud|me|msn|aol|proton|protonmail|zoho|qq|163|126|naver)\./i;
  const NOREPLY = /(no-?reply|noreply|mailer-daemon|notification|calendar-notification|postmaster|bounce|newsletter|marketing|basesender|google\.com$|facebookmail|linkedin)/i;
  const day = 864e5;
  const dom = e => (e || '').split('@')[1] || '';
  const strip = s => (s || '').replace(/^\s*((re|fw|fwd|tl|tr|trả lời|chuyển tiếp)\s*:\s*)+/i, '').replace(/\s+/g, ' ').trim();
  const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const ym = d => d.slice(0, 7);
  /* Ngữ cảnh: tên miền nội bộ, xác định thư đi/đến và đối tác */
  function ctxOf(account, extraInternal) {
    const d = dom(account).toLowerCase(); const internal = new Set([d, ...(extraInternal || []).map(x => x.toLowerCase())].filter(Boolean));
    const isInt = e => internal.has(dom(e).toLowerCase());
    const partyOf = e => { if (!e || isInt(e) || NOREPLY.test(e)) return null; const d2 = dom(e).toLowerCase(); return FREE.test(d2) ? e.toLowerCase() : d2; };
    return { account, internal, isInt, partyOf };
  }
  /* Gom thư theo luồng, tính ai gửi cuối, thời gian phản hồi */
  function threads(msgs, ctx) {
    const by = new Map();
    msgs.forEach(m => { if (!by.has(m.threadId)) by.set(m.threadId, []); by.get(m.threadId).push(m); });
    return [...by.values()].map(ms => {
      ms.sort((a, b) => a.date.localeCompare(b.date));
      const last = ms[ms.length - 1], first = ms[0]; const parties = new Map(); const resp = [];
      ms.forEach((m, i) => {
        [m.from, ...m.to, ...m.cc].forEach(a => { const p = ctx.partyOf(a.email); if (p) parties.set(p, (parties.get(p) || 0) + (a === m.from ? 2 : 1)); });
        if (!ctx.isInt(m.from.email) && ctx.partyOf(m.from.email)) { const nx = ms.slice(i + 1).find(x => ctx.isInt(x.from.email)); if (nx) resp.push((new Date(nx.date) - new Date(m.date)) / 36e5); }
      });
      const ask = /\?|đề nghị|yêu cầu|vui lòng|xin |cần |gửi giúp|please|kindly|request|could you|can you|khiếu nại|gấp|urgent/i.test(last.subject.replace(/^(re|fw|fwd)\s*:\s*/i, '') + ' ' + last.body + ' ' + last.snippet);
      const lastExt = !ctx.isInt(last.from.email) && !!ctx.partyOf(last.from.email) && (ask || ms.length === 1);
      return { id: first.threadId, subject: strip(first.subject), first: first.date, last: last.date, n: ms.length, msgs: ms,
        parties: [...parties.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]), lastExt,
        waitDays: lastExt ? (Date.now() - new Date(last.date)) / day : 0, respHours: resp,
        atts: ms.flatMap(m => m.attachments.map(a => ({ ...a, msg: m.id, date: m.date }))),
        text: ms.map(m => m.subject + ' ' + m.snippet + ' ' + m.body).join(' ') };
    }).sort((a, b) => b.last.localeCompare(a.last));
  }
  const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
  const monthly = (list, f = x => x.date) => { const o = {}; list.forEach(x => { const k = ym(f(x)); o[k] = (o[k] || 0) + 1; }); return o; };
  // Chủ đề trao đổi
  const TOPIC = {
    'Báo giá / chào giá': /báo giá|bao gia|chào giá|quotation|\bquote\b|rfq|price/i,
    'Đấu thầu': /thầu|tender|\bitb\b|bid\b|bidding|\brfp\b/i,
    'Hợp đồng / PO': /hợp đồng|hop dong|contract|\bpo\b|purchase order|đơn đặt hàng|phụ lục/i,
    'Kỹ thuật / triển khai': /kỹ thuật|ky thuat|technical|procedure|quy trình|kế hoạch|mobiliz|huy động|tiến độ|schedule|inspection|kiểm tra|report|báo cáo/i,
    'Nghiệm thu / XNKL': /nghiệm thu|xác nhận khối lượng|xnkl|acceptance|completion|biên bản/i,
    'Thanh toán / công nợ': /thanh toán|công nợ|cong no|hóa đơn|hoá đơn|invoice|payment|đối chiếu|tạm ứng/i,
    'Khiếu nại / sự cố': /khiếu nại|phàn nàn|complain|sự cố|incident|ncr|non-?conform|không đạt|reject|phạt|penalt/i,
    'Lịch họp / làm việc': /mời họp|lịch họp|meeting|invitation|thư mời|cuộc họp/i
  };
  const topicsOf = t => Object.keys(TOPIC).filter(k => TOPIC[k].test(t));
  const RISK = /chậm|trễ|delay|gấp|urgent|khẩn|khiếu nại|complain|sự cố|incident|ncr|phạt|penalt|chưa thanh toán|quá hạn|overdue|escalat|không đạt|reject/i;
  // Giai đoạn dự án (thứ tự tăng dần)
  const STAGES = [['Chào giá', /báo giá|chào giá|quotation|rfq|offer/i], ['Đấu thầu', /hồ sơ thầu|mời thầu|tender|bid\b|itb/i], ['Hợp đồng / PO', /hợp đồng|contract|\bpo\b|purchase order|loa\b|letter of award/i], ['Triển khai', /huy động|mobiliz|triển khai|kế hoạch kiểm tra|procedure|lịch làm việc|nhân sự đi|site/i], ['Báo cáo kết quả', /báo cáo|report|kết quả kiểm tra|result/i], ['Nghiệm thu / XNKL', /nghiệm thu|xác nhận khối lượng|xnkl|acceptance|completion certificate/i], ['Hóa đơn / thanh toán', /hóa đơn|hoá đơn|invoice|thanh toán|payment/i]];
  const stageOf = t => { let s = -1; STAGES.forEach((x, i) => { if (x[1].test(t)) s = i; }); return s; };
  // Loại tài liệu đính kèm
  const DOC = [['Báo giá', /báo.?giá|bao.?gia|quot|offer|chao.?gia/i], ['Hợp đồng/PO', /hợp.?đồng|hop.?dong|contract|\bpo\b|purchase/i], ['Hồ sơ thầu', /thầu|thau|tender|bid|itb|rfq/i], ['Biên bản', /biên.?bản|bien.?ban|bbh|bbnt|minutes|mom\b/i], ['Báo cáo', /báo.?cáo|bao.?cao|report/i], ['Hóa đơn/thanh toán', /hóa.?đơn|hoa.?don|invoice|payment|thanh.?toan/i], ['Bản vẽ/kỹ thuật', /drawing|bản.?vẽ|procedure|quy.?trình|spec|wps|pqr/i]];
  const docType = f => (DOC.find(d => d[1].test(f)) || ['Khác'])[0];

  /* ---------- Chuyên mục Khách hàng ---------- */
  function customers(msgs, ctx, opt = {}) {
    const th = threads(msgs, ctx); const C = new Map(); const now = Date.now();
    th.forEach(t => { const p = t.parties[0]; if (!p) return; if (!C.has(p)) C.set(p, { id: p, names: new Map(), threads: [], inb: 0, out: 0, resp: [], topics: {}, monthly: {}, atts: 0, open: [], risk: [] });
      const c = C.get(p); c.threads.push(t);
      t.msgs.forEach(m => { if (ctx.isInt(m.from.email)) c.out++; else if (ctx.partyOf(m.from.email) === p || dom(m.from.email) === p) { c.inb++; const nm = m.from.name || m.from.email; c.names.set(nm + ' <' + m.from.email + '>', (c.names.get(nm + ' <' + m.from.email + '>') || 0) + 1); } const k = ym(m.date); c.monthly[k] = (c.monthly[k] || 0) + 1; });
      c.resp.push(...t.respHours); c.atts += t.atts.length; topicsOf(t.text).forEach(x => c.topics[x] = (c.topics[x] || 0) + 1);
      if (t.lastExt && t.waitDays > (opt.waitDays || 3)) c.open.push(t); if (RISK.test(t.text)) c.risk.push(t); });
    const recent = now - 90 * day, prior = now - 180 * day;
    const list = [...C.values()].map(c => { const ms = c.threads.flatMap(t => t.msgs); const r90 = ms.filter(m => +new Date(m.date) >= recent).length, p90 = ms.filter(m => +new Date(m.date) >= prior && +new Date(m.date) < recent).length;
      const last = c.threads[0].last; const silent = (now - new Date(last)) / day;
      // điểm sức khỏe 0–100: hoạt động gần đây, phản hồi nhanh, ít việc treo, ít rủi ro
      const mr = median(c.resp); let h = 60; h += Math.max(-25, Math.min(20, (r90 - p90) * 2)); if (mr != null) h += mr <= 24 ? 10 : mr <= 72 ? 0 : -10; h -= Math.min(25, c.open.length * 8); h -= Math.min(20, c.risk.length * 4); if (silent > 120) h -= 15; h = Math.max(0, Math.min(100, Math.round(h)));
      return { id: c.id, name: c.id, contacts: [...c.names.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]), threads: c.threads.length, msgs: ms.length, inb: c.inb, out: c.out, last, silent: Math.round(silent), r90, p90, respMed: mr, topics: c.topics, monthly: c.monthly, atts: c.atts, open: c.open.map(t => ({ id: t.id, subject: t.subject, wait: Math.round(t.waitDays), last: t.last, msg: t.msgs[t.msgs.length - 1].id })), risk: c.risk.slice(0, 8).map(t => ({ subject: t.subject, last: t.last, msg: t.msgs[t.msgs.length - 1].id })), recent: c.threads.slice(0, 8).map(t => ({ subject: t.subject, last: t.last, n: t.n, msg: t.msgs[t.msgs.length - 1].id })), health: h };
    }).sort((a, b) => b.msgs - a.msgs);
    const all = list.reduce((a, c) => a + c.msgs, 0);
    return { kind: 'customers', n: list.length, msgs: msgs.length, threads: th.length, list, monthly: monthly(msgs), respMed: median(list.flatMap(c => C.get(c.id).resp)), openTotal: list.reduce((a, c) => a + c.open.length, 0), top5share: all ? list.slice(0, 5).reduce((a, c) => a + c.msgs, 0) / all : 0 };
  }
  /* ---------- Chuyên mục Dự án ---------- */
  const PROJ_RE = /(?:dự án|du an|\bDA\b|project|gói thầu|goi thau|package|hợp đồng số|contract no\.?)\s*[:\-–]?\s*([A-Za-zÀ-ỹ0-9][^,;:()\[\]\n]{2,70})/gi;
  function suggestProjects(msgs, max = 25) {
    const c = new Map();
    msgs.forEach(m => { const s = strip(m.subject); let g; PROJ_RE.lastIndex = 0; while ((g = PROJ_RE.exec(s))) { let k = g[1].split(/\s[-–]\s|\s#/)[0].replace(/\s+(ngày|date|tháng|năm|giai đoạn|phase)\b.*$/i, '').replace(/[.\s]+$/, '').trim(); if (k.length < 3) continue; k = k.split(' ').slice(0, 8).join(' '); const kk = norm(k); const e = c.get(kk) || { name: k, n: 0, threads: new Set() }; e.n++; e.threads.add(m.threadId); c.set(kk, e); } });
    return [...c.values()].filter(e => e.threads.size >= 2).sort((a, b) => b.threads.size - a.threads.size).slice(0, max).map(e => ({ name: e.name, keywords: [e.name], threads: e.threads.size }));
  }
  function projects(msgs, ctx, defs) {
    const th = threads(msgs, ctx);
    const res = defs.map(d => {
      const kws = (d.keywords && d.keywords.length ? d.keywords : [d.name]).map(norm).filter(Boolean);
      const ts = th.filter(t => kws.some(k => norm(t.subject + ' ' + t.text).includes(k)));
      if (!ts.length) return { name: d.name, keywords: d.keywords, threads: 0 };
      const ms = ts.flatMap(t => t.msgs).sort((a, b) => a.date.localeCompare(b.date));
      const allText = ts.map(t => t.text).join(' ');
      let stage = -1, stageDate = null; ms.forEach(m => { const s = stageOf(m.subject + ' ' + m.snippet + ' ' + m.attachments.map(a => a.filename).join(' ')); if (s >= stage && s >= 0) { stage = s; stageDate = m.date; } });
      const parties = {}; ts.forEach(t => t.parties.forEach(p => parties[p] = (parties[p] || 0) + 1));
      const people = {}; ms.forEach(m => { const k = (m.from.name || m.from.email); people[k] = (people[k] || 0) + 1; });
      const docs = {}; ts.flatMap(t => t.atts).forEach(a => { const k = docType(a.filename); (docs[k] = docs[k] || []).push({ f: a.filename, date: a.date, msg: a.msg }); });
      const risks = ts.filter(t => RISK.test(t.text)).map(t => ({ subject: t.subject, last: t.last, msg: t.msgs[t.msgs.length - 1].id }));
      const open = ts.filter(t => t.lastExt && t.waitDays > 3).map(t => ({ subject: t.subject, wait: Math.round(t.waitDays), msg: t.msgs[t.msgs.length - 1].id }));
      const quiet = (Date.now() - new Date(ms[ms.length - 1].date)) / day;
      const status = open.length ? 'Đang chờ phản hồi' : risks.length && quiet < 30 ? 'Có rủi ro' : quiet > 60 ? 'Im lặng > 60 ngày' : 'Bình thường';
      return { name: d.name, keywords: d.keywords, threads: ts.length, msgs: ms.length, first: ms[0].date, last: ms[ms.length - 1].date, quietDays: Math.round(quiet), stage, stageName: stage >= 0 ? STAGES[stage][0] : 'Chưa xác định', stageDate, monthly: monthly(ms), parties: Object.entries(parties).sort((a, b) => b[1] - a[1]).slice(0, 5), people: Object.entries(people).sort((a, b) => b[1] - a[1]).slice(0, 6), docs, risks: risks.slice(0, 8), open, status, topics: topicsOf(allText), timeline: ts.slice(0, 10).map(t => ({ subject: t.subject, last: t.last, n: t.n, msg: t.msgs[t.msgs.length - 1].id })) };
    }).sort((a, b) => (b.last || '').localeCompare(a.last || ''));
    return { kind: 'projects', list: res, stages: STAGES.map(s => s[0]), msgs: msgs.length };
  }
  /* ---------- Chuyên mục Đấu thầu & báo giá ---------- */
  const WIN = /(?<!không )trúng thầu|(?<!khong )trung thau|(?<!không )được chọn|awarded|letter of award|\bloa\b|purchase order|\bpo số|xác nhận đặt hàng|chấp thuận báo giá|đồng ý báo giá|accept(ed)? (your|the) (offer|quotation)/i;
  const LOSE = /không trúng|khong trung|không được chọn|unsuccessful|regret|not been selected|rejected|đã chọn nhà thầu khác|hủy thầu|cancel/i;
  const REQ = /mời thầu|mời chào giá|đề nghị báo giá|yêu cầu báo giá|request for quotation|\brfq\b|invitation to bid|\bitb\b|\brfp\b|enquiry|inquiry|hồ sơ mời thầu/i;
  const DL_RE = /(?:hạn (?:nộp|chót)|thời hạn nộp|đóng thầu|closing date|deadline|submission date|due date)[^0-9]{0,30}(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/i;
  function tenders(msgs, ctx) {
    const th = threads(msgs, ctx); const now = Date.now();
    const list = th.map(t => {
      const first = t.msgs[0]; const reqIn = REQ.test(t.text) && t.msgs.some(m => !ctx.isInt(m.from.email));
      const sent = t.msgs.some(m => ctx.isInt(m.from.email) && (/báo giá|chào giá|quotation|offer|hồ sơ dự thầu|bid/i.test(m.subject + ' ' + m.body) || m.attachments.some(a => /báo.?giá|bao.?gia|quot|offer|thau|bid/i.test(a.filename))));
      const later = t.msgs.slice(1).map(m => m.subject + ' ' + m.body).join(' ');
      const outcome = !(reqIn || sent) ? '' : LOSE.test(later) ? 'Không trúng' : WIN.test(later) ? 'Trúng / có PO' : '';
      let deadline = null; const g = t.text.match(DL_RE); if (g) { let y = +g[3]; if (y < 100) y += 2000; const d = new Date(y, +g[2] - 1, +g[1]); if (!isNaN(d)) deadline = d.toISOString(); }
      const inMsg = t.msgs.find(m => !ctx.isInt(m.from.email)); const outMsg = inMsg && t.msgs.find(m => ctx.isInt(m.from.email) && m.date > inMsg.date);
      return { subject: t.subject, party: t.parties[0] || '(nội bộ)', first: t.first, last: t.last, n: t.n, reqIn, sent, outcome, deadline, respH: outMsg ? (new Date(outMsg.date) - new Date(inMsg.date)) / 36e5 : null, msg: t.msgs[t.msgs.length - 1].id, atts: t.atts.map(a => a.filename) };
    }).filter(x => x.reqIn || x.sent || x.outcome);
    const reqs = list.filter(x => x.reqIn), answered = reqs.filter(x => x.sent), decided = list.filter(x => x.outcome), won = decided.filter(x => x.outcome.startsWith('Trúng'));
    const upcoming = list.filter(x => x.deadline && +new Date(x.deadline) >= now - day && !x.sent).sort((a, b) => a.deadline.localeCompare(b.deadline));
    const byParty = {}; reqs.forEach(x => { const p = x.party; const e = byParty[p] = byParty[p] || { party: p, req: 0, sent: 0, won: 0 }; e.req++; if (x.sent) e.sent++; if (x.outcome.startsWith('Trúng')) e.won++; });
    return { kind: 'tenders', list, n: list.length, reqs: reqs.length, answered: answered.length, decided: decided.length, won: won.length, respMed: median(answered.map(x => x.respH).filter(v => v != null)), upcoming: upcoming.slice(0, 15), byParty: Object.values(byParty).sort((a, b) => b.req - a.req).slice(0, 15), monthly: monthly(reqs, x => x.first), msgs: msgs.length };
  }
  G.CompassAnalytics = { ctxOf, threads, customers, projects, suggestProjects, tenders, topicsOf, docType, STAGES: STAGES.map(s => s[0]), TOPICS: Object.keys(TOPIC), median, strip };
})(typeof window !== 'undefined' ? window : globalThis);

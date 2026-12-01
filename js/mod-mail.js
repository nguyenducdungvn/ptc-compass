/* PHATECO Compass – chuyên mục Khách hàng, Dự án, Đấu thầu & báo giá. */
(function (G) {
  'use strict';
  const { $, $$, esc, f1, f0, dmy, hrs, monthsBetween, line, bars, kpis, table, healthColor } = G.UI;
  const A = G.CompassAnalytics; const MODS = G.CompassModules = G.CompassModules || [];
  const link = (api, id, t) => `<a href="${api.gmail.webLink(id)}" target="_blank" rel="noopener">${esc(t)}</a>`;
  const nm = (api, d) => api.aliases()[d] || d;
  /* Tải thư theo truy vấn, chỉ tải thư mới so với lần trước */
  async function fetchMail(api, keep = 1500) {
    const g = api.gmail; api.progress(.02, 'Đang tìm thư…');
    const ids = await g.list(api.query, api.max, n => api.progress(.05, `Đã tìm thấy ${n} thư…`));
    const old = new Map((api.prev?.msgs || []).map(m => [m.id, m]));
    const need = ids.filter(id => !old.has(id)); api.log(`Tìm thấy ${ids.length} thư, cần tải mới ${need.length}.`);
    const got = await g.getMany(need, (d, n) => api.progress(.08 + .85 * d / n, `Đang tải thư ${d}/${n}…`));
    got.forEach(m => { m.body = (m.body || '').slice(0, keep); });
    const set = new Set(ids); const msgs = [...[...old.values()].filter(m => set.has(m.id)), ...got].sort((a, b) => b.date.localeCompare(a.date));
    return msgs;
  }
  const actMonths = monthly => { const ks = Object.keys(monthly).sort(); return monthsBetween(ks[0], ks[ks.length - 1]); };

  /* ===================== KHÁCH HÀNG ===================== */
  MODS.push({
    id: 'customers', name: 'Trao đổi khách hàng', short: 'Khách hàng', max: 3000,
    blurb: 'Gom thư theo đối tác bên ngoài: mức độ trao đổi, thời gian phản hồi, thư đang chờ trả lời, dấu hiệu rủi ro và điểm sức khỏe quan hệ.',
    defaultQuery: () => 'newer_than:1y -category:promotions -category:social -category:forums',
    async run(api) { const msgs = await fetchMail(api); const r = A.customers(msgs, api.ctx()); return { msgs, result: r, summary: `${r.n} đối tác, ${r.openTotal} luồng chờ phản hồi` }; },
    render(c, el, api) {
      const r = A.customers(c.msgs, api.ctx()); const L = r.list.filter(x => x.msgs >= 2);
      const ms = actMonths(r.monthly);
      el.innerHTML = kpis([[f0(L.length), 'Đối tác có ≥ 2 thư'], [f0(r.msgs), 'Thư đã phân tích'], [hrs(r.respMed), 'Thời gian phản hồi trung vị', r.respMed > 48], [f0(r.openTotal), 'Luồng khách đang chờ trả lời (> 3 ngày)', r.openTotal > 0], [Math.round(r.top5share * 100) + '%', 'Tỷ trọng thư của 5 đối tác lớn nhất', r.top5share > .6]]) +
        `<div class="g2"><div class="panel"><h3>Thư trao đổi theo tháng</h3><div class="fig sm" id="cF"><svg></svg></div></div><div class="panel r"><h3>Đối tác cần chú ý</h3><div class="bars" id="cAtt"></div><p class="src">Điểm sức khỏe thấp: hoạt động giảm, chờ phản hồi, có dấu hiệu khiếu nại hoặc chậm thanh toán.</p></div></div>
        <div class="panel"><h3>Danh sách đối tác</h3><div class="row noprint"><input id="cFind" type="search" placeholder="Lọc theo tên miền hoặc tên" style="max-width:22em"></div><div class="scroll" id="cTab"></div></div><div id="cDet"></div>`;
      line('#cF', [{ d: r.monthly, c: 'var(--navy2)', bar: 1 }], { months: ms, all: 1 });
      bars('#cAtt', [...L].sort((a, b) => a.health - b.health).slice(0, 8).map(x => [nm(api, x.name), x.health, 'red']), 100);
      const draw = () => { const q = ($('#cFind').value || '').toLowerCase(); const rows = L.filter(x => !q || (x.name + nm(api, x.name) + x.contacts.join(' ')).toLowerCase().includes(q));
        $('#cTab').innerHTML = table(['Đối tác', { t: 'Thư', n: 1 }, { t: '90 ngày (trước đó)', n: 1 }, { t: 'Phản hồi TV', n: 1 }, { t: 'Chờ trả lời', n: 1 }, { t: 'Rủi ro', n: 1 }, { t: 'Sức khỏe', n: 1 }, 'Lần cuối'],
          rows.map(x => [`<a href="#" data-c="${esc(x.id)}">${esc(nm(api, x.name))}</a>${nm(api, x.name) !== x.name ? `<div class="src">${esc(x.name)}</div>` : ''}`, f0(x.msgs), `${x.r90} (${x.p90})`, hrs(x.respMed), x.open.length ? `<b style="color:var(--red2)">${x.open.length}</b>` : '0', x.risk.length || '0', `<span class="health" style="background:${healthColor(x.health)}">${x.health}</span>`, dmy(x.last)]), 'stack'); };
      draw(); $('#cFind').oninput = draw;
      $('#cTab').onclick = e => { const a = e.target.closest('[data-c]'); if (!a) return; e.preventDefault(); const x = L.find(y => y.id === a.dataset.c); $('#cDet').innerHTML = detail(x); $('#cDet').scrollIntoView({ behavior: 'smooth' }); };
      const detail = x => `<div class="card"><h3>${esc(nm(api, x.name))}</h3><p class="src">${esc(x.name)} · ${x.threads} luồng, ${x.msgs} thư (${x.inb} đến, ${x.out} đi) · ${x.atts} tệp · im lặng ${x.silent} ngày</p>
        <div class="g2e"><div><h3>Người liên hệ chính</h3><p>${x.contacts.map(esc).join('<br>') || '–'}</p><h3>Chủ đề trao đổi</h3><p>${Object.entries(x.topics).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span class="tag b">${esc(k)}: ${v}</span>`).join('') || '–'}</p></div>
        <div><h3>Đang chờ mình trả lời</h3>${x.open.length ? '<ul>' + x.open.map(o => `<li>${link(api, o.msg, o.subject)} <span class="tag r">${o.wait} ngày</span></li>`).join('') + '</ul>' : '<p class="src">Không có</p>'}
        <h3>Dấu hiệu rủi ro</h3>${x.risk.length ? '<ul>' + x.risk.map(o => `<li>${link(api, o.msg, o.subject)} <span class="src">${dmy(o.last)}</span></li>`).join('') + '</ul>' : '<p class="src">Không có</p>'}</div></div>
        <h3>Trao đổi gần nhất</h3><ul>${x.recent.map(o => `<li>${link(api, o.msg, o.subject)} <span class="src">${dmy(o.last)} · ${o.n} thư</span></li>`).join('')}</ul></div>`;
    },
    report(c, api) { const r = A.customers(c.msgs, api.ctx()); const L = r.list.filter(x => x.msgs >= 2);
      return [{ html: kpis([[f0(L.length), 'Đối tác có ≥ 2 thư'], [hrs(r.respMed), 'Phản hồi trung vị'], [f0(r.openTotal), 'Luồng chờ trả lời', r.openTotal > 0], [Math.round(r.top5share * 100) + '%', 'Tỷ trọng 5 đối tác lớn']]) },
        { h: 'Đối tác chính', html: table(['Đối tác', { t: 'Thư', n: 1 }, { t: '90 ngày', n: 1 }, { t: 'Phản hồi TV', n: 1 }, { t: 'Chờ', n: 1 }, { t: 'Sức khỏe', n: 1 }, 'Lần cuối'], L.slice(0, 25).map(x => [esc(nm(api, x.name)), f0(x.msgs), x.r90, hrs(x.respMed), x.open.length, x.health, dmy(x.last)])) },
        { h: 'Thư khách hàng đang chờ trả lời', html: table(['Đối tác', 'Tiêu đề', { t: 'Số ngày chờ', n: 1 }], L.flatMap(x => x.open.map(o => [esc(nm(api, x.name)), esc(o.subject), o.wait])).sort((a, b) => b[2] - a[2]).slice(0, 30)) }]; },
    digest(c, api) { const r = A.customers(c.msgs, api.ctx()); return { doi_tac: r.n, thu: r.msgs, phan_hoi_trung_vi_gio: r.respMed, luong_cho_tra_loi: r.openTotal, ty_trong_top5: r.top5share, top: r.list.slice(0, 12).map(x => ({ ten: nm(api, x.name), thu: x.msgs, thu_90_ngay: x.r90, thu_90_ngay_truoc: x.p90, cho_tra_loi: x.open.length, rui_ro: x.risk.map(o => o.subject).slice(0, 3), suc_khoe: x.health, chu_de: x.topics })) }; }
  });

  /* ===================== DỰ ÁN ===================== */
  const parseDefs = s => (s || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [n, k] = l.split('|'); return { name: n.trim(), keywords: (k || n).split(',').map(x => x.trim()).filter(Boolean) }; });
  const stageBar = r => `<div class="stage" title="${esc(r.stageName)}">${A.STAGES.map((s, i) => `<i class="${i < r.stage ? 'on' : i === r.stage ? 'cur' : ''}"></i>`).join('')}</div><span class="src">${esc(r.stageName)}</span>`;
  MODS.push({
    id: 'projects', name: 'Dự án', short: 'Dự án', max: 3000,
    blurb: 'Theo dõi từng dự án qua thư: giai đoạn (chào giá → hợp đồng → triển khai → nghiệm thu → thanh toán), đối tác, tài liệu, việc đang chờ và rủi ro.',
    defaultQuery: () => '(dự án OR project OR "gói thầu" OR "hợp đồng" OR PO OR "nghiệm thu" OR "báo giá" OR "hóa đơn") newer_than:18m -category:promotions -category:social',
    extraOptions: S => `<label class="f" style="margin-top:8px">Danh sách dự án (mỗi dòng: Tên | từ khóa 1, từ khóa 2). Để trống để Compass tự gợi ý.<textarea id="pDefs" placeholder="Lô B – Ô Môn | Lô B, O Mon">${esc(S.projects)}</textarea></label>`,
    readOptions: S => { const t = $('#pDefs'); if (t) S.projects = t.value; },
    async run(api) { const msgs = await fetchMail(api); let defs = parseDefs(api.settings.projects); if (!defs.length) { defs = A.suggestProjects(msgs, 20); api.log(`Tự gợi ý ${defs.length} dự án từ tiêu đề thư.`); } const r = A.projects(msgs, api.ctx(), defs); return { msgs, defs, result: r, summary: `${r.list.filter(x => x.threads).length} dự án` }; },
    render(c, el, api) {
      const defs = parseDefs(api.settings.projects).length ? parseDefs(api.settings.projects) : c.defs; const r = A.projects(c.msgs, api.ctx(), defs); const L = r.list.filter(x => x.threads);
      const sug = A.suggestProjects(c.msgs, 30);
      el.innerHTML = kpis([[f0(L.length), 'Dự án có trao đổi'], [f0(L.filter(x => x.open.length).length), 'Dự án có thư chờ trả lời', L.some(x => x.open.length)], [f0(L.filter(x => x.risks.length).length), 'Dự án có dấu hiệu rủi ro', L.some(x => x.risks.length)], [f0(L.filter(x => x.stage >= 5).length), 'Đã tới nghiệm thu / thanh toán'], [f0(L.filter(x => x.quietDays > 60).length), 'Im lặng > 60 ngày']]) +
        `<div class="panel"><h3>Bảng theo dõi dự án</h3><div class="scroll">${table(['Dự án', 'Giai đoạn', 'Trạng thái', { t: 'Luồng', n: 1 }, 'Đối tác', { t: 'Chờ', n: 1 }, { t: 'Rủi ro', n: 1 }, 'Lần cuối'], L.map((x, i) => [`<a href="#" data-p="${i}">${esc(x.name)}</a>`, stageBar(x), `<span class="tag ${x.status === 'Bình thường' ? 'g' : 'r'}">${esc(x.status)}</span>`, x.threads, esc(x.parties.map(p => nm(api, p[0])).slice(0, 2).join(', ')), x.open.length, x.risks.length, dmy(x.last)]), 'stack')}</div></div>
        <div id="pDet"></div>
        <details class="card noprint"><summary style="cursor:pointer;font-weight:600;min-height:32px">Gợi ý dự án từ tiêu đề thư (${sug.length}) – bấm để thêm vào danh sách</summary><p class="src">Chọn các dự án muốn theo dõi rồi bấm Thêm; danh sách được lưu trong phần Truy vấn và tùy chọn.</p>
          <div>${sug.map((s, i) => `<label style="display:flex;gap:8px;align-items:center;min-height:36px"><input type="checkbox" data-s="${i}"> ${esc(s.name)} <span class="src">${s.threads} luồng</span></label>`).join('')}</div><div class="row"><button id="pAdd" type="button">Thêm vào danh sách và tính lại</button></div></details>`;
      el.onclick = e => { const a = e.target.closest('[data-p]'); if (!a) return; e.preventDefault(); const x = L[+a.dataset.p]; const ms = actMonths(x.monthly);
        $('#pDet').innerHTML = `<div class="card"><h3>${esc(x.name)}</h3><p class="src">Từ khóa: ${esc((x.keywords || []).join(', '))} · ${dmy(x.first)} → ${dmy(x.last)} · ${x.msgs} thư</p>${stageBar(x)}
          <div class="g2e"><div><h3>Hoạt động theo tháng</h3><div class="fig sm" id="pF"><svg></svg></div><h3>Đối tác và người trao đổi</h3><p>${x.parties.map(p => `<span class="tag b">${esc(nm(api, p[0]))}</span>`).join('')}</p><p class="src">${x.people.map(p => esc(p[0]) + ' (' + p[1] + ')').join(', ')}</p></div>
          <div><h3>Tài liệu theo loại</h3>${Object.entries(x.docs).map(([k, v]) => `<p><b>${esc(k)}</b> (${v.length}): ${v.slice(0, 4).map(d => link(api, d.msg, d.f)).join(', ')}</p>`).join('') || '<p class="src">Không có tệp</p>'}
          <h3>Đang chờ trả lời</h3>${x.open.length ? '<ul>' + x.open.map(o => `<li>${link(api, o.msg, o.subject)} <span class="tag r">${o.wait} ngày</span></li>`).join('') + '</ul>' : '<p class="src">Không có</p>'}
          <h3>Dấu hiệu rủi ro</h3>${x.risks.length ? '<ul>' + x.risks.map(o => `<li>${link(api, o.msg, o.subject)}</li>`).join('') + '</ul>' : '<p class="src">Không có</p>'}</div></div>
          <h3>Diễn biến gần nhất</h3><ul>${x.timeline.map(t => `<li>${dmy(t.last)} – ${link(api, t.msg, t.subject)} <span class="src">${t.n} thư</span></li>`).join('')}</ul></div>`;
        line('#pF', [{ d: x.monthly, c: 'var(--navy2)', bar: 1 }], { months: ms, all: 1 }); $('#pDet').scrollIntoView({ behavior: 'smooth' }); };
      const add = $('#pAdd'); if (add) add.onclick = () => { const pick = $$('[data-s]:checked', el).map(i => sug[+i.dataset.s]); const cur = parseDefs(api.settings.projects).length ? parseDefs(api.settings.projects) : defs; const all = [...cur]; pick.forEach(p => { if (!all.some(d => d.name === p.name)) all.push(p); }); api.settings.projects = all.map(d => d.name + ' | ' + d.keywords.join(', ')).join('\n'); api.saveSettings(); api.rerender(); };
    },
    report(c, api) { const defs = parseDefs(api.settings.projects).length ? parseDefs(api.settings.projects) : c.defs; const L = A.projects(c.msgs, api.ctx(), defs).list.filter(x => x.threads);
      return [{ html: table(['Dự án', 'Giai đoạn', 'Trạng thái', { t: 'Luồng', n: 1 }, 'Đối tác', { t: 'Chờ', n: 1 }, { t: 'Rủi ro', n: 1 }, 'Lần cuối'], L.map(x => [esc(x.name), esc(x.stageName), esc(x.status), x.threads, esc(x.parties.map(p => nm(api, p[0])).slice(0, 2).join(', ')), x.open.length, x.risks.length, dmy(x.last)])) },
        { h: 'Việc cần xử lý', html: '<ul>' + L.flatMap(x => [...x.open.map(o => `<li><b>${esc(x.name)}</b>: chờ trả lời "${esc(o.subject)}" (${o.wait} ngày)</li>`), ...x.risks.slice(0, 2).map(o => `<li><b>${esc(x.name)}</b>: rủi ro – "${esc(o.subject)}"</li>`)]).slice(0, 40).join('') + '</ul>' }]; },
    digest(c, api) { const defs = parseDefs(api.settings.projects).length ? parseDefs(api.settings.projects) : c.defs; return A.projects(c.msgs, api.ctx(), defs).list.filter(x => x.threads).slice(0, 25).map(x => ({ du_an: x.name, giai_doan: x.stageName, trang_thai: x.status, luong: x.threads, lan_cuoi: x.last, doi_tac: x.parties.map(p => nm(api, p[0])).slice(0, 3), cho_tra_loi: x.open.map(o => o.subject), rui_ro: x.risks.map(o => o.subject).slice(0, 3) })); }
  });

  /* ===================== ĐẤU THẦU & BÁO GIÁ ===================== */
  MODS.push({
    id: 'tenders', name: 'Đấu thầu & báo giá', short: 'Đấu thầu', max: 3000,
    blurb: 'Nhận diện yêu cầu báo giá, thư mời thầu, báo giá đã gửi và kết quả: tỷ lệ phản hồi, thời gian phản hồi, tỷ lệ thắng, hạn nộp sắp tới.',
    defaultQuery: () => '("báo giá" OR "chào giá" OR "mời thầu" OR "hồ sơ thầu" OR "hồ sơ mời thầu" OR RFQ OR ITB OR RFP OR quotation OR tender OR "trúng thầu" OR "kết quả lựa chọn nhà thầu") newer_than:2y',
    async run(api) { const msgs = await fetchMail(api); const r = A.tenders(msgs, api.ctx()); return { msgs, result: r, summary: `${r.reqs} yêu cầu, thắng ${r.won}/${r.decided}` }; },
    render(c, el, api) {
      const r = A.tenders(c.msgs, api.ctx()); const ms = actMonths(r.monthly);
      const rate = r.reqs ? r.answered / r.reqs : null, win = r.decided ? r.won / r.decided : null;
      el.innerHTML = kpis([[f0(r.reqs), 'Yêu cầu báo giá / mời thầu nhận được'], [rate == null ? '–' : Math.round(rate * 100) + '%', 'Tỷ lệ đã gửi báo giá / hồ sơ', rate != null && rate < .7], [hrs(r.respMed), 'Thời gian gửi báo giá trung vị'], [f0(r.decided), 'Có kết quả qua thư'], [win == null ? '–' : Math.round(win * 100) + '%', 'Tỷ lệ thắng (trong số có kết quả)', win != null && win < .3], [f0(r.upcoming.length), 'Sắp đến hạn, chưa gửi', r.upcoming.length > 0]]) +
        `<div class="g2"><div class="panel"><h3>Yêu cầu nhận được theo tháng</h3><div class="fig sm" id="tF"><svg></svg></div></div><div class="panel r"><h3>Sắp đến hạn nộp, chưa thấy gửi</h3>${r.upcoming.length ? '<ul>' + r.upcoming.map(x => `<li>${dmy(x.deadline)} – ${link(api, x.msg, x.subject)} <span class="src">${esc(nm(api, x.party))}</span></li>`).join('') + '</ul>' : '<p class="src">Không có</p>'}</div></div>
        <div class="panel"><h3>Theo khách hàng</h3><div class="scroll">${table(['Khách hàng', { t: 'Yêu cầu', n: 1 }, { t: 'Đã gửi', n: 1 }, { t: 'Thắng', n: 1 }], r.byParty.map(x => [esc(nm(api, x.party)), x.req, x.sent, x.won]))}</div></div>
        <div class="panel"><h3>Danh sách luồng thầu / báo giá</h3><div class="row noprint"><select id="tFl" style="max-width:16em"><option value="">Tất cả</option><option value="nosent">Chưa gửi</option><option value="win">Trúng / có PO</option><option value="lose">Không trúng</option></select></div><div class="scroll" id="tTab"></div></div>`;
      line('#tF', [{ d: r.monthly, c: 'var(--navy2)', bar: 1 }], { months: ms, all: 1 });
      const draw = () => { const f = $('#tFl').value; const rows = r.list.filter(x => !f || (f === 'nosent' && x.reqIn && !x.sent) || (f === 'win' && x.outcome.startsWith('Trúng')) || (f === 'lose' && x.outcome === 'Không trúng'));
        $('#tTab').innerHTML = table(['Ngày', 'Tiêu đề', 'Khách hàng', 'Đã gửi', 'Kết quả', 'Hạn nộp', { t: 'Phản hồi', n: 1 }], rows.map(x => [dmy(x.first), link(api, x.msg, x.subject), esc(nm(api, x.party)), x.sent ? '✓' : (x.reqIn ? '<span class="tag r">chưa</span>' : ''), esc(x.outcome || '–'), x.deadline ? dmy(x.deadline) : '–', hrs(x.respH)]), 'stack'); };
      draw(); $('#tFl').onchange = draw;
    },
    report(c, api) { const r = A.tenders(c.msgs, api.ctx()); return [{ html: kpis([[f0(r.reqs), 'Yêu cầu nhận'], [r.reqs ? Math.round(r.answered / r.reqs * 100) + '%' : '–', 'Tỷ lệ gửi báo giá'], [hrs(r.respMed), 'Thời gian phản hồi TV'], [r.decided ? Math.round(r.won / r.decided * 100) + '%' : '–', 'Tỷ lệ thắng (có kết quả)']]) },
      { h: 'Sắp đến hạn, chưa gửi', html: table(['Hạn', 'Tiêu đề', 'Khách hàng'], r.upcoming.map(x => [dmy(x.deadline), esc(x.subject), esc(nm(api, x.party))])) },
      { h: 'Theo khách hàng', html: table(['Khách hàng', { t: 'Yêu cầu', n: 1 }, { t: 'Đã gửi', n: 1 }, { t: 'Thắng', n: 1 }], r.byParty.map(x => [esc(nm(api, x.party)), x.req, x.sent, x.won])) }]; },
    digest(c, api) { const r = A.tenders(c.msgs, api.ctx()); return { yeu_cau: r.reqs, da_gui: r.answered, co_ket_qua: r.decided, thang: r.won, phan_hoi_trung_vi_gio: r.respMed, sap_den_han: r.upcoming.map(x => ({ han: x.deadline, tieu_de: x.subject, khach: nm(api, x.party) })), theo_khach: r.byParty.map(x => ({ ...x, party: nm(api, x.party) })) }; }
  });
})(window);

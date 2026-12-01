/* PHATECO Compass – chuyên mục Chiến lược & đánh giá (không cần Gmail).
   Phần dùng chung: js/insights-public.js. Phần nội bộ (kết quả năm, chấm điểm, khuyến nghị): data/insights-private.js nếu có. */
(function (G) {
  'use strict';
  const { $, esc, f1, kpis, table, line, bars } = G.UI; const MODS = G.CompassModules = G.CompassModules || [];
  const P = () => Object.assign({}, G.COMPASS_INSIGHTS_PUBLIC || {}, G.COMPASS_INSIGHTS_STRATEGY || {}), Q = () => G.COMPASS_INSIGHTS_PRIVATE;
  MODS.push({
    id: 'strategy', name: 'Chiến lược & đánh giá', short: 'Chiến lược', gmail: false,
    blurb: 'Bối cảnh thị trường Việt Nam, ma trận lĩnh vực mới có trọng số điều chỉnh được, lộ trình 2027–2030; kèm kết quả 5 năm và chấm điểm quản trị nếu có dữ liệu nội bộ.',
    available: () => !!Q(),
    render(_, el) {
      const p = P(), q = Q(); const W = p.crit.map(c => c[1]);
      el.innerHTML = (q ? `<h2>Kết quả 5 năm và đánh giá quản trị (nội bộ, ${esc(q.asOf)})</h2><div class="g2"><div class="panel"><div class="legend"><span><span class="sw" style="background:var(--navy2)"></span>Doanh thu</span><span><span class="sw" style="background:var(--line)"></span>Kế hoạch</span><span><span class="sw" style="background:var(--red)"></span>Phải thu KH</span></div><div class="fig" id="sY"><svg></svg></div></div><div class="panel"><h3>Lợi nhuận sau thuế (tỷ)</h3><div class="bars" id="sL"></div><h3 style="margin-top:12px">Giá trị hợp đồng ký (tỷ)</h3><div class="bars" id="sH"></div></div></div>
        <div class="scroll">${table(['Năm', { t: 'DT KH', n: 1 }, { t: 'DT TH', n: 1 }, { t: 'LNST KH', n: 1 }, { t: 'LNST TH', n: 1 }, { t: 'HĐ ký', n: 1 }, { t: 'TN BQ', n: 1 }, { t: 'Lao động', n: 1 }, { t: 'Tổng TS', n: 1 }, { t: 'Phải thu', n: 1 }, { t: 'Đầu tư', n: 1 }], q.annual.map(r => r.map((v, i) => i ? f1(v) : v)))}</div>
        <h3 style="margin-top:20px">Chấm điểm quản trị (1–5)</h3>${q.score.map(s => `<div class="sc"><div><h3>${esc(s[0])}</h3></div><div class="dots${s[1] <= 2 ? ' lo' : ''}">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= s[1] ? 'f' : ''}"></i>`).join('')}</div><div><p>${esc(s[2])}</p>${s[3].map(t => `<span class="tag r">${esc(t)}</span>`).join('')}</div></div>`).join('')}
        <div class="g2e" style="margin-top:20px"><div><h2>Khuyến nghị điều hành</h2><ol class="rec">${q.recs.map(r => `<li><b>${esc(r[0])}</b> ${esc(r[1])}</li>`).join('')}</ol></div><div><h2>Bộ chỉ số điều hành</h2>${table(['Chỉ số', { t: 'Hiện tại', n: 1 }, { t: 'Mục tiêu', n: 1 }, 'Chủ trì'], q.kpi)}<h3 style="margin-top:16px">Nhịp họp đề xuất</h3>${table(['Nhịp', 'Nội dung', 'Ghi chú'], p.cad)}</div></div>`
        : `<div class="note b">Chưa có dữ liệu nội bộ (data/insights-private.js) nên phần kết quả 5 năm và chấm điểm quản trị không hiển thị. Phần chiến lược dưới đây dùng chung cho mọi người.</div><h3>Nhịp họp đề xuất</h3>${table(['Nhịp', 'Nội dung', 'Ghi chú'], p.cad)}`) +
        `<h2 style="margin-top:28px">Lĩnh vực mới có thể phát triển</h2><p>Kéo thanh trọng số để xếp hạng theo ưu tiên của Ban lãnh đạo. Điểm 1–5 là ước lượng ban đầu để thảo luận.</p>
        <div class="g2"><div><div class="wts" id="sW"></div><div id="sO"></div></div><div><h3>Bối cảnh thị trường Việt Nam (12/2026)</h3>${p.ctx.map(c => `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><h3>${esc(c[0])}</h3><p style="font-size:15px">${esc(c[1])} <a href="${esc(c[2])}" target="_blank" rel="noopener">Nguồn</a></p></div>`).join('')}</div></div>
        <h2 style="margin-top:24px">Lộ trình ba chân trời</h2><div class="hz">${p.hz.map(h => `<div><h3>${esc(h[0])}</h3><ul>${h[1].map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
        <h3 style="margin-top:18px">Năng lực cần chuẩn bị</h3>${table(['Năng lực', 'Cách xây', 'Khi nào'], p.caps, 'stack')}`;
      if (q) { const Ys = k => Object.fromEntries(q.annual.map(r => [String(r[0]), r[k]])); const yrs = q.annual.map(r => String(r[0]));
        line('#sY', [{ d: Ys(1), c: 'var(--line)', dots: 1 }, { d: Ys(2), c: 'var(--navy2)', w: 3, dots: 1 }, { d: Ys(9), c: 'var(--red)', w: 2.5, dots: 1 }], { months: yrs, all: 1 });
        bars('#sL', q.annual.map(r => [r[0], r[4]])); bars('#sH', q.annual.map(r => [r[0], r[5]])); }
      try { const w = JSON.parse(localStorage.getItem('compass-w')); if (w && w.length === W.length) w.forEach((v, i) => W[i] = v); } catch (e) {}
      const drawO = () => { const tot = W.reduce((a, b) => a + b, 0) || 1; const sc = p.opp.map(o => [o, o[1].reduce((a, v, i) => a + v * W[i], 0) / tot]).sort((a, b) => b[1] - a[1]);
        $('#sO').innerHTML = sc.map(([o, s], i) => `<div class="opp"><div class="rk">${i + 1}</div><div><h3>${esc(o[0])}</h3><div>${p.crit.map((c, j) => `<span class="tag b">${esc(c[0])}: ${o[1][j]}</span>`).join('')}</div><details><summary>Vì sao và bước đầu tiên</summary><p>${esc(o[2])}</p><p><b>Bước đầu:</b> ${esc(o[3])}</p></details></div><div><div class="scv">${s.toFixed(1)}</div><div class="meter"><i style="width:${s / 5 * 100}%"></i></div></div></div>`).join(''); };
      $('#sW').innerHTML = p.crit.map((c, i) => `<label for="w${i}"><span>${esc(c[0])}</span><output id="o${i}">${W[i]}</output><input type="range" id="w${i}" min="0" max="40" value="${W[i]}"></label>`).join('');
      p.crit.forEach((c, i) => $('#w' + i).addEventListener('input', e => { W[i] = +e.target.value; $('#o' + i).textContent = W[i]; try { localStorage.setItem('compass-w', JSON.stringify(W)); } catch (er) {} drawO(); }));
      drawO();
    },
    report() { const p = P(), q = Q(); const W = p.crit.map(c => c[1]); const tot = W.reduce((a, b) => a + b, 0); const sc = p.opp.map(o => [o, o[1].reduce((a, v, i) => a + v * W[i], 0) / tot]).sort((a, b) => b[1] - a[1]);
      return [...(q ? [{ h: 'Khuyến nghị điều hành', html: '<ol>' + q.recs.map(r => `<li><b>${esc(r[0])}</b> ${esc(r[1])}</li>`).join('') + '</ol>' }] : []),
        { h: 'Lĩnh vực mới (xếp hạng mặc định)', html: table(['#', 'Lĩnh vực', { t: 'Điểm', n: 1 }, 'Bước đầu'], sc.map(([o, s], i) => [i + 1, esc(o[0]), s.toFixed(1), esc(o[3])])) },
        { h: 'Bối cảnh thị trường', html: '<ul>' + p.ctx.map(c => `<li><b>${esc(c[0])}:</b> ${esc(c[1])} (<a href="${esc(c[2])}">nguồn</a>)</li>`).join('') + '</ul>' }]; },
    digest() { const p = P(), q = Q(); return { ket_qua_nam: q ? q.annual : null, linh_vuc_moi: p.opp.map(o => o[0]) }; }
  });
})(window);

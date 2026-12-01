/* PHATECO Compass – tiện ích giao diện dùng chung: định dạng, biểu đồ, thanh ngang, bảng. */
(function (G) {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f1 = v => v == null || isNaN(v) ? '–' : (+v).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  const f0 = v => v == null || isNaN(v) ? '–' : Math.round(+v).toLocaleString('vi-VN');
  const dmy = iso => iso ? iso.slice(0, 10).split('-').reverse().join('/') : '–';
  const hrs = h => h == null ? '–' : h < 48 ? f0(h) + ' giờ' : f1(h / 24) + ' ngày';
  const monthsBetween = (a, b) => { const out = []; if (!a || !b) return out; let [y, m] = a.split('-').map(Number); const [ey, em] = b.split('-').map(Number); while (y < ey || (y === ey && m <= em)) { out.push(y + '-' + String(m).padStart(2, '0')); if (++m > 12) { m = 1; y++; } } return out; };
  /* Biểu đồ đường vẽ đúng kích thước thật của khung, vẽ lại khi đổi cỡ. */
  function line(box, series, opt = {}) {
    if (typeof box === 'string') box = $(box); if (!box) return; const s = box.querySelector('svg');
    const draw = () => {
      const W = s.clientWidth, H = s.clientHeight; if (!W) return;
      const ms = opt.months || []; const L = 44, R = 14, T = 14, B = 28;
      const vals = series.flatMap(se => ms.map(m => se.d?.[m]).filter(v => v != null));
      const mx = opt.max ?? Math.max(opt.min || 5, ...vals) * 1.08;
      const band = series.some(se => se.bar); const x = i => band ? L + (W - L - R) * (i + .5) / Math.max(1, ms.length) : L + (W - L - R) * (ms.length < 2 ? .5 : i / (ms.length - 1)), y = v => T + (H - T - B) * (1 - v / mx);
      let g = ''; const step = mx > 400 ? 100 : mx > 200 ? 50 : mx > 100 ? 25 : mx > 40 ? 10 : mx > 12 ? 5 : mx > 5 ? 2 : 1;
      for (let v = 0; v <= mx; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width=".6"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
      const every = Math.ceil(ms.length / Math.max(2, Math.floor(W / 70)));
      ms.forEach((m, i) => { const lab = opt.all ? (i % every === 0) : (m.endsWith('-01') || i === 0); if (!lab) return; if (!opt.all && W < 520 && +m.slice(0, 4) % 2 && i) return; g += `${band ? '' : `<line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H - B}" stroke="var(--line)" stroke-width=".6"/>`}<text x="${band ? x(i) : x(i) + 3}" y="${H - 8}"${band ? ' text-anchor="middle"' : ''}>${opt.all ? (m.length > 4 ? m.slice(5) + '/' + m.slice(2, 4) : m) : m.slice(0, 4)}</text>`; });
      if (opt.ref) g += `<line x1="${L}" x2="${W - R}" y1="${y(opt.ref)}" y2="${y(opt.ref)}" stroke="var(--ink)" stroke-dasharray="4 4"/>`;
      series.forEach(se => {
        if (se.bar) { const bw = Math.max(2, (W - L - R) / Math.max(1, ms.length) * .7); ms.forEach((m, i) => { const v = se.d?.[m]; if (v) g += `<rect x="${x(i) - bw / 2}" y="${y(v)}" width="${bw}" height="${y(0) - y(v)}" fill="${se.c}"/>`; }); return; }
        let p = '', on = false; ms.forEach((m, i) => { const v = se.d?.[m]; if (v == null) { on = false; return; } p += (on ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(v).toFixed(1); on = true; });
        g += `<path d="${p}" fill="none" stroke="${se.c}" stroke-width="${se.w || 2}" stroke-linejoin="round"/>`;
        if (se.dots) ms.forEach((m, i) => { const v = se.d?.[m]; if (v != null) g += `<circle cx="${x(i)}" cy="${y(v)}" r="2.6" fill="${se.c}"/>`; });
      });
      s.innerHTML = g;
    };
    box._d = draw; if (box._ro) box._ro.disconnect(); box._ro = new ResizeObserver(draw); box._ro.observe(s); draw();
  }
  const bars = (el, arr, mx, cls = '') => { if (typeof el === 'string') el = $(el); mx = mx || Math.max(1, ...arr.map(a => a[1] || 0)); el.innerHTML = arr.map(([l, v, c]) => `<div class="r"><span>${esc(l)}</span><span class="t"><i class="${c || cls}" style="width:${Math.max(1, Math.min(100, (v || 0) / mx * 100))}%"></i></span><span class="v">${f1(v)}</span></div>`).join(''); };
  const kpis = arr => `<div class="kpis">${arr.map(k => `<div class="kpi${k[2] ? ' al' : ''}"><b>${esc(k[0])}</b><span>${esc(k[1])}</span></div>`).join('')}</div>`;
  const table = (head, rows, cls = '') => `<table class="${cls}"><thead><tr>${head.map(h => `<th${h.n ? ' class="n"' : ''}>${esc(h.t ?? h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${head[i]?.n ? ' class="n"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const healthColor = h => h >= 70 ? '#1f7a4d' : h >= 45 ? '#a86400' : '#DA251D';
  new MutationObserver(() => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } }).observe(document, { childList: true, subtree: true });
  G.UI = { $, $$, esc, f1, f0, dmy, hrs, monthsBetween, line, bars, kpis, table, healthColor };
})(window);

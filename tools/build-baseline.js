#!/usr/bin/env node
/* Tạo data/baseline.js từ một thư mục biên bản (.doc/.docx/.txt) trên máy.
   Dùng: node tools/build-baseline.js "D:\Cong-viec\07_Hop Phateco\01_Bien-ban-goc" */
const fs = require('fs'), path = require('path');
require('../js/engine.js'); const E = globalThis.CompassEngine;
const root = process.argv[2]; if (!root) { console.error('Cần đường dẫn thư mục biên bản'); process.exit(1); }
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
(async () => {
  const meetings = [], docs = [];
  for (const f of walk(root)) {
    const ext = path.extname(f).toLowerCase().slice(1); const rel = path.relative(root, f).split(path.sep).join('/');
    if (!['doc', 'docx', 'txt'].includes(ext)) { docs.push({ p: '—', c: 'Khac', l: path.basename(f), f: rel }); continue; }
    try { const a = E.analyze(await E.extractText(f, new Uint8Array(fs.readFileSync(f))), f); a.file = rel; a.label = path.basename(f); a.period = a.date || '';
      if (a.cat !== 'TongKet') meetings.push(a); docs.push({ p: a.date || '—', c: a.cat, l: path.basename(f), f: rel, n: a.items.length }); }
    catch (e) { docs.push({ p: '—', c: 'Khac', l: path.basename(f), f: rel, note: e.message }); }
  }
  const out = path.join(__dirname, '..', 'data', 'baseline.js');
  fs.writeFileSync(out, '/* Dữ liệu nội bộ – không commit */\nwindow.COMPASS_BASELINE=' + JSON.stringify({ generated: new Date().toISOString().slice(0, 10), meetings, docs }).replace(/<\//g, '<\\/') + ';\n');
  console.log(`${meetings.length} biên bản, ${docs.length} tệp → ${out}`);
})();

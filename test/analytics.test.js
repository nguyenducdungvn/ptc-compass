global.window=globalThis;require('../mock/mock-data.js');require('../js/analytics.js');require('../js/engine.js');
const A=CompassAnalytics,E=CompassEngine,D=COMPASS_MOCK;
const ctx=A.ctxOf('giamdoc@congty-mau.vn');
const c=A.customers(D.messages,ctx);console.log('KH',c.n,c.list.map(x=>[x.id,x.msgs,x.health,x.open.length,x.risk.length,x.respMed&&x.respMed.toFixed(0)]));
const sp=A.suggestProjects(D.messages);console.log('SUG',sp.map(s=>s.name+':'+s.threads));
const p=A.projects(D.messages,ctx,sp.slice(0,5));console.log('DA',p.list.map(x=>[x.name,x.threads,x.stageName,x.status,Object.keys(x.docs)]));
const t=A.tenders(D.messages,ctx);console.log('THAU',t.n,t.reqs,t.answered,t.decided,t.won,t.upcoming.length,t.respMed);
(async()=>{const ms=D.messages.filter(m=>/giao ban/i.test(m.subject));for(const m of ms){const a=m.attachments[0];const buf=Buffer.from(D.attachments[a.id],'base64url');const txt=await E.extractText(a.filename,new Uint8Array(buf));const r=E.analyze(txt,a.filename);console.log(a.filename,r.date,r.cat,JSON.stringify(r.kpi).slice(0,160),r.items.length)}})();

import { chromium } from 'playwright';
const b = await chromium.launch();
const out = [];
async function mk(){ const p=await b.newPage({viewport:{width:1440,height:900}}); p._s=[];
  p.on('console',m=>p._s.push(`[${m.type()}] ${m.text()}`)); p.on('pageerror',e=>p._s.push(`[pageerror] ${e.message}`)); return p; }
const ab=p=>p._s.filter(s=>/abort/i.test(s));
const st=p=>p.evaluate(()=>({error:!!document.querySelector('[role="alert"]'),
  msg:document.querySelector('[role="alert"]')?.textContent?.trim().slice(0,58)??null}));

for (const path of ['/shop','/shop/collections','/shop/p/1']) {
  const p=await mk(); await p.goto('http://localhost:3000'+path,{waitUntil:'networkidle'});
  await p.waitForTimeout(700);
  out.push(`PAGE ${path} -> ${JSON.stringify(await st(p))} aborts=${ab(p).length}`); await p.close();
}
{ const p=await mk();
  await p.route('**/api/shop/**',async r=>{await new Promise(x=>setTimeout(x,3000));await r.continue();});
  await p.goto('http://localhost:3000/shop',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(400);
  for (const l of ['Collections','Men','Kids']) { await p.click(`nav[aria-label="Primary"] >> text=${l}`).catch(()=>{}); await p.waitForTimeout(150); }
  await p.waitForTimeout(5000);
  out.push(`CANCEL rapid-nav -> aborts=${ab(p).length} ${JSON.stringify(await st(p))}`); await p.close(); }
{ const p=await mk(); await p.route('**/api/shop/**',r=>r.fulfill({status:500,contentType:'application/json',body:'{}'}));
  await p.goto('http://localhost:3000/shop',{waitUntil:'networkidle'}); await p.waitForTimeout(600);
  out.push(`GENUINE 500 -> ${JSON.stringify(await st(p))} aborts=${ab(p).length}`); await p.close(); }
{ const p=await mk(); await p.route('**/api/shop/**',r=>r.abort('connectionrefused'));
  await p.goto('http://localhost:3000/shop',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1500);
  out.push(`GENUINE netfail -> ${JSON.stringify(await st(p))} aborts=${ab(p).length}`); await p.close(); }
console.log(out.join('\n'));
await b.close();

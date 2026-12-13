import { chromium } from 'playwright';
const b = await chromium.launch();
const log = [];

async function mk() {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p._seen = [];
  p.on('console', m => p._seen.push(`[${m.type()}] ${m.text()}`));
  p.on('pageerror', e => p._seen.push(`[pageerror] ${e.message}`));
  return p;
}
const aborts = p => p._seen.filter(s => /abort/i.test(s));
const state = p => p.evaluate(() => ({
  error: !!document.querySelector('[role="alert"]'),
  errText: document.querySelector('[role="alert"]')?.textContent?.trim().slice(0,70) ?? null,
  empty: !!document.querySelector('.clout-display'),
  hasProductLinks: document.querySelectorAll('a[href^="/shop/p/"]').length,
}));

// --- A: normal loads ---
for (const path of ['/shop', '/shop/collections', '/shop/p/1']) {
  const p = await mk();
  await p.goto('http://localhost:3000' + path, { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  log.push(`A ${path} -> state=${JSON.stringify(await state(p))} aborts=${aborts(p).length}`);
  await p.close();
}

// --- B: rapid SPA navigation with a slow API (unmount + dep-change cancels) ---
{
  const p = await mk();
  await p.route('**/api/shop/**', async r => { await new Promise(x=>setTimeout(x,3000)); await r.continue(); });
  await p.goto('http://localhost:3000/shop', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(400);
  for (const label of ['Collections', 'Men', 'Kids']) {
    await p.click(`nav[aria-label="Primary"] >> text=${label}`).catch(()=>{});
    await p.waitForTimeout(150);   // navigate well before the request can finish
  }
  await p.waitForTimeout(5000);
  log.push(`B rapid-nav -> aborts=${aborts(p).length} state=${JSON.stringify(await state(p))}`);
  log.push(`B abort lines: ${aborts(p).slice(0,3).join(' | ') || 'none'}`);
  await p.close();
}

// --- C: genuine 500 must STILL surface ---
{
  const p = await mk();
  await p.route('**/api/shop/**', r => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"boom"}' }));
  await p.goto('http://localhost:3000/shop', { waitUntil: 'networkidle' });
  await p.waitForTimeout(600);
  log.push(`C 500 -> state=${JSON.stringify(await state(p))} aborts=${aborts(p).length}`);
  await p.close();
}

// --- D: genuine network failure (connection refused) must STILL surface ---
{
  const p = await mk();
  await p.route('**/api/shop/**', r => r.abort('connectionrefused'));
  await p.goto('http://localhost:3000/shop', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(1500);
  log.push(`D netfail -> state=${JSON.stringify(await state(p))} aborts=${aborts(p).length}`);
  await p.close();
}

// --- E: product 404 must show Not-found, not an error ---
{
  const p = await mk();
  await p.goto('http://localhost:3000/shop/p/does-not-exist', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  log.push(`E product404 -> state=${JSON.stringify(await state(p))} aborts=${aborts(p).length}`);
  await p.close();
}

console.log(log.join('\n'));
await b.close();

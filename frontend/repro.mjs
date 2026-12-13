import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const seen = [];
p.on('console', m => seen.push(`[${m.type()}] ${m.text().slice(0,220)}`));
p.on('pageerror', e => seen.push(`[pageerror] ${e.message.slice(0,220)}`));

// Hold the catalogue request open so it is genuinely in flight during unmount.
await p.route('**/api/shop/**', async route => {
  await new Promise(r => setTimeout(r, 4000));
  await route.continue();
});

await p.goto('http://localhost:3000/shop', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(500);
await p.screenshot({ path: '/tmp/r1-loading.png' });

// SPA navigation via the header link -> unmount -> controller.abort()
await p.click('nav[aria-label="Primary"] >> text=Collections');
await p.waitForTimeout(1200);
await p.screenshot({ path: '/tmp/r2-after-abort.png' });
await p.waitForTimeout(4000);

const hits = seen.filter(s => /abort/i.test(s));
console.log('=== ABORT-RELATED CONSOLE ===');
console.log(hits.length ? hits.join('\n') : 'NONE');
console.log('=== AFTER-NAV STATE (collections) ===');
console.log(JSON.stringify(await p.evaluate(() => ({
  errorBanner: !!document.querySelector('[role="alert"]'),
  text: document.querySelector('[role="alert"]')?.textContent?.slice(0,140) ?? null,
})), null, 2));
await b.close();

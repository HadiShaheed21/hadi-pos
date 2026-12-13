import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3000/shop', { waitUntil: 'networkidle' });
const res = await p.evaluate(() => {
  const imgs = [...document.querySelectorAll('img.clout-logo')];
  return imgs.map(i => ({ src: i.getAttribute('src'), natural: `${i.naturalWidth}x${i.naturalHeight}`, box: `${Math.round(i.getBoundingClientRect().width)}x${Math.round(i.getBoundingClientRect().height)}`, complete: i.complete }));
});
console.log('IMG COUNT:', res.length);
console.log(JSON.stringify(res, null, 2));
const spans = await p.evaluate(() => [...document.querySelectorAll('span.clout-wordmark')].map(s => s.textContent));
console.log('TEXT FALLBACKS:', JSON.stringify(spans));
await p.screenshot({ path: '/tmp/shop-logo.png', clip: { x: 0, y: 0, width: 700, height: 120 } });
await b.close();

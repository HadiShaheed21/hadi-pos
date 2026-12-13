import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
await p.goto('http://localhost:3000/shop', { waitUntil: 'networkidle' });
await p.locator('footer').scrollIntoViewIfNeeded();
await p.waitForTimeout(600);
await p.locator('footer').screenshot({ path: '/tmp/footer.png' });
console.log('footer shot ok');
await b.close();

import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext();
const p = await ctx.newPage();
const msgs = [];
p.on('console', m => msgs.push({ type: m.type(), text: m.text() }));
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:3000/shop', { waitUntil: 'networkidle' });
await p.waitForTimeout(2500);

console.log('=== SCRIPT-TAG WARNING? ===');
const scriptWarn = msgs.filter(m => /Encountered a script tag/i.test(m.text));
console.log(scriptWarn.length ? scriptWarn.map(m=>m.text).join('\n') : 'NONE ✅');

console.log('=== EXTENSION ATTRS (informational, not fixing) ===');
console.log(msgs.filter(m => /data-new-gr|data-gr-ext/i.test(m.text)).map(m=>m.text).join('\n') || 'none seen');

console.log('=== OTHER console errors/warnings ===');
const others = msgs.filter(m => (m.type==='error'||m.type==='warning') && !/Encountered a script tag/i.test(m.text));
console.log(others.length ? others.map(m=>`[${m.type}] ${m.text}`).join('\n') : 'NONE ✅');

console.log('=== page errors ===');
console.log(errs.length ? errs.join('\n') : 'NONE ✅');

console.log('=== FOOTER STRUCTURE (address) ===');
const f = await p.evaluate(() => {
  const a = document.querySelector('footer address');
  if (!a) return 'NO ADDRESS';
  return { tag: a.tagName, parentTag: a.parentElement.tagName, text: a.textContent.trim().slice(0,60), containsPin: !!a.querySelector('svg') };
});
console.log(JSON.stringify(f, null, 2));

console.log('=== SERVICE WORKER registered? ===');
const sw = await p.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return 'unsupported';
  const regs = await navigator.serviceWorker.getRegistrations();
  return regs.map(r => r.scope);
});
console.log(JSON.stringify(sw));

console.log('=== LOGO ===');
const logo = await p.evaluate(() => [...document.querySelectorAll('img.clout-logo')].map(i=>({src:i.getAttribute('src'),nat:`${i.naturalWidth}x${i.naturalHeight}`,box:`${Math.round(i.getBoundingClientRect().width)}x${Math.round(i.getBoundingClientRect().height)}`})));
console.log(JSON.stringify(logo));
await b.close();

import { chromium } from 'playwright';

const IMG = '/icon-512.png';
const mkVariant = (id, name, colour, hex, price, avail) => ({
  id, display_name: `${colour} / ${name}`, price_minor_units: price,
  availability: avail || 'in_stock',
  options: [{ name: 'Colour', value: colour, color_hex: hex }, { name: 'Size', value: name, color_hex: null }],
});
const mkProduct = (i, o = {}) => {
  const colours = [['Black', '#141414'], ['Navy', '#1B3156'], ['Off White', '#EFEAE0'], ['Rust', '#A4552D']];
  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const variants = []; let n = 0;
  colours.forEach(([c, hex], ci) => sizes.forEach((s, si) => {
    const out = o.soldOut && ci === 0 && si === 0;
    variants.push(mkVariant(`v-${i}-${n++}`, s, c, hex, 249900 + ci * 1000 + si * 100,
      out ? 'out_of_stock' : (si === 5 ? 'low_stock' : 'in_stock')));
  }));
  return {
    id: String(i), name: o.name || `Heavyweight Box Tee ${i}`,
    description: o.long ? 'A structured everyday tee cut with a squared hem and a dropped shoulder, washed twice for a very soft hand that holds its shape.' : 'A structured everyday tee.',
    category: 'T-Shirts', currency: 'INR',
    price_minor_units: 249900, compare_at_minor_units: o.sale ? 349900 : null,
    availability: o.soldOutAll ? 'out_of_stock' : 'in_stock', is_variant_product: true,
    images: [{ id: `i-${i}-0`, alt_text: null, is_primary: true, sort_order: 0, url: IMG },
             { id: `i-${i}-1`, alt_text: null, is_primary: false, sort_order: 1, url: IMG },
             { id: `i-${i}-2`, alt_text: null, is_primary: false, sort_order: 2, url: IMG }],
    collection: o.noCollection ? null : { slug: 'essentials', name: 'Essentials' }, variants,
  };
};
const PRODUCTS = [mkProduct(1), mkProduct(2, { sale: true }), mkProduct(3, { soldOut: true }),
  mkProduct(4, { long: true }),
  mkProduct(5, { name: 'Supercalifragilisticexpialidocious Oversized Heavyweight Crewneck Sweatshirt' }),
  mkProduct(6, { soldOutAll: true, noCollection: true })];
const COLLECTIONS = [
  { slug: 'essentials', name: 'Essentials', description: 'Everyday staples in heavyweight cotton.' },
  { slug: 'selvedge', name: 'Japanese Selvedge Denim', description: 'Woven on shuttle looms.' },
];
const CART = {
  currency: 'INR', item_count: 2, subtotal_minor_units: 499800, has_unavailable_items: false,
  expires_at: new Date(Date.now() + 3600e3).toISOString(),
  items: [
    { id: 'it-1', product_id: '1', variant_id: 'v-1-1', name: 'Heavyweight Box Tee 1', display_name: 'Black / M',
      image_url: IMG, unit_price_minor_units: 249900, quantity: 2, line_total_minor_units: 499800, is_available: true, max_quantity: 20 },
    { id: 'it-2', product_id: '2', variant_id: 'v-2-5', name: 'Heavyweight Box Tee 2', display_name: 'Navy / L',
      image_url: IMG, unit_price_minor_units: 249900, quantity: 1, line_total_minor_units: 249900, is_available: true, max_quantity: 20 },
  ],
};
export async function mock(p) {
  await p.route('**/api/shop/**', async r => {
    const s = new URL(r.request().url()).pathname;
    const json = (b, st = 200) => r.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(b) });
    if (s === '/api/shop/products') return json({ products: PRODUCTS, pagination: { limit: 24, offset: 0, total: PRODUCTS.length, has_more: false } });
    if (s === '/api/shop/collections') return json({ collections: COLLECTIONS });
const AUDIT = () => {
  const vw = document.documentElement.clientWidth;
  const desc = e => {
    const cls = (typeof e.className === 'string' && e.className) ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return `${e.tagName.toLowerCase()}${cls}`;
  };
  const vis = e => { const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0.05; };
  const o = { vw, doc: document.documentElement.scrollWidth, body: document.body.scrollWidth,
              off: [], small: [], clip: [], img: [] };

  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue;

    if (r.right > vw + 1 || r.left < -1) o.off.push({ el: desc(el), l: Math.round(r.left), r: Math.round(r.right), t: (el.textContent || '').trim().slice(0, 30) });

    if (['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) {
      // inline text links are legitimately small; only real controls matter
      if (!el.closest('p, address, figcaption, h1, h2, h3') && (r.height < 44 || r.width < 44)) {
        o.small.push({ el: desc(el), w: Math.round(r.width), h: Math.round(r.height), t: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24) });
      }
    }
    const s = getComputedStyle(el);
    const txt = (el.textContent || '').trim();
    if (!el.children.length && txt) {
      if (el.scrollWidth > el.clientWidth + 2 && /hidden|clip/.test(s.overflowX)) o.clip.push({ el: desc(el), t: txt.slice(0, 30), sw: el.scrollWidth, cw: el.clientWidth });
      if (el.scrollHeight > el.clientHeight + 2 && /hidden|clip/.test(s.overflowY)) o.clip.push({ el: desc(el), t: txt.slice(0, 30), sh: el.scrollHeight, ch: el.clientHeight, y: 1 });
    }
    if (el.tagName === 'IMG' && el.parentElement) {
      const pr = el.parentElement.getBoundingClientRect();
      if (pr.width && r.width > pr.width + 1) o.img.push({ el: desc(el), w: Math.round(r.width), pw: Math.round(pr.width) });
    }
  }
  const uq = a => [...new Map(a.map(x => [JSON.stringify(x), x])).values()];
  o.off = uq(o.off).slice(0, 10); o.small = uq(o.small).slice(0, 10);
  o.clip = uq(o.clip).slice(0, 10); o.img = uq(o.img).slice(0, 6);
  return o;
};

const WIDTHS = [[375, 812, '375x812'], [390, 844, '390x844'], [430, 932, '430x932'], [1440, 900, 'DESKTOP']];
const PAGES = [['/shop'], ['/shop/collections'], ['/shop/p/1'], ['/shop/p/5'], ['/shop/cart'], ['/shop/checkout']];

const b = await chromium.launch();
const rep = [];
for (const [w, h, label] of WIDTHS) {
  const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 700 });
  await mock(p);
  for (const path of PAGES) {
    await p.goto('http://localhost:3000' + path, { waitUntil: 'networkidle' });
    await p.waitForTimeout(900);
    const a = await p.evaluate(AUDIT);
    const ov = Math.max(a.doc, a.body) - a.vw;
    rep.push(`\n### ${label} ${path}`);
    rep.push(`  overflow: ${ov > 1 ? `YES +${ov}px` : 'none'}`);
    if (a.off.length) rep.push(`  OFFSCREEN ${JSON.stringify(a.off)}`);
    if (a.small.length) rep.push(`  SMALLTAP ${JSON.stringify(a.small)}`);
    if (a.clip.length) rep.push(`  CLIPPED ${JSON.stringify(a.clip)}`);
    if (a.img.length) rep.push(`  IMGOVER ${JSON.stringify(a.img)}`);
    if (!a.off.length && !a.small.length && !a.clip.length && !a.img.length) rep.push('  clean');
  }
  await p.close();
}
console.log(rep.join('\n'));
await b.close();
    if (s === '/api/shop/cart') return json(CART);
    if (s.startsWith('/api/shop/products/')) {
      const id = decodeURIComponent(s.split('/').pop());
      const f = PRODUCTS.find(x => x.id === id);
      return f ? json({ product: f }) : json({ error: 'Not found' }, 404);
    }
    return json({});
  });
}
export { IMG, PRODUCTS, COLLECTIONS, CART };
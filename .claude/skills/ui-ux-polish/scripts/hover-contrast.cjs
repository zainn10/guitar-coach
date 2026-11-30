// Hover every visible button / link-button on each page, in light and dark mode, and report any whose
// text becomes hard to read (contrast below 3:1 against its real, composited background).
// Usage: node hover-contrast.cjs <base-url> [route ...]
//   base-url: e.g. http://localhost:5173/  or  file:///path/to/dist/index.html
//   routes:   appended as hash routes ("#today") if the base is a file:// URL, or as paths otherwise.
// Needs Playwright (require('playwright')) with Chromium installed.
const { chromium } = require('playwright');
const [base, ...routes] = process.argv.slice(2);
if (!base) { console.error('usage: node hover-contrast.cjs <base-url> [route ...]'); process.exit(1); }
const urlFor = r => (!r ? base : base.startsWith('file:') || base.includes('#') ? `${base.split('#')[0]}#${r}` : new URL(r, base).href);

(async () => {
  const b = await chromium.launch();
  let problems = 0;
  for (const dark of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: dark ? 'dark' : 'light' });
    const p = await ctx.newPage();
    for (const r of routes.length ? routes : ['']) {
      await p.goto(urlFor(r)); await p.waitForTimeout(400);
      const sel = 'button:visible, a.btn:visible, [role="button"]:visible';
      const n = await p.locator(sel).count();
      for (let i = 0; i < Math.min(n, 80); i++) {
        const el = p.locator(sel).nth(i);
        try { await el.hover({ timeout: 500 }); await p.waitForTimeout(220); } catch { continue; }
        const res = await el.evaluate(e => {
          const ctx2d = document.createElement('canvas').getContext('2d');
          const rgb = s => { ctx2d.clearRect(0, 0, 1, 1); ctx2d.fillStyle = s; ctx2d.fillRect(0, 0, 1, 1); return [...ctx2d.getImageData(0, 0, 1, 1).data]; };
          const cs = getComputedStyle(e);
          const fg = rgb(cs.color);
          let bg = rgb(cs.backgroundColor), node = e.parentElement;
          while (bg[3] < 250 && node) { // composite translucent backgrounds over ancestors
            const pb = rgb(getComputedStyle(node).backgroundColor);
            if (pb[3] > 0) { const a = bg[3] / 255; bg = [0, 1, 2].map(k => bg[k] * a + pb[k] * (1 - a)).concat(Math.max(bg[3], pb[3])); }
            node = node.parentElement;
          }
          if (bg[3] < 250) bg = [255, 255, 255, 255];
          const L = c => { const v = c.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
          const a = L(fg), bl = L(bg);
          return { ratio: +((Math.max(a, bl) + .05) / (Math.min(a, bl) + .05)).toFixed(2), text: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40), cls: String(e.className).slice(0, 60) };
        });
        if (res.text && res.ratio < 3) { problems++; console.log(`${dark ? 'DARK ' : 'LIGHT'} ${r || '/'}  ${res.ratio}:1  "${res.text}"  .${res.cls}`); }
      }
    }
    await ctx.close();
  }
  await b.close();
  console.log(problems ? `${problems} hard-to-read hover state(s)` : 'All hover states readable (>= 3:1).');
  process.exit(problems ? 1 : 0);
})();

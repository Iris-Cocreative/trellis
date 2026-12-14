// Trellis · the cost of a change on the root
// A page built for the purpose: a grid of cards, each a heading, a line and two
// buttons. It times what the whole page pays when something changes at the root:
// the theme, the unit, and a variable nothing reads. Each is the time to restyle
// and lay the page out again (forced, so it is the work and not the wait for a
// frame), and the time until the next frame is drawn and settled, which is what
// a reader feels after a click. One card's text changing is timed beside them,
// and the same page with no stylesheet, as the floor.
// In Chromium it runs twice: as the machine is, and with the processor slowed
// four times, as a mid-range phone.
// Usage: node root.js <url> [chromium|webkit] [cards]
// BUDGET holds what it measures today and may only go down: it is there so the
// cost cannot grow unseen. GOAL is where it should be; the test says how far off
// it is and does not fail on it yet. tests/README.md records the numbers.
// PERF_SCALE widens the budgets on a slow machine, as for perf.js.
const pw = require(process.env.PLAYWRIGHT || 'playwright');
const SCALE = Number(process.env.PERF_SCALE || 1);
// Forced restyle and layout, in ms, median of RUNS, at 200 cards on the development PC.
const BUDGET = {
  chromium: { theme: 400, unit: 80, inert: 60, card: 8 },
  webkit: { theme: 180, unit: 270, inert: 2800, card: 8 },
};
const GOAL = { root: 25, frame: 200 };
const RUNS = Math.max(3, Number(process.env.PERF_RUNS || 7));

(async () => {
  const [url, engine = 'chromium', cards = '200'] = process.argv.slice(2);
  if (!url) { console.error('usage: node root.js <url> [chromium|webkit] [cards]'); process.exit(2); }
  const browser = engine === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const errors = [];
  const base = new URL('.', url).href;

  const measure = async ({ styled, throttle }) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('pageerror', e => errors.push(String(e)));
    // ROOT_CSS=<file> stands in for core.css: bisect.js times variants of it this way.
    if (styled && process.env.ROOT_CSS) await page.route('**/core.css', r => r.fulfill({ contentType: 'text/css', body: require('fs').readFileSync(process.env.ROOT_CSS, 'utf8') }));
    await page.goto(new URL('tests/README.md', url).href);
    await page.setContent(`<!doctype html><html data-theme="light"><head>${styled ? `<link rel="stylesheet" href="${base}core.css">` : ''}</head>
      <body><main class="frame"><div class="grid" id="cards"></div></main></body></html>`, { waitUntil: 'load' });
    if (styled) await page.addScriptTag({ url: base + 'settle.js' });
    // ROOT_STORE=1 puts a plain value where each color the root works out from the seeds
    // stands: light-dark(day, night), the two read from the browser. It is what a tool run
    // once for a project would write, tried here to see what it would save (bisect.js).
    if (styled && process.env.ROOT_STORE) await page.evaluate(() => {
      const find = list => { for (const r of list) { if (r.selectorText && r.selectorText.replace(/\s+/g, ' ') === ':root, [data-product]') return r; if (r.cssRules) { const f = find(r.cssRules); if (f) return f; } } };
      let rule; for (const s of document.styleSheets) { try { rule = rule || find(s.cssRules); } catch (e) {} }
      const probe = document.createElement('i'); document.documentElement.appendChild(probe);
      const read = (name, scheme, mark) => { probe.style.cssText = `color-scheme: ${scheme}; color: ${mark}; color: var(${name})`; return getComputedStyle(probe).color; };
      const out = [];
      for (const name of rule.style) {
        if (!name.startsWith('--')) continue;
        // A value that is not a color leaves the mark's color standing, whichever mark it is.
        if (read(name, 'light', 'rgb(1, 2, 3)') === 'rgb(1, 2, 3)' && read(name, 'light', 'rgb(3, 2, 1)') === 'rgb(3, 2, 1)') continue;
        out.push(`${name}: light-dark(${read(name, 'light', 'red')}, ${read(name, 'dark', 'red')});`);
      }
      probe.remove();
      const style = document.createElement('style');
      style.textContent = `@layer trellis.theme { :root, [data-product] { ${out.join(' ')} } }`;
      document.head.appendChild(style);
      window.__stored = out.length;
    });
    if (throttle) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
    }
    const r = await page.evaluate(async ({ cards, runs, styled }) => {
      const root = document.documentElement, grid = document.getElementById('cards');
      const card = n => `<article class="card stack"><p class="t-h5">Work day at the trial bed, number ${n}</p><p class="t-sm">Every other Monday, from nine, with some words that wrap where the card is narrow.</p><div class="cluster"><button class="button cc-primary" type="button"><span class="button-label">Join</span></button><button class="button" type="button"><span class="button-label">Later</span></button></div></article>`;
      let html = ''; for (let i = 0; i < cards; i++) html += card(i);
      grid.innerHTML = html;
      const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const settled = async () => { await frame(); if (window.Trellis && Trellis.settled) await Trellis.settled(); };
      await settled();
      const last = grid.lastElementChild, mid = grid.children[Math.floor(cards / 2)].querySelector('.t-sm');
      // Reading a box forces the restyle and the layout the change made necessary.
      const force = () => last.getBoundingClientRect().bottom + document.body.offsetHeight;
      const median = v => v.sort((a, b) => a - b)[Math.floor(v.length / 2)];
      const time = async change => {
        const work = [], felt = [];
        for (let i = 0; i < runs + 2; i++) {
          await settled();
          const t = performance.now();
          change(i);
          force();
          const w = performance.now() - t;
          await settled();
          const f = performance.now() - t;
          if (i > 1) { work.push(w); felt.push(f); }   // the first two warm the caches
        }
        return { work: median(work), felt: median(felt) };
      };
      const out = {};
      if (styled) {
        out.theme = await time(i => root.setAttribute('data-theme', i % 2 ? 'light' : 'dark'));
        out.unit = await time(i => root.style.setProperty('--u-scale', i % 2 ? '1' : '1.25'));
        out.inert = await time(i => root.style.setProperty('--root-test', String(i)));
      } else {
        out.unit = await time(i => { root.style.fontSize = i % 2 ? '16px' : '20px'; });
        out.inert = await time(i => root.style.setProperty('--root-test', String(i)));
      }
      out.card = await time(i => { mid.textContent = 'Every other Monday. ' + 'More words now. '.repeat(1 + i % 4); });
      out.elements = document.querySelectorAll('*').length;
      return out;
    }, { cards: +cards, runs: RUNS, styled });
    await page.close();
    return r;
  };

  // ROOT_JSON=1 times the styled page alone and prints the numbers, for bisect.js.
  if (process.env.ROOT_JSON) {
    const r = await measure({ styled: true });
    await Promise.race([browser.close(), new Promise(r => setTimeout(r, 5000))]);
    console.log(JSON.stringify({ theme: r.theme.work, unit: r.unit.work, inert: r.inert.work, card: r.card.work, errors }));
    process.exit(0);
  }
  let plain, full, phone;
  try {
    plain = await measure({ styled: false });
    full = await measure({ styled: true });
    if (engine !== 'webkit') phone = await measure({ styled: true, throttle: 4 });
  } catch (e) {
    console.log(`${engine}: ${e.message}`);
    await Promise.race([browser.close(), new Promise(r => setTimeout(r, 5000))]);
    process.exit(1);
  }
  await Promise.race([browser.close(), new Promise(r => setTimeout(r, 5000))]); // WebKit on Windows can hang on close

  const n = v => (v < 10 ? v.toFixed(1) : String(Math.round(v)));
  const line = (name, r) => `  ${name}: theme ${n(r.theme.work)}ms (felt ${n(r.theme.felt)}) · unit ${n(r.unit.work)}ms (felt ${n(r.unit.felt)}) · a variable nothing reads ${n(r.inert.work)}ms · one card ${n(r.card.work)}ms (felt ${n(r.card.felt)})`;
  console.log(`${engine} root change, ${cards} cards (${full.elements} elements), median of ${RUNS}: restyle and layout, and in brackets until the next frame has settled`);
  console.log(line('core.css', full));
  console.log(`  no stylesheet: font size ${n(plain.unit.work)}ms · a variable nothing reads ${n(plain.inert.work)}ms · one card ${n(plain.card.work)}ms; the unit costs ${Math.round(full.unit.work / Math.max(plain.unit.work, .05))} times the floor`);
  if (phone) console.log(line('slowed four times', phone));

  const over = [], b = BUDGET[engine] || BUDGET.chromium;
  for (const k of ['theme', 'unit', 'inert', 'card']) if (full[k].work > b[k] * SCALE) over.push(`${k} over ${b[k] * SCALE}ms: ${n(full[k].work)}ms`);
  const worst = Math.max(full.theme.work, full.unit.work, full.inert.work);
  const feltOn = phone || full, worstFelt = Math.max(feltOn.theme.felt, feltOn.unit.felt);
  console.log(`  goal: a root change under ${GOAL.root}ms (${worst <= GOAL.root ? 'met' : 'not met, ' + n(worst) + 'ms'}) and felt under ${GOAL.frame}ms${phone ? ' slowed four times' : ''} (${worstFelt <= GOAL.frame ? 'met' : 'not met, ' + n(worstFelt) + 'ms'})`);
  errors.forEach(e => over.push(e));
  over.forEach(o => console.log('  ' + o));
  process.exit(over.length ? 1 : 0);
})();

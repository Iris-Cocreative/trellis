// Trellis · the cell held through a drag (D145)
// While the window's width is changing, settle.js holds the cell and the type
// at their pixels, so a step of a drag restyles nothing; a fifth of a second
// after the last change it lets go, and the page takes its new cell once.
// This drags the specimen, fitted and not, and checks:
//   - while the width changes the root is marked held, and the cell stays
//     where the drag's first step put it;
//   - the frame still follows the window while held;
//   - when it lets go the inline values are gone, an inline value the page set
//     itself is put back, and the page is the page a fresh load at that width
//     makes: the same cell, the same frame, every text block on the same line;
//   - a change of height alone holds nothing.
// Usage: node hold.js <url> [chromium|webkit]
const pw = require(process.env.PLAYWRIGHT || 'playwright');
const ready = require('./ready');

(async () => {
  const [url, engine = 'chromium'] = process.argv.slice(2);
  if (!url) { console.error('usage: node hold.js <url> [chromium|webkit]'); process.exit(2); }
  const browser = engine === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const fails = [], errors = [], notes = [];
  const FROM = 1400, TO = 1250, H = 900;

  const open = async (width, fit) => {
    const page = await browser.newPage({ viewport: { width, height: H } });
    page.on('pageerror', e => errors.push(String(e)));
    await page.addInitScript(f => { try { localStorage.setItem('trellis', JSON.stringify({ fit: f })); } catch (e) {} }, fit);
    await page.goto(url);
    await ready(page);
    await page.evaluate(f => { document.documentElement.setAttribute('data-unit-fit', f); Trellis.fit(); }, fit);
    await page.evaluate(() => Trellis.settled());
    return page;
  };
  // What a page looks like, for comparing two: the cell, the frame, and where
  // every block of text that settle.js rounds starts and ends.
  const shape = page => page.evaluate(() => {
    const m = document.getElementById('top').getBoundingClientRect();
    const blocks = [...document.querySelectorAll('main p, main h1, main h2, main h3, main h4, main li')].slice(0, 400)
      .map(e => { const b = e.getBoundingClientRect(); return Math.round(b.top * 4) / 4 + ':' + Math.round(b.height * 4) / 4; });
    return { cell: Trellis.cell(), frame: [Math.round(m.left), Math.round(m.width)], blocks };
  });

  for (const fit of ['off', 'on']) {
    const page = await open(FROM, fit);
    const before = await page.evaluate(() => Trellis.cell());
    await page.evaluate(() => document.documentElement.style.setProperty('--u-base', getComputedStyle(document.documentElement).getPropertyValue('--u-base').trim() || '12px'));
    const own = await page.evaluate(() => document.documentElement.style.getPropertyValue('--u-base'));
    // The drag: steps of 5px, one straight after another. (Not raw CDP
    // metrics overrides in Chromium: beside Playwright's own emulation each
    // one cost about a second whatever the page did.)
    const samples = [];
    for (let w = FROM - 5; w >= TO; w -= 5) {
      await page.setViewportSize({ width: w, height: H });
      if (w % 50 === 0) samples.push(await page.evaluate(() => {
        const m = document.getElementById('top').getBoundingClientRect();
        return { held: document.documentElement.hasAttribute('data-trellis-hold'), api: Trellis.holding(), cell: Trellis.cell(), right: m.right, w: innerWidth };
      }));
    }
    const label = `${engine} fit ${fit}`;
    if (!samples.some(s => s.held && s.api)) fails.push(`${label}: never held while the width changed`);
    // The hold takes the cell of the drag's first step, so it is the held
    // samples that must agree, not the cell before the drag.
    const heldAt = (samples.find(s => s.held) || {}).cell;
    samples.filter(s => s.held).forEach(s => {
      if (Math.abs(s.cell - heldAt) > 0.01) fails.push(`${label}: held at ${s.w}px, the cell moved from ${heldAt} to ${s.cell}`);
      if (s.right > s.w + 0.5) fails.push(`${label}: held at ${s.w}px, the frame ran past the window (${s.right})`);
    });
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-trellis-hold'), null, { timeout: 10000 });
    await page.evaluate(() => Trellis.settled());
    const left = await page.evaluate(() => ['--u', '--u-type', '--type-space'].filter(p => document.documentElement.style.getPropertyValue(p)));
    if (left.length) fails.push(`${label}: still set on the root after the hold: ${left.join(', ')}`);
    const fw = await page.evaluate(() => document.documentElement.style.getPropertyValue('--fit-width'));
    if (/calc/.test(fw)) fails.push(`${label}: --fit-width kept the drag's words after the hold: ${fw}`);
    const kept = await page.evaluate(() => document.documentElement.style.getPropertyValue('--u-base'));
    if (kept !== own) fails.push(`${label}: the page's own --u-base was ${own}, after the hold ${kept || 'nothing'}`);
    await page.evaluate(() => document.documentElement.style.removeProperty('--u-base'));
    await page.evaluate(() => Trellis.settled());
    const dragged = await shape(page);
    const fresh = await open(TO, fit);
    const loaded = await shape(fresh);
    if (Math.abs(dragged.cell - loaded.cell) > 0.01) fails.push(`${label}: after the drag the cell is ${dragged.cell}, a fresh load at ${TO}px makes ${loaded.cell}`);
    if (dragged.frame.join() !== loaded.frame.join()) fails.push(`${label}: after the drag the frame is ${dragged.frame}, a fresh load makes ${loaded.frame}`);
    const off = dragged.blocks.filter((b, i) => b !== loaded.blocks[i]).length;
    if (off) fails.push(`${label}: ${off} of ${dragged.blocks.length} text blocks sit elsewhere than on a fresh load`);
    notes.push(`${label}: held through ${samples.filter(s => s.held).length} of ${samples.length} samples, cell ${before} → ${dragged.cell}, ${dragged.blocks.length} blocks as on a fresh load`);
    await fresh.close();

    // A change of height alone (a browser's bar showing) holds nothing.
    await page.setViewportSize({ width: TO, height: H - 100 });
    if (await page.evaluate(() => document.documentElement.hasAttribute('data-trellis-hold'))) fails.push(`${label}: a change of height alone held the cell`);
    await page.close();
  }

  await browser.close();
  notes.forEach(n => console.log('  ' + n));
  errors.forEach(e => fails.push('page error: ' + e));
  if (fails.length) { fails.forEach(f => console.log('FAIL ' + f)); process.exit(1); }
  console.log(`ok   ${engine} hold: the cell holds through a drag and lets go to the page a fresh load makes`);
})().catch(e => { console.error(e); process.exit(1); });

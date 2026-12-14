// Trellis · where a root change's cost comes from
// Not a test: a measuring tool. It writes variants of core.css, each with one
// part taken out, and times root.js's page on each, so a part's cost is the
// difference from the whole file. A variant draws wrongly; only its time is read.
// Usage: node bisect.js <url> [chromium|webkit] [variant,variant…]
//        with no list, every variant in VARIANTS below.
//        has-each makes each different :has() blind alone (slow: one run each).
//        drop:<pattern> takes out the custom properties whose names match, outside the root.
// Needs Playwright (PLAYWRIGHT=module path), as root.js does. PERF_RUNS sets the
// runs behind each median (5 here by default).
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');

// ---- A small CSS reader: rules and declarations, nested as written ------------
function parse(css) {
  let i = 0;
  const block = () => {
    const items = []; let buf = '';
    while (i < css.length) {
      const c = css[i];
      if (c === '/' && css[i + 1] === '*') { const e = css.indexOf('*/', i + 2); i = e < 0 ? css.length : e + 2; continue; }
      if (c === '"' || c === "'") { let j = i + 1; while (j < css.length && css[j] !== c) j += css[j] === '\\' ? 2 : 1; buf += css.slice(i, j + 1); i = j + 1; continue; }
      if (c === ';') { if (buf.trim()) items.push({ decl: buf.trim() }); buf = ''; i++; continue; }
      if (c === '{') { i++; items.push({ prelude: buf.trim(), items: block() }); buf = ''; continue; }
      if (c === '}') { i++; break; }
      buf += c; i++;
    }
    if (buf.trim()) items.push({ decl: buf.trim() });
    return items;
  };
  return block();
}
const print = items => items.map(n => (n.decl !== undefined ? n.decl + ';' : n.prelude + '{' + print(n.items) + '}')).join('\n');
// Walk every node; keep(node, parents) returns false to drop it, or a node to put in its place.
function walk(items, keep, parents = []) {
  const out = [];
  for (const n of items) {
    const k = keep(n, parents);
    if (k === false) continue;
    const m = k && k !== true ? k : n;
    out.push(m.items ? { ...m, items: walk(m.items, keep, parents.concat(m)) } : m);
  }
  return out;
}
const isStyle = n => n.items && !n.prelude.startsWith('@');
function selectors(prelude) {
  const out = []; let depth = 0, buf = '';
  for (const c of prelude) {
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth--;
    if (c === ',' && !depth) { out.push(buf.trim()); buf = ''; } else buf += c;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}
// Is the :has() on something other than the element the selector styles? Then a
// change inside one element can restyle many others: `.card:has(> .media) *`.
function hasOnAncestor(sel) {
  let depth = 0, seen = false, at = -1;
  for (let j = 0; j < sel.length; j++) {
    if (!depth && sel.startsWith(':has(', j) && at < 0) at = j;
    if (sel[j] === '(' || sel[j] === '[') depth++;
    if (sel[j] === ')' || sel[j] === ']') { depth--; if (!depth && at >= 0) seen = true; }
    if (seen && !depth && /[\s>+~]/.test(sel[j]) && /\S/.test(sel.slice(j + 1))) return true;
  }
  return false;
}
// Drop the selectors a test picks from each style rule; a rule left with none goes.
const dropSelectors = pick => n => {
  if (!isStyle(n)) return true;
  const sels = selectors(n.prelude), left = sels.filter(s => !pick(s));
  return left.length === sels.length ? true : left.length ? { ...n, prelude: left.join(',') } : false;
};
// Put a class nothing has where a :has() stands, so the browser no longer looks
// inside anything for it and every other part of the selector is as written.
// (Dropping the selector would also drop whatever shares its :where() list.)
function eachHas(prelude, fn) {
  let out = '', j = 0;
  while (j < prelude.length) {
    if (prelude.startsWith(':has(', j)) {
      let k = j + 5, depth = 1;
      while (k < prelude.length && depth) { if (prelude[k] === '(') depth++; if (prelude[k] === ')') depth--; k++; }
      out += fn(prelude.slice(j, k)); j = k;
    } else out += prelude[j++];
  }
  return out;
}
const blindHas = pick => n => (isStyle(n) && n.prelude.includes(':has(') ? { ...n, prelude: eachHas(n.prelude, h => (pick(h, n.prelude) ? '.bisect-never' : h)) } : true);
const dropLayer = name => n => !(n.items && n.prelude.replace(/\s+/g, ' ') === '@layer trellis.' + name);
const dropDecl = re => n => !(n.decl !== undefined && re.test(n.decl));
const mapDecl = fn => n => (n.decl !== undefined ? { decl: fn(n.decl) } : true);
const prop = n => (n.decl || '').split(':')[0].trim();

const VARIANTS = {
  'full': null,
  'every :has() blind (matches nothing, costs nothing)': blindHas(() => true),
  'the bare prose div blind (.prose div:not([class], :has(> blocks)))': blindHas(h => h.startsWith(':has(> :is(p, div, ul')),
  'every other :has() blind': blindHas(h => !h.startsWith(':has(> :is(p, div, ul')),
  'no type roles (.t-*, prose text)': n => !(isStyle(n) && /\.t-(body|sm|xs|lg|xl|h[1-6]|label|eyebrow)\b/.test(n.prelude)),
  'no :has()': dropSelectors(s => s.includes(':has(')),
  'no :has() on an ancestor': dropSelectors(s => s.includes(':has(') && hasOnAncestor(s)),
  'no :has() on the element itself': dropSelectors(s => s.includes(':has(') && !hasOnAncestor(s)),
  'no :where(…) * (a universal under a compound)': dropSelectors(s => /\)\s+\*|\s\*\s*$|>\s*\*/.test(s)),
  'no reset layer': dropLayer('reset'),
  'no base layer': dropLayer('base'),
  'no layout layer': dropLayer('layout'),
  'no primitives layer': dropLayer('primitives'),
  'no utilities layer': dropLayer('utilities'),
  'no base, layout, primitives, utilities (tokens and theme only)': n => !(n.items && /^@layer trellis\.(reset|base|layout|primitives|utilities)$/.test(n.prelude.replace(/\s+/g, ' '))),
  'no text-box (the trim)': dropDecl(/^text-box/),
  'no calc-size()': dropDecl(/calc-size\(/),
  'no round()': dropDecl(/\bround\(/),
  'no @container rules': n => !(n.items && n.prelude.startsWith('@container')),
  'no container-type': dropDecl(/^container(-type)?\s*:/),
  'no @property': n => !(n.items && n.prelude.startsWith('@property')),
  'no custom properties set outside :root': (n, parents) => !(n.decl !== undefined && prop(n).startsWith('--') && !parents.some(p => isStyle(p) && /^(:root|html)\b/.test(p.prelude) && !/\s/.test(p.prelude.replace(/\[[^\]]*\]/g, '')))),
  // The same, but the rules on the root and on scopes (the palette, the type values) are kept,
  // so everything still changes color and size: only what parts set on themselves goes.
  'no custom properties set by parts (root and scope rules kept)': (n, parents) => !(n.decl !== undefined && prop(n).startsWith('--') && !parents.some(p => isStyle(p) && /^(:root|\[data-product\])/.test(p.prelude.trim()))),
  'no text-wrap (pretty, balance)': dropDecl(/^text-wrap/),
  'type sized by the screen, not the container (cqi as vw)': mapDecl(d => d.replace(/100cqi/g, '100vw')),
  'type at one fixed size (no --t-fs)': mapDecl(d => (/^--t-fs\s*:/.test(d) ? '--t-fs: 1rem' : d)),
  'no cq units anywhere': mapDecl(d => d.replace(/([\d.]+)cq[iwhb]/g, '$1vw')),
  'no line-height: 0 on marks in text': dropDecl(/^line-height\s*:\s*0$/),
  // Experiments: the same drawing, worked out another way.
  'experiment: the root\'s colors stored as plain values, as a tool run once would write them': 'store',
  'experiment: stored, and no transitions': 'store-no-transitions',
  'experiment: the root\'s colors registered, so each is computed once where it is set': 'register-roles',
  'experiment: the same, and no transitions': 'register-roles-no-transitions',
  'experiment: 100cqi read once by a container\'s children, inherited as a length': 'cq-once',
  'no custom properties set by a type role': (n, parents) => !(n.decl !== undefined && prop(n).startsWith('--') && parents.some(p => isStyle(p) && /\.t-|\.prose/.test(p.prelude))),
  'no custom properties set by a button': (n, parents) => !(n.decl !== undefined && prop(n).startsWith('--') && parents.some(p => isStyle(p) && /\.button|\.icon-button/.test(p.prelude))),
  'no custom properties set by a card': (n, parents) => !(n.decl !== undefined && prop(n).startsWith('--') && parents.some(p => isStyle(p) && /\.card/.test(p.prelude))),
  'no custom properties set by * or a bare element': (n, parents) => !(n.decl !== undefined && prop(n).startsWith('--') && parents.some(p => isStyle(p) && !/^(:root|html)\b/.test(p.prelude) && !/[.\[]/.test(p.prelude.replace(/\[data-(theme|product)[^\]]*\]/g, '')))),
  'no transitions': dropDecl(/^transition/),
  'no light-dark()': dropDecl(/light-dark\(/),
};

const [url, engine = 'chromium', only] = process.argv.slice(2);
if (!url) { console.error('usage: node bisect.js <url> [chromium|webkit] [variant,…|has-each]'); process.exit(2); }
(async () => {
  const css = await (await fetch(new URL('core.css', url))).text();
  const tree = parse(css);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trellis-bisect-'));
  const time = (name, keep) => {
    const file = path.join(dir, 'v.css');
    // Every color the root's own rule works out from the seeds, registered as a color:
    // the browser then computes it once, where it is set, and what is inside inherits the
    // color and not the formula. (Unregistered, a custom property is its words: every
    // element that reads one works the formula out again.)
    const registered = () => {
      const names = [];
      walk(tree, (n, parents) => { if (n.decl !== undefined && prop(n).startsWith('--') && parents.some(p => isStyle(p) && /^:root\s*,\s*\[data-product\]$/.test(p.prelude)) && /^--[\w-]+\s*:\s*(light-dark|oklch|color-mix|var\(--seed)/.test(n.decl) && !names.includes(prop(n))) names.push(prop(n)); return true; });
      return names.map(k => `@property ${k} { syntax: "<color>"; inherits: true; initial-value: transparent; }`).join('\n') + '\n';
    };
    // The root's colors as plain stored values: root.js reads each from the browser and
    // writes light-dark(day, night) over the formula (ROOT_STORE).
    if (keep === 'store' || keep === 'store-no-transitions') {
      fs.writeFileSync(file, keep === 'store' ? css : print(walk(tree, dropDecl(/^transition/))));
      const r = spawnSync(process.execPath, [path.join(__dirname, 'root.js'), url, engine], { env: { ...process.env, ROOT_CSS: file, ROOT_STORE: '1', ROOT_JSON: '1', PERF_RUNS: process.env.PERF_RUNS || '5' }, encoding: 'utf8' });
      try { return { name, ...JSON.parse(r.stdout.trim().split('\n').pop()) }; } catch (e) { return { name, failed: (r.stdout + r.stderr).trim().slice(0, 200) }; }
    }
    if (keep === 'register-roles' || keep === 'register-roles-no-transitions') {
      const body = keep === 'register-roles' ? css : print(walk(tree, dropDecl(/^transition/)));
      fs.writeFileSync(path.join(dir, 'v.css'), registered() + body);
      const r = spawnSync(process.execPath, [path.join(__dirname, 'root.js'), url, engine], { env: { ...process.env, ROOT_CSS: path.join(dir, 'v.css'), ROOT_JSON: '1', PERF_RUNS: process.env.PERF_RUNS || '5' }, encoding: 'utf8' });
      try { return { name, ...JSON.parse(r.stdout.trim().split('\n').pop()) }; } catch (e) { return { name, failed: (r.stdout + r.stderr).trim().slice(0, 200) }; }
    }
    const text = keep === 'cq-once'
      ? '@property --t-cq { syntax: "<length>"; inherits: true; initial-value: 0px; }\n' + css.replace('var(--t-slope) * 100cqi)', 'var(--t-slope) * var(--t-cq))')
        + '\n@layer trellis.base { :root { --t-cq: 100vw; } :where(.context, .prose, .card, .options-card, .modal-inner, .shell) > * { --t-cq: 100cqi; } }'
      : keep ? print(walk(tree, keep)) : css;
    fs.writeFileSync(file, text);
    const r = spawnSync(process.execPath, [path.join(__dirname, 'root.js'), url, engine], { env: { ...process.env, ROOT_CSS: file, ROOT_JSON: '1', PERF_RUNS: process.env.PERF_RUNS || '5' }, encoding: 'utf8' });
    try { return { name, ...JSON.parse(r.stdout.trim().split('\n').pop()) }; } catch (e) { return { name, failed: (r.stdout + r.stderr).trim().slice(0, 200) }; }
  };
  const n = v => (v === undefined ? '-' : v < 10 ? v.toFixed(1) : String(Math.round(v)));
  const row = (r, full) => r.failed ? `${r.name}: ${r.failed}` : `${n(r.theme).padStart(6)} ${n(r.unit).padStart(6)} ${n(r.inert).padStart(6)} ${n(r.card).padStart(6)}   ${full && r !== full ? String(Math.round((r.inert / full.inert - 1) * 100)).padStart(4) + '%' : '     '}  ${r.name}`;
  console.log(`${engine}, ms: theme   unit  a variable  one card   (a variable, against the whole file)`);
  // The whole file three times, and the middle one: every other row is read against it.
  const full = [time('full', null), time('full', null), time('full', null)].sort((a, b) => a.inert - b.inert)[1];
  console.log(row(full));
  if (only === 'has-each') {
    // Each different :has() made blind alone; the ones that save most come last.
    const rules = []; walk(tree, n => { if (isStyle(n)) eachHas(n.prelude, h => { if (!rules.includes(h)) rules.push(h); return h; }); return true; });
    console.log(`${rules.length} different :has()`);
    const got = rules.map(h => time(h, blindHas(x => x === h)));
    got.filter(r => !r.failed).sort((a, b) => b.inert - a.inert).forEach(r => console.log(row(r, full)));
  } else {
    const names = only ? only.split(',') : Object.keys(VARIANTS).filter(k => k !== 'full');
    for (const name of names) {
      // drop:<pattern> takes out every custom property whose name the pattern matches,
      // wherever it is set outside the root: drop:^--hold- , drop:^--btn-(bg|ink)
      if (name.startsWith('drop:')) {
        const re = new RegExp(name.slice(5));
        const atRoot = parents => parents.some(p => isStyle(p) && /^(:root|html)\b/.test(p.prelude) && !/\s/.test(p.prelude.replace(/\[[^\]]*\]/g, '')));
        console.log(row(time(name, (n, parents) => !(n.decl !== undefined && prop(n).startsWith('--') && re.test(prop(n)) && !atRoot(parents))), full));
        continue;
      }
      const key = Object.keys(VARIANTS).find(k => k === name || k.startsWith(name));
      if (!key) { console.log(`no variant named ${name}`); continue; }
      console.log(row(time(key, VARIANTS[key]), full));
    }
  }
  fs.rmSync(dir, { recursive: true, force: true });
})();

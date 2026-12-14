// Trellis · contract test. No browser; runs on the files.
// A documented API drifts unless something checks it, and drift is the thing this
// project exists to stop. Until the lints exist, this holds the line on:
//   every class in core.css is in the README's Public API
//   every variable that section names exists in core.css
//   every layer in core.css is named there
//   products turn knobs: a product layer is one :root rule of variables. Every
//     layer in examples/ is checked, the scopes study's (experiments/scopes/grove.css),
//     and so is any path given as an argument:
//     node contract.js ../my-app/product.css
//   every knob a product sets is in product.template.css, and exists in core
//   every template default matches core's
//   package.json exports what the README says, at the README's version
//   settle.js loads on a server without throwing, and twice without harm
// Usage: node contract.js. Exits 1 if anything is off.
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..');
// Line endings are normalized, so a checkout with CRLF reads the same.
const read = f => fs.readFileSync(path.resolve(dir, f), 'utf8').replace(/\r\n/g, '\n');
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const fails = [];
const check = (ok, what) => { if (!ok) fails.push(what); };

const core = stripComments(read('core.css'));
const readme = read('README.md');
const api = (readme.match(/## Public API\n([\s\S]*?)\n## /) || [])[1] || '';
check(api, 'README has no Public API section');

// Classes. Only what is used as a selector: a dot followed by a name, outside
// declarations' numbers and url()s, which the name pattern already excludes.
const coreRules = core.replace(/@layer[^{;]*[{;]/g, ' ');
const classes = new Set((coreRules.match(/\.[a-z][a-z0-9_-]*(?=[\s,.:>+~)\[{])/g) || []).map(c => c.slice(1)));
const inTicks = (api.match(/`[^`]*`/g) || []).filter(t => !/\.(css|js|json|md)`$|`window\./.test(t)).join(' ');
const documented = new Set((inTicks.match(/\.[a-z][a-z0-9_-]*/g) || []).map(c => c.slice(1)));
for (const c of classes) check(documented.has(c), `.${c} is in core.css but not in the README's Public API`);
for (const c of documented) check(classes.has(c), `.${c} is in the README's Public API but not in core.css`);

// Variables named in the API.
const named = new Set((api.match(/`[^`]*`/g) || []).join(' ').match(/--[a-z][a-z0-9-]*/g) || []);
for (const v of named) check(core.includes(v) || read('settle.js').includes(v), `${v} is in the README's Public API but not in core.css or settle.js`);

// Layers.
const layers = (core.match(/@layer\s+([a-z.]+)\s*\{/g) || []).map(l => l.match(/@layer\s+([a-z.]+)/)[1]);
for (const l of new Set(layers)) check(api.includes(l.replace('trellis.', '')) || api.includes(l), `layer ${l} is not named in the README's Public API`);
check(!core.match(/@layer\s+(reset|tokens|theme|base|layout|primitives|product|utilities)\b/), 'a layer in core.css is outside the trellis namespace');

// Products turn knobs. The same validator an installed consumer runs
// (tools/product.js, npx trellis-product): shape, knobs and, below, contrast.
const P = require('../tools/product.js');
const EXAMPLES = fs.readdirSync(path.join(dir, 'examples')).filter(f => f.endsWith('.css')).map(f => 'examples/' + f);
check(EXAMPLES.length >= 2, 'examples/ needs at least two product layers: they are what proves knobs can reshape everything');
// The scopes study's layer is the one with scopes, one of them always dark (D114).
const PRODUCTS = [...EXAMPLES, 'experiments/scopes/grove.css', ...process.argv.slice(2).map(f => path.resolve(f))];
const decl = s => [...s.matchAll(/(--[a-z][a-z0-9-]*)\s*:\s*([^;]+);/g)].map(m => [m[1], m[2].replace(/\s+/g, ' ').trim()]);
for (const f of PRODUCTS) fails.push(...P.shape(read(f), f).fails);

// The template.
const tpl = stripComments(read('product.template.css'));
const knobs = new Map(decl(tpl));
const coreDefaults = new Map();
for (const [k, v] of decl(core)) if (!coreDefaults.has(k)) coreDefaults.set(k, v);
for (const [k, v] of knobs) {
  check(core.includes(k), `product.template.css lists ${k}, which core.css never reads`);
  if (coreDefaults.has(k)) check(coreDefaults.get(k) === v, `template default for ${k} is "${v}"; core's is "${coreDefaults.get(k)}"`);
}
for (const line of read('product.template.css').split('\n')) {
  const m = line.match(/^\s*(--[a-z][a-z0-9-]*)\s*:/);
  if (m) check(line.includes('/*'), `product.template.css: ${m[1]} has no one-line meaning`);
}

// The Figma variables: generated, complete, every mode filled.
{
  const { execFileSync } = require('child_process');
  const fv = JSON.parse(execFileSync(process.execPath, [path.join(dir, 'tools', 'figma-variables.js')], { encoding: 'utf8' }));
  const names = new Set();
  for (const c of fv.collections) for (const v of c.variables) {
    check(!names.has(v.name), `figma-variables: ${v.name} twice`); names.add(v.name);
    for (const m of c.modes) check(v.values[m] !== undefined && v.values[m] !== null && !Number.isNaN(v.values[m]), `figma-variables: ${v.name} has no ${m} value`);
  }
  const color = fv.collections.find((c) => c.name === 'Color');
  const have = new Set(color ? color.variables.map((x) => x.name) : []);
  for (const k of Object.keys(require(path.join(dir, 'math.js')).palette('light'))) check(have.has('color/' + k), `figma-variables: the Color collection has no ${k}`);
  // A product is a mode, and every example layer is one.
  const product = fv.collections.find((c) => c.name === 'Product');
  for (const f of EXAMPLES) check(fv.products.some((p) => p.layer === f), `figma-variables: ${f} is not a Product mode`);
  for (const p of fv.products) check(!p.notCarried.length, `figma-variables: ${p.mode} sets knobs the file can't hold: ${p.notCarried.join(', ')}`);
  // An alias names a variable the file holds.
  for (const c of fv.collections) for (const x of c.variables) for (const a of [...Object.values(x.aliases || {}), ...Object.values(x.values).map((y) => y && y.alias)].filter(Boolean))
    check(names.has(a), `figma-variables: ${x.name} aliases ${a}, which isn't generated`);
  check(product && product.modes[0] === 'Core', 'figma-variables: the Product collection opens on Core');
  // The plugin scripts that write the file parse as the body of an async
  // function, as Figma's plugin tool runs them, and every variable the
  // components name is generated. The variables travel in parts
  // (tools/figma-variables.js), and between them write every collection once.
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const fvParts = require(path.join(dir, 'tools', 'figma-variables.js')).PARTS;
  const varScripts = fvParts.map((p) => [`figma-variables --plugin ${p}`, execFileSync(process.execPath, [path.join(dir, 'tools', 'figma-variables.js'), '--plugin', p], { encoding: 'utf8' })]);
  const written = {};
  for (const [name, src] of varScripts) {
    const packed = src.match(/^const PACKED = (.*);$/m);
    if (packed) for (const c of JSON.parse(packed[1]).collections.filter((c) => c.v)) {
      check(!written[c.name], `${name} writes ${c.name}, which ${written[c.name]} writes too`); written[c.name] = name;
      check(c.v.length === fv.collections.find((x) => x.name === c.name).variables.length, `${name} writes ${c.v.length} of ${c.name}'s variables`);
    }
  }
  for (const c of fv.collections) check(written[c.name], `no figma-variables part writes ${c.name}`);
  // The components travel in parts (tools/figma-components.js), each the kit and a body.
  const fc = require(path.join(dir, 'tools', 'figma-components.js'));
  const compScripts = Object.keys(fc.PARTS).map((p) => [`figma-components --plugin ${p}`, fc.script(p)]);
  for (const [name, src] of varScripts.concat(compScripts)) {
    try { new AsyncFunction('figma', src); } catch (e) { check(false, `${name} does not parse: ${e.message}`); }
    check(src.length < 50000, `${name} is ${src.length} characters; an agent's Figma tool takes 50,000`);
  }
  for (const [name, src] of compScripts) {
    for (const [, n] of src.matchAll(/'((?:space|size|radius|knob|derived|type|color)\/[a-z0-9/-]+)'/g))
      check(names.has(n), `${name} binds ${n}, which isn't generated`);
    // A role it paints, edges or inks by name is a Color variable.
    for (const m of src.matchAll(/(?:paint|edge|side|glyph)\('([a-z][a-z0-9-]*)'|ink: '([a-z][a-z0-9-]*)'/g))
      check(names.has('color/' + (m[1] || m[2])), `${name} paints ${m[1] || m[2]}, which isn't a Color variable`);
  }
  // Each part runs, in order, against a stand-in for Figma's API: a part that throws, or
  // asks for a component no part before it builds, fails here (tools/figma-inventory.js).
  try { execFileSync(process.execPath, [path.join(dir, 'tools', 'figma-inventory.js')], { encoding: 'utf8', stdio: 'pipe' }); } catch (e) { check(false, String(e.stderr || e.message).trim()); }
}

// Package.
const pkg = JSON.parse(read('package.json'));
for (const f of ['./core.css', './settle.js', './presets.js', './float.js', './product.template.css', './tokens.json', './math.js']) {
  check(pkg.exports && pkg.exports[f], `package.json doesn't export ${f}`);
  check(fs.existsSync(path.join(dir, f)), `${f} doesn't exist`);
}
for (const f of Object.keys(pkg.exports)) check(!/^\.\/examples\//.test(f), `${f} must not be a package export: a product layer lives with its product`);
check(pkg.name === '@iris-cocreative/trellis', `package.json's name is ${pkg.name}`);
// What an installed consumer gets (tests/package.js proves it from the tarball).
// A runtime that writes window.Trellis is a side effect, or a bundler drops its bare import.
const shipped = f => (pkg.files || []).includes(f.replace(/^\.\//, ''));
for (const f of Object.keys(pkg.exports).filter(f => f.endsWith('.js'))) {
  check(shipped(f), `package.json exports ${f} but its files don't carry it`);
  const writes = /window\.Trellis\s*=|\(window\.Trellis\s*=/.test(read(f));
  check(writes === (pkg.sideEffects || []).includes(f), `package.json's sideEffects should ${writes ? '' : 'not '}list ${f}: it ${writes ? 'sets' : "doesn't set"} window.Trellis`);
}
for (const [b, f] of Object.entries(pkg.bin || {})) {
  check(shipped(f), `the ${b} command's ${f} isn't in package.json's files`);
  check(read(f).startsWith('#!/usr/bin/env node\n'), `${f} needs a #!/usr/bin/env node line to run as ${b}`);
}
check(pkg.bin && pkg.bin['trellis-check'] === 'tools/check.js' && pkg.bin['trellis-product'] === 'tools/product.js', 'package.json should install trellis-check and trellis-product');
for (const f of ['skill/SKILL.md', 'skill/ADOPT.md', 'skill/ICONS.md']) check(shipped(f), `package.json's files don't carry ${f}, which the adoption workflow reads`);
check(!pkg.dependencies, 'package.json has runtime dependencies; Trellis has none');
check(fs.existsSync(path.join(dir, 'LICENSE')) && pkg.license === 'MIT', 'the MIT license is missing, or package.json does not name it');
const version = (readme.match(/\*\*v(\d+\.\d+(?:\.\d+)?)\b/) || [])[1];
check(version && pkg.version.startsWith(version), `README says v${version}; package.json says ${pkg.version}`);
check(read('CHANGELOG.md').includes(`## ${pkg.version}`), `CHANGELOG.md has no entry for ${pkg.version}`);
check(read('core.css').includes(`· v${version} ·`), `core.css's header doesn't say v${version}`);

// The token source. core.css's generated block is exactly what tokens.json makes,
// and the template's palette is the token source's.
const tokens = JSON.parse(read('tokens.json'));
check(require('../tools/build-tokens.js').check(), 'core.css is out of date with tokens.json: run node tools/build-tokens.js');
for (const group of ['cell', 'space', 'size', 'radius', 'layer', 'motion', 'color'])
  check(tokens[group], `tokens.json has no ${group} group`);
const color = tokens.color || {};
for (const [k, t] of Object.entries(color.seed || {})) {
  if (k[0] === '$') continue;
  const v = t.$value || {};
  check(v.colorSpace === 'oklch' && Array.isArray(v.components) && v.components.length === 3, `tokens.json: color.seed.${k} needs an OKLCH value`);
}
for (const [k, t] of Object.entries(color.neutral || {})) {
  if (k[0] === '$') continue;
  check(t.light && t.dark && typeof t.light.$value === 'number' && typeof t.dark.$value === 'number', `tokens.json: color.neutral.${k} needs a light and a dark lightness`);
}
check(color.lift && color['ink-flip'] && color.gradient, 'tokens.json: color needs lift, ink-flip and gradient');
const walk = (o, at = '') => Object.entries(o).forEach(([k, v]) => {
  if (k[0] === '$' || typeof v !== 'object' || v === null) return;
  if ('$value' in v) { const s = JSON.stringify(v.$value); check(!/rem|px|vw/.test(s), `tokens.json: ${at}${k} carries a web unit; values are in cells and points`); }
  else walk(v, at + k + '.');
});
walk(tokens);

// The math module: no DOM, and its neutral seed is the token source's and core's.
const M = require('../math.js');
const fromTokens = M.seedFromTokens(tokens);
check(JSON.stringify(fromTokens.cell) === JSON.stringify(M.SEED.cell), "math.js's cell seed is not tokens.json's");
check(JSON.stringify(fromTokens.type) === JSON.stringify(M.SEED.type), "math.js's type seed is not tokens.json's");
check(fromTokens.frame.max === M.SEED.frame.max, "math.js's frame seed is not tokens.json's");
check(JSON.stringify(fromTokens.color) === JSON.stringify(M.SEED.color), "math.js's color seed is not tokens.json's");

// Contrast. The palette is derived, so a product's seeds decide whether its
// text can be read: check core and every layer, in both themes, with the same
// arithmetic core.css uses (the floors are tools/product.js's).
const layersToCheck = [[null, 'core', M.SEED]];
const scopesOf = f => P.scopesOf(read(f), f, fails);
for (const f of PRODUCTS) for (const [label, , seed, themes] of scopesOf(f)) layersToCheck.push([f, label, seed, themes]);
// The Figma file's products (tools/figma-variables.js): core and every scope of
// every layer it reads is a Product mode (D96), and each mode's colors, night,
// dusk and paper included (D97, D98), are the ones this file composes and checks.
{
  const fv = JSON.parse(require('child_process').execFileSync(process.execPath, [path.join(dir, 'tools', 'figma-variables.js')], { encoding: 'utf8' }));
  const vars = new Map(fv.collections.find(c => c.name === 'Product').variables.map(x => [x.name, x]));
  const modes = [[fv.products[0], 'core', M.SEED]];
  for (const f of [...new Set(fv.products.slice(1).map(p => p.layer))]) for (const [label, scope, seed] of scopesOf(f)) {
    const p = fv.products.find(x => x.layer === f && (x.scope || null) === scope);
    check(p, `figma-variables: ${label} is not a Product mode`);
    if (p) modes.push([p, label, seed]);
  }
  for (const [p, label, seed] of modes) for (const theme of ['light', 'dark']) {
    const pal = M.palette(theme, seed);
    for (const k of Object.keys(pal)) {
      const v = vars.get(`${theme}/${k}`), got = v && v.values[p.mode];
      check(got === M.hex(pal[k]), `figma-variables: ${p.mode} ${theme}/${k} is ${got}, where ${label} is ${M.hex(pal[k])}`);
    }
  }
}
for (const [, f, seed, themes] of layersToCheck) fails.push(...P.contrast(f, seed, themes));
// Those numbers hold for what core.css draws (D120): the state layer moves away from the
// label in the band math.js has, from the flip, and every control with a fill of its own
// mixes its tone, not its ink.
{
  const band = /clamp\(0, \(l - var\(--ink-flip\)\) \* 1000, 1\) 0 0 \/ calc\(clamp\(0, \(alpha - \.999\) \* 100000, 1\) \* clamp\(0, \(l - ([\d.]+)\) \* 1000, 1\) \* clamp\(0, \(([\d.]+) - l\) \* 1000, 1\)\)\) 99\.99%,\s*var\(--state-ink, currentColor\)\) l a b \/ calc\(alpha \* 10000\)\)/.exec(core);
  check(band && +band[1] === M.STATE_BAND[0] && +band[2] === M.STATE_BAND[1], `core.css: the state layer's tone should move away from the label on an opaque fill between ${M.STATE_BAND.join(' and ')} of lightness, as math.js has it${band ? `; core.css has ${band[1]} and ${band[2]}` : ''}`);
  check(/:is\(\.button, \.tag, \.tab, \.chat-reaction, \.u-state\) \{\s*--state-tone:/.test(core), 'core.css: the state tone should be worked out on every control that names its fill');
  for (const [what, sel] of [['a button', /\.button \{[^}]*--state-ink: var\(--btn-ink\); --state-fill: var\(--btn-bg\);[^}]*background: color-mix\(in oklab, var\(--state-tone\) calc\(var\(--state-on\) \+ var\(--state-act\)\), var\(--btn-bg\)\)/],
    ['a tag', /\.tag \{[^}]*--state-ink: var\(--tag-ink\); --state-fill: color-mix\(in oklab, var\(--tag-color\) var\(--tag-fill\), transparent\);[^}]*background: color-mix\(in oklab, var\(--state-tone\) var\(--state-act\), var\(--state-fill\)\)/],
    ['a tab', /\.tab \{ --state-ink: var\(--text\); --state-fill: var\(--tab-bg, transparent\); background: color-mix\(in oklab, var\(--state-tone\) var\(--state-act\), var\(--state-fill\)\); \}/],
    ['a reaction', /\.chat-reaction \{[^}]*--state-ink: var\(--reaction-ink\); --state-fill: var\(--reaction-bg\);[^}]*background: color-mix\(in oklab, var\(--state-tone\) var\(--state-act\), var\(--reaction-bg\)\)/],
    ['.u-state', /\.u-state \{[^}]*background-color: color-mix\(in oklab, var\(--state-tone\) calc\(var\(--state-on\) \+ var\(--state-act\)\), var\(--state-fill, transparent\)\)/]])
    check(sel.test(core), `core.css: ${what} should name its ink and fill and mix --state-tone into its fill (D120)`);
}
// What a control's words keep as the ground under them moves (D115), for core, every
// layer and every scope: an outline button's and a quiet tag's hovered and pressed, and
// the words on a translucent bar, over black and over white, at rest and pressed. A
// control with a fill of its own is held in every state by tools/product.js above (D120).
{
  const rgb8 = c => [1, 3, 5].map(i => parseInt(M.hex(c).substr(i, 2), 16));
  const over = (c, share, g) => { const x = rgb8(c), y = rgb8(g); return M.parseColor('#' + x.map((v, i) => ('0' + Math.round(v * share + y[i] * (1 - share)).toString(16)).slice(-2)).join('')); };
  const PRESS = parseFloat(coreDefaults.get('--state-press')) / 100, HOVER = parseFloat(coreDefaults.get('--state-hover')) / 100;
  check(PRESS === .12 && HOVER === .06, `the state shares are ${HOVER} and ${PRESS}: the contrast of a hovered and a pressed control is checked at 6% and 12%`);
  for (const [, label, seed, themes] of layersToCheck) for (const theme of themes || P.THEMES) {
    const p = M.palette(theme, seed), hold = (ink, ground, floor, what) => { const r = M.contrast(ink, ground); check(r >= floor, `contrast: ${label} ${theme}: ${what} is ${r.toFixed(2)}:1, under ${floor}`); };
    for (const g of P.GROUNDS) {
      for (const k of P.OUTLINES) {
        const ink = M.outlineInk(p[k], theme);
        for (const s of [HOVER, PRESS]) hold(ink, over(ink, s, p[g]), 4.5, `an outline button's ink from --${k}, ${s === PRESS ? 'pressed' : 'hovered'} on --${g},`);
        // The tint a context may put in its ground: a tenth (what the README says).
        for (const s of [0, HOVER]) hold(ink, over(ink, s, over(p[k], .1, p[g])), 4.5, `an outline button's ink from --${k} on a tenth of it${s ? ', hovered' : ''} on --${g},`);
      }
      const tint = over(p['text-tertiary'], .14, p[g]);
      for (const s of [0, HOVER, PRESS]) hold(p['text-secondary'], over(p['text-secondary'], s, tint), 4.5, `a quiet tag's ink on --${g} with ${s * 100}% of it mixed in`);
    }
    for (const g of P.BAR.grounds) for (const behind of [[0, 0, 0], [1, 0, 0]]) {
      const bar = over(p[g], P.BAR.share, behind), where = `on a bar of ${P.BAR.share * 100}% --${g} over ${behind[0] ? 'white' : 'black'}`;
      for (const k of P.BAR.inks) hold(p[k], bar, 4.5, `--${k} ${where}`);
      hold(p['text-secondary'], over(p.text, PRESS, bar), 4.5, `--text-secondary, pressed, ${where}`);
    }
  }
  // The share is the one core.css and the README name.
  check(read('core.css').includes(`at least ${P.BAR.share * 100}% of --surface`) && readme.includes(`at least ${P.BAR.share * 100}%`), `the least share of a translucent bar's ground is ${P.BAR.share * 100}%: core.css and the README should say so`);
}
// A card that is a choice, chosen (D116): 8% of the accent over its ground, and
// its third ink read as the second. Text and the second ink hold on it at every
// level, in core and every layer and scope, and for any accent.
const RGB = c => { const h = M.hex(c); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); };
const LUM = a => { const f = a.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
const wash = (core.match(/--card-choice-fill:\s*color-mix\(in oklab, var\(--choice-on\) (\d+)%, transparent\)/) || [])[1];
check(wash, "--card-choice-fill is not a share of --choice-on, so its contrast was not checked");
check(/\.card:has\(\.card-choice > input:checked:not\(:disabled\)\):not\(:has\(\.card\)\) \{ --text-tertiary: var\(--text-secondary\); \}/.test(core), "a lit card's third ink is not its second");
const lit = (label, seed, themes = ['light', 'dark']) => {
  for (const theme of themes) {
    const p = M.palette(theme, seed);
    for (const g of ['bg-raised', 'bg-raised-2', 'bg-raised-3']) for (const ink of ['text', 'text-secondary']) {
      const on = RGB(p.accent), under = RGB(p[g]), ground = on.map((v, i) => v * wash / 100 + under[i] * (1 - wash / 100)), x = LUM(RGB(p[ink])), y = LUM(ground), q = (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
      check(q >= 4.5, `contrast: ${label} ${theme}: --${ink} on a chosen card on --${g} is ${q.toFixed(2)}:1, under 4.5`);
    }
  }
};
for (const [, f, seed, themes] of layersToCheck) lit(f, seed, themes);
for (let h = 0; h < 360; h += 30) for (const l of [.35, .55, .75, .95]) lit(`an accent of ${l} .2 ${h}`, M.scope(M.SEED, { accent: [l, .2, h] }));

// Speech (D122). tools/product.js holds a bubble's words on its ground for core and
// every layer and scope above; here, that core draws the ground it checks, and that
// the ground holds for any accent, and that a layer's bubble knobs are checked.
{
  const css = core.replace(/\s+/g, ' ');
  for (const [what, re] of [
    ["others' ground: --chat-bubble-wash of the text in the surface", /\.chat-item \{[^}]*--chat-bg: color-mix\(in oklab, var\(--text\) var\(--chat-bubble-wash\), var\(--surface\)\); --chat-over: var\(--chat-bubble-bg, transparent\);/],
    ["your own: --chat-own-wash of the accent in the surface, in --chat-own-ink", /\.chat-item\.cc-own \{[^}]*--chat-bg: color-mix\(in oklab, var\(--accent\) var\(--chat-own-wash\), var\(--surface\)\); --chat-over: var\(--chat-own-bg, transparent\); --chat-ink: var\(--chat-own-ink, var\(--text\)\);/],
    ['the knob laid over the wash', /\.chat-item-bubble \{[^}]*background: linear-gradient\(var\(--chat-over\), var\(--chat-over\)\) var\(--chat-bg\);/],
    ['the third ink on a ground read as the second', /\.chat-item \{[^}]*--chat-tertiary: var\(--text-secondary\);[^}]*\}.*\.chat-item-bubble \{[^}]*--text-tertiary: var\(--chat-tertiary\);/],
    ['no edge unless the product draws one', /\.chat-item \{[^}]*--chat-edge: var\(--chat-bubble-edge, transparent\);/]])
    check(re.test(css), `core.css: a bubble's ground is not what tools/product.js checks (D122): ${what}`);
  const t = P.template();
  for (const [k, v] of [['--chat-bubble-wash', '7%'], ['--chat-own-wash', '20%'], ['--chat-bubble-bg', 'transparent'], ['--chat-own-bg', 'transparent'], ['--chat-own-ink', 'var(--text)'], ['--chat-bubble-edge', 'transparent']])
    check(t.get(k) === v, `product.template.css: ${k} is "${t.get(k)}", where core draws ${v} (D122)`);
  // Any accent, as a chosen card's ground is held.
  for (let h = 0; h < 360; h += 30) for (const l of [.35, .55, .75, .95]) for (const theme of ['light', 'dark'])
    fails.push(...P.speech(`an accent of ${l} .2 ${h}`, theme, M.palette(theme, M.scope(M.SEED, { accent: [l, .2, h] })), {}));
  // A layer's bubble knobs are read and held (product.js).
  const layer = (knobs) => `@layer trellis.product { :root[data-product="p"] { ${knobs} } }`;
  const said = (knobs, re) => P.validate(layer(knobs), 'p').fails.some((f) => re.test(f));
  check(!P.validate(layer('--chat-own-bg: var(--accent); --chat-own-ink: var(--accent-ink);'), 'p').fails.length, 'product.js: a solid bubble of the accent in its ink, as D99 allowed, must still pass');
  check(said('--chat-own-bg: var(--accent);', /--chat-own-ink on your own bubble/), 'product.js: the text on a solid accent bubble must be held');
  check(said('--chat-bubble-wash: 70%;', /--text on others' bubble/), "product.js: a wash too deep for the text must fail");
  check(said('--chat-bubble-wash: 30%;', /--text-secondary on others' bubble/) && !said('--chat-bubble-wash: 30%;', /--text on others' bubble/), "product.js: a wash the text reads on and the second ink doesn't must fail");
  check(said('--chat-own-wash: calc(10% * 2);', /--chat-own-wash is "calc/), 'product.js: a wash that is not a plain percentage must be refused');
  check(said('--chat-bubble-bg: light-dark(#fff, #000);', /--chat-bubble-bg is "light-dark/), "product.js: a bubble's color it can't read must be refused");
  check(said('--chat-bubble-bg: color-mix(in oklab, var(--text) 60%, transparent);', /others' bubble/), 'product.js: a translucent color laid over the wash must be held');
  check(!said('--chat-own-bg: color-mix(in oklab, var(--accent) 22%, var(--surface)); --chat-own-ink: var(--text);', /bubble/), "product.js: the template's old tint must pass");
  const scoped = P.validate(`@layer trellis.product { :root[data-product="p"] { --chat-own-ink: var(--text); } [data-product="x"] { --chat-own-wash: 90%; } }`, 'p').fails;
  check(scoped.some((f) => f.includes('[data-product="x"]') && /your own bubble/.test(f)) && !scoped.some((f) => /^contrast: p (light|dark)/.test(f)), "product.js: a scope's own wash must be held on the scope, and not on the root");
}

// A stage's own night (D142): a knob the product check accepts, an eighth stage too, and the
// night's ink is worked out from the night seed, so even a dark one reads at night.
{
  const layer = (knobs) => `@layer trellis.product { :root[data-product="p"] { --seed-accent: oklch(.5 .12 30); ${knobs} } }`;
  check(P.validate(layer('--seed-stage-1: oklch(.62 .012 70); --seed-stage-1-night: oklch(.86 .06 55); --seed-stage-8: oklch(.6 .1 200); --seed-stage-8-night: oklch(.3 .05 200);'), 'p').fails.length === 0, 'product.js: a stage with a night of its own, and an eighth stage, must pass');
  const p = M.palette('dark', M.scope(M.SEED, { 'stage-1': [0.62, 0.012, 70], 'stage-1-night': [0.86, 0.06, 55] }));
  check(p['stage-1'].join() === '0.86,0.06,55', `math.js: a stage's own night is drawn as given; it is ${p['stage-1']}`);
  check(Math.abs(p['stage-1-ink'][2] - 55) < 1e-9 && p['stage-1-ink'][0] >= 0.86, "math.js: a stage's ink at night is worked out from its own night");
  const day = M.palette('light', M.scope(M.SEED, { 'stage-1': [0.62, 0.012, 70], 'stage-1-night': [0.86, 0.06, 55] }));
  check(day['stage-1'].join() === '0.62,0.012,70', "math.js: a stage's own night must not move it by day");
}

// A scope that is always dark says so in its selector, and only then is the day skipped (D114).
{
  // A night scope's colors: a status, as a line, is under its floor by day and over it at night.
  const night = '--seed-accent: oklch(.634 .112 82.1); --seed-ground: oklch(.55 .028 231.5);';
  const layer = (selector, knobs, more = '') => `@layer trellis.product { :root[data-product="p"] { --seed-accent: oklch(.333 .063 134.2); } ${more} ${selector} { ${knobs} } }`;
  const themesOf = (css) => [...new Set(P.validate(css, 'p').fails.filter((x) => x.startsWith('contrast:')).map((x) => / (light|dark): /.exec(x)[1]))].join(' ');
  const bad = '--seed-accent-night: oklch(.3 .02 90);';   // too dark for the night's page
  check(themesOf(layer('[data-product="x"]', night)) === 'light', 'product.js: a scope that does not say it is dark must be held to its floors by day');
  check(P.validate(layer('[data-product="x"][data-theme="dark"]', night), 'p').fails.length === 0, 'product.js: a scope that is always dark must not be held to its floors by day');
  check(themesOf(layer('[data-product="x"][data-theme="dark"]', night + bad)) === 'dark', 'product.js: a scope that is always dark must be held to its floors at night');
  check(themesOf(layer('[data-product="x"][data-theme="dark"]', '--shape-card: var(--r-1);', `[data-product="x"] { ${night} }`)) === 'light', "product.js: a scope's plain rule must be held to its floors in both themes, with a dark rule beside it");
  check(P.validate(layer('[data-product="x"][data-theme="dark"]', '--seed-accent-night: oklch(.8 .1 90);', `[data-product="x"] { --seed-ground: oklch(.55 .028 231.5); ${bad} }`), 'p').fails.filter((x) => x.includes('[data-theme="dark"]')).length === 0, "product.js: a dark rule's own seeds must win over its plain rule's");
  check(P.validate(layer('[data-product="x"][data-theme="dark"]', '--shape-card: var(--r-1);', `[data-product="x"] { ${bad} }`), 'p').fails.some((x) => x.includes('[data-theme="dark"]')), "product.js: a dark rule must stand on its plain rule's seeds");
  check(P.validate(read('experiments/scopes/grove.css').replaceAll('[data-theme="dark"] {', ' {'), 'grove').fails.length > 0, 'grove.css: without its selector the lodge must be held to its floors by day');
  // Not a way out: a light rule, a root rule or anything else in the selector is no scope.
  for (const s of ['[data-product="x"][data-theme="light"]', ':root[data-product="x"][data-theme="dark"]', '[data-product="x"].cc-dark'])
    check(P.shape(layer(s, night), 'p').fails.length > 0, `product.js: ${s} must not be taken for a scope`);
  // What makes it true: core draws that element in the dark theme, whatever the page's.
  check(/\[data-product\]\[data-theme="dark"\]:not\(:root\)\s*\{\s*color-scheme: dark;/.test(core), 'core.css: an element with data-product and data-theme="dark" must be dark whatever the page is');
}
// One seed (D90). Whatever accent a product chooses, inside sRGB, the seeds that
// follow from it carry an ink that reads, in both themes, and those whose ink
// is white are inside sRGB themselves.
{
  const rgb = c => { const a = c[1] * Math.cos(c[2] * Math.PI / 180), b = c[1] * Math.sin(c[2] * Math.PI / 180);
    const l = (c[0] + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (c[0] - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (c[0] - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; };
  const inside = c => rgb(c).every(x => x > -0.002 && x < 1.002);
  let low = [99], out = null, n = 0;
  for (let l = 0.3; l <= 0.861; l += 0.04) for (let c = 0.02; c <= 0.241; c += 0.02) for (let h = 0; h < 360; h += 6) {
    if (!inside([l, c, h])) continue;
    const seed = JSON.parse(JSON.stringify(M.SEED)); seed.color.seeds = { accent: [l, c, h] };
    const d = M.derived(seed);
    for (const k of Object.keys(d)) {
      if (k === 'neutral') continue;
      n++;
      for (const theme of ['light', 'dark']) {
        const fill = M.hue(d[k], theme, seed), ink = M.ink(fill, seed);
        // At rest, and with every share of the state layer a filled button can take (D120).
        for (const s of [0, .06, .12, .10, .16, .22]) { const r = M.contrast(ink, s ? M.stateOver(fill, ink, s, seed) : fill); if (r < low[0]) low = [r, k, theme, l, c, h, s]; }
      }
      if (d[k][0] < seed.color.flip && !inside(d[k]) && !out) out = [k, l, c, h, d[k]];
    }
  }
  check(n > 10000, `one seed: only ${n} derived seeds were checked`);
  check(low[0] >= 4.5, `one seed: ink on the ${low[1]} seed derived from oklch(${low.slice(3, 6).map(x => +x.toFixed(2)).join(' ')}) is ${low[0].toFixed(2)}:1 in ${low[2]}${low[6] ? ` with ${low[6] * 100}% of the state layer` : ''}, under 4.5`);
  check(!out, out ? `one seed: the ${out[0]} seed derived from oklch(${out.slice(1, 4).map(x => +x.toFixed(2)).join(' ')}) is outside sRGB: oklch(${out[4].map(x => +x.toFixed(3)).join(' ')})` : '');
  // core.css states the same rule: every seed but the accent is read as itself if set, and as its
  // derived token if not, and has no default, so one a layer leaves follows on every scope (D96).
  for (const k of ['neutral', 'person', 'group', 'event', 'course', 'topic', 'ok', 'warn', 'alert', ...[1, 2, 3, 4, 5, 6, 7, 8].map(n => 'stage-' + n)])
    check(!coreDefaults.has(`--seed-${k}`) && coreDefaults.has(`--derived-${k}`) && core.includes(`var(--seed-${k}, var(--derived-${k}))`),
      `core.css: --seed-${k} should have no default and be read as var(--seed-${k}, var(--derived-${k}))`);
  check(/:root, \[data-product\] \{[^}]*--accent:/.test(core), 'core.css: the roles must be worked out on :root and on every [data-product] scope');
  // Stages (D107). Whatever color a product gives a stage, inside sRGB, pale or deep, its ink
  // reads as text on core's page and every raised level in both themes, its fill and its
  // ink stay inside sRGB (near enough: a twentieth of a channel), and a pale fill is not
  // lifted to white at night.
  let lowInk = [99], far = [0], sn = 0;
  const over = c => Math.max(0, ...rgb(c).map(x => Math.max(-x, x - 1)));
  for (let l = 0.25; l <= 0.961; l += 0.05) for (let c = 0; c <= 0.321; c += 0.04) for (let h = 0; h < 360; h += 10) {
    if (!inside([l, c, h])) continue;
    sn++;
    for (const theme of ['light', 'dark']) {
      const p = M.palette(theme, M.SEED), fill = M.stage([l, c, h], theme, M.SEED), ink = M.stageInk([l, c, h], theme, M.SEED);
      for (const g of ['bg', 'bg-raised', 'bg-raised-2', 'bg-raised-3']) { const r = M.contrast(ink, p[g]); if (r < lowInk[0]) lowInk = [r, theme, g, l, c, h]; }
      for (const x of [fill, ink]) if (over(x) > far[0]) far = [over(x), theme, l, c, h];
      check(theme === 'light' || fill[0] <= Math.max(l, M.SEED.color.derive.above + M.SEED.color.lift) + 1e-9, `stages: a seed at lightness ${l.toFixed(2)} is lifted to ${fill[0].toFixed(2)} at night`);
    }
  }
  // An outline button takes its color from the accent or a status, whatever a product made it (D115).
  let lowOut = [99], on = 0;
  for (let l = 0.25; l <= 0.961; l += 0.05) for (let c = 0; c <= 0.321; c += 0.04) for (let h = 0; h < 360; h += 10) {
    if (!inside([l, c, h])) continue;
    on++;
    for (const theme of ['light', 'dark']) {
      const p = M.palette(theme, M.SEED), ink = M.outlineInk([l, c, h], theme);
      for (const g of P.GROUNDS) { const r = M.contrast(ink, p[g]); if (r < lowOut[0]) lowOut = [r, theme, g, l, c, h]; }
    }
  }
  check(on > 1500, `outline: only ${on} colors were checked`);
  check(lowOut[0] >= 4.5, `outline: the ink of an outline button in oklch(${lowOut.slice(3).map(x => +x.toFixed(2)).join(' ')}) is ${lowOut[0].toFixed(2)}:1 on --${lowOut[2]} in ${lowOut[1]}, under 4.5`);
  check(sn > 1500, `stages: only ${sn} seeds were checked`);
  check(lowInk[0] >= 4.5, `stages: the ink of a stage seeded oklch(${lowInk.slice(3).map(x => +x.toFixed(2)).join(' ')}) is ${lowInk[0].toFixed(2)}:1 on --${lowInk[2]} in ${lowInk[1]}, under 4.5`);
  // A product's own colors (D117). Whatever color a product names, anywhere in sRGB, black and
  // white included: its ink is text on core's page and every raised level, a label reads on
  // its solid fill, on its tint over the page and the first two raised levels its ink is text too,
  // and its solid fill is its fill but for a small step, and inside sRGB, near enough.
  {
    const low = { ink: [99], solid: [99], tint: [99] }, most = [0, 0];
    const gamma = x => x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055, lin = x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    const hexOf = c => [1, 3, 5].map(i => parseInt(M.hex(c).slice(i, i + 2), 16) / 255), lumOf = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    let n = 0;
    for (let l = 0; l <= 1.0001; l += 0.02) for (let c = 0; c <= 0.321; c += 0.04) for (let h = 0; h < 360; h += 10) {
      if (!inside([l, c, h])) continue;
      n++;
      const seed = JSON.parse(JSON.stringify(M.SEED)); seed.color.seeds['own-any'] = [l, c, h];
      for (const theme of ['light', 'dark']) {
        const p = M.palette(theme, seed), at = [theme, l, c, h], fill = hexOf(p['own-any']);
        for (const g of ['bg', 'bg-raised', 'bg-raised-2', 'bg-raised-3']) { const r = M.contrast(p['own-any-ink'], p[g]); if (r < low.ink[0]) low.ink = [r, g, ...at]; }
        for (const g of ['bg', 'bg-raised', 'bg-raised-2']) {
          const ground = hexOf(p[g]), a = lumOf(fill.map((x, i) => x * M.SEED.color.stage.tint + ground[i] * (1 - M.SEED.color.stage.tint))), b = lumOf(hexOf(p['own-any-ink']));
          const r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (r < low.tint[0]) low.tint = [r, g, ...at];
        }
        const r = M.contrast(p['own-any-solid-ink'], p['own-any-solid']); if (r < low.solid[0]) low.solid = [r, ...at];
        most[0] = Math.max(most[0], Math.abs(p['own-any-solid'][0] - p['own-any'][0])); most[1] = Math.max(most[1], over(p['own-any-solid']));
      }
    }
    check(n > 6500, `own colors: only ${n} were checked`);
    for (const k of Object.keys(low)) check(low[k][0] >= 4.5, `own colors: ${k} is ${low[k][0].toFixed(2)}:1 at ${low[k].slice(1).join(' ')}, under 4.5`);
    check(most[0] <= 0.0401 && most[1] < 0.1, `own colors: a solid fill is ${most[0].toFixed(3)} of lightness from its fill, and ${most[1].toFixed(3)} outside sRGB`);
    // The layer check finds each one a layer names, on the root and carried into each scope, and holds it.
    const own = (seeds, more = '') => `@layer trellis.product { :root[data-product="p"] { --seed-accent: oklch(.333 .063 134.2); ${seeds} } ${more} }`;
    const failsOf = css => P.validate(css, 'p').fails;
    const named = P.scopesOf(own('--seed-own-gold: #c09642; --seed-own-axis-2: oklch(.5 .1 285);', '[data-product="x"] { --seed-own-gold: #fff3c0; --seed-own-more: #000000; }'), 'p');
    check(P.ownOf(named[0][2]).join() === 'own-gold,own-axis-2' && P.ownOf(named[1][2]).join() === 'own-gold,own-axis-2,own-more', "product.js: a layer's own colors must be found, on the root and carried into a scope");
    check(M.hex(named[1][2].color.seeds['own-gold']) === '#fff3c0', "product.js: a scope's own color must win over the root's");
    check(failsOf(own('--seed-own-gold: #c09642; --seed-own-pale: #fffdf5; --seed-own-mid: oklch(.6 .27 330); --seed-own-deep: #000000;')).length === 0, 'product.js: any color may be named, a pale, a middling and a black one');
    const doctored = (f) => { const s = M.scope(M.SEED, { 'own-gold': '#c09642', 'own-mid': [0.6, 0.27, 330] }); f(s.color); return P.contrast('p', s).filter(x => x.includes('own-')); };
    check(doctored(() => {}).length === 0, 'product.js: own colors that hold must pass');
    check(doctored(c => { c.stage.ink = [0.7, 0.5]; }).some(x => /light: the ink of --seed-own-gold/.test(x)) && doctored(c => { c.stage.ink = [0.7, 0.5]; }).some(x => /dark: the ink of --seed-own-mid/.test(x)), "product.js: an own color's ink must be held to 4.5 in both themes");
    check(doctored(c => { c.own.solid = [0.58, 0.58]; }).some(x => /solid fill of --seed-own-mid/.test(x)), "product.js: the ink on an own color's solid fill must be held to 4.5");
    for (const [bad, why] of [['--seed-ownn-gold: #c09642;', 'a name that is not a seed'], ['--seed-own-gold: var(--seed-accent);', 'a name in place of a color'], ['--seed-own-gold: gold;', 'a color no check can read'],
      ['--seed-own-gold-ink: #000000;', "a role's name"], ['--seeded: #c09642;', 'a role'], ['--seed: #c09642;', "an element's choice"]])
      check(failsOf(own(bad)).length > 0, `product.js: ${bad} must be refused: ${why}`);
    // Nothing is declared for a product that names none: the roles live on the elements that ask.
    const blocks = [...core.matchAll(/([^{}]+)\{[^{}]*--seeded[a-z-]*\s*:/g)].map(m => m[1].trim());
    check(blocks.length === 2 && blocks.every(b => b === '.u-seed, .tag.cc-seed, .dot.cc-seed'), `core.css: --seeded must be declared on the elements that ask and nowhere else; found: ${blocks.join(' | ')}`);
    check(!/--seed\s*:/.test(core), 'core.css: --seed is an element\'s to set, and has no default');
  }
  // The palette's numbers (D117). A layer's number is read as it is written, its sign too, on the
  // root and on every scope; one under its floor, or that is no number, is refused by name.
  {
    const layer = (root, scope = '', selector = '[data-product="x"]') => `@layer trellis.product { :root[data-product="p"] { --seed-accent: oklch(.553 .166 258.4); ${root} } ${scope && `${selector} { ${scope} }`} }`;
    const colorOf = (css, i = 0) => P.scopesOf(css, 'p')[i][2].color, failsOf = css => P.validate(css, 'p').fails;
    for (const [k, name] of [['night-lift', 'nightLift'], ['day-depth', 'dayDepth'], ['color-lift', 'lift'], ['ink-flip', 'flip'], ['day-ink', 'dayInk'], ['night-ink', 'nightInk']]) for (const [v, n] of [['-.012', -0.012], ['-0.012', -0.012], ['+.02', 0.02], ['.15', 0.15], ['1e-2', 0.01]]) {
      check(colorOf(layer(`--${k}: ${v};`))[name] === n, `product.js: --${k}: ${v} on the root is read as ${colorOf(layer(`--${k}: ${v};`))[name]}`);
      check(colorOf(layer('', `--${k}: ${v};`), 1)[name] === n, `product.js: --${k}: ${v} on a scope is read as ${colorOf(layer('', `--${k}: ${v};`), 1)[name]}`);
      check(colorOf(layer(`--${k}: ${v};`, '--shape-card: var(--r-1);'), 1)[name] === n, `product.js: --${k}: ${v} on the root must carry into a scope`);
    }
    check(colorOf(layer('', '--night-lift: -.02;', '[data-product="x"][data-theme="dark"]'), 1).nightLift === -0.02, 'product.js: an always dark scope has its own --night-lift');
    for (const ok of ['--night-lift: -.012;', '--night-lift: -.025;', '--night-lift: .1;', '--day-depth: .019;', '--night-lift: -.012; --seed-ground: oklch(.55 .0025 70);'])
      check(failsOf(layer(ok)).length === 0, `product.js: ${ok} must pass; it says ${failsOf(layer(ok))[0]}`);
    for (const [bad, says] of [['--night-lift: -.026;', /--night-lift is -0.026, under its floor of -0.025/], ['--day-depth: -.001;', /--day-depth is -0.001, under its floor of 0/], ['--color-lift: -.1;', /--color-lift is -0.1, under its floor of 0/],
      ['--night-lift: calc(0 - .012);', /--night-lift is "calc\(0 - .012\)": it must be a plain number/], ['--day-depth: 2%;', /--day-depth is "2%": it must be a plain number/],
      ['--night-lift: -.012; --seed-night: oklch(.55 .048 132);', /--bg, --bg-sunken are outside sRGB/]]) {
      check(failsOf(layer(bad)).some(x => says.test(x)), `product.js: ${bad} must be refused, saying so; it says ${failsOf(layer(bad))[0]}`);
      if (!/seed-night/.test(bad)) check(failsOf(layer('', bad)).some(x => says.test(x)), `product.js: ${bad} on a scope must be refused, saying so; it says ${failsOf(layer('', bad))[0]}`);
    }
    // Why -.025: down to it every floor holds on core's grounds, and the ladder is in order, no step
    // under three quarters of core's own least (6 of 255 at its night), whatever hue the grounds have; and the next step down
    // is where core's own tertiary ink stops.
    const gray = c => { const y = M.contrast(c, [0, 0, 0]) * 0.05 - 0.05; return 255 * (y <= 0.0031308 ? 12.92 * y : 1.055 * y ** (1 / 2.4) - 0.055); };
    let least = [99];
    for (const lift of [-0.025, -0.012]) for (let c = 0; c <= 0.0501; c += 0.005) for (let h = 0; h < 360; h += 15) {
      const s = M.scope(M.SEED, { night: [0.55, c, h] }); s.color.nightLift = lift;
      const p = M.palette('dark', s), up = ['bg-sunken', 'bg', 'bg-raised', 'bg-raised-2', 'bg-raised-3'];
      if (!up.every(k => M.inGamut(p[k]))) continue;
      for (let i = 1; i < up.length; i++) { const d = gray(p[up[i]]) - gray(p[up[i - 1]]); if (d < least[0]) least = [d, up[i], lift, c, h]; }
    }
    check(least[0] >= 4.5, `night: at a lift of ${least[2]} --${least[1]} is ${least[0].toFixed(1)} of 255 over the ground under it`);
    const at = lift => { const s = M.scope(M.SEED); s.color.nightLift = lift; const p = M.palette('dark', s); return M.contrast(p['text-tertiary'], p['bg-raised-3']); };
    check(at(-0.025) >= 4.5 && at(-0.032) < 4.5, `night: tertiary ink on the third raised ground is ${at(-0.025).toFixed(2)}:1 at -.025 and ${at(-0.032).toFixed(2)}:1 at -.032`);
    // How light text is, by day and at night (D125). A layer that leaves the two knobs has core's
    // inks to the last digit, and so does one that sets them to core's own.
    const INKS = ['text', 'text-secondary', 'text-tertiary', 'text-faint'], N = M.SEED.color.neutrals;
    const inked = (day, night, more = {}) => { const s = M.scope(M.SEED); if (day != null) s.color.dayInk = day; if (night != null) s.color.nightInk = night; Object.assign(s.color, more); return s; };
    check(M.SEED.color.dayInk === undefined && M.SEED.color.nightInk === undefined, 'math.js: the seed leaves dayInk and nightInk unset, so text\'s lightness lives once, in neutrals.text');
    for (const theme of ['light', 'dark'])
      check(JSON.stringify(M.palette(theme, inked(N.text[0], N.text[1]))) === JSON.stringify(M.palette(theme, M.SEED)), `ink: at core's own lightness, ${theme}, the palette must be core's to the last digit`);
    check(decl(core).some(([k, v]) => k === '--day-ink' && +v === N.text[0]) && decl(core).some(([k, v]) => k === '--night-ink' && +v === N.text[1]), 'core.css: --day-ink and --night-ink must default to the ladder\'s text');
    // Text is the knob. A stronger ink takes each quieter one with it by its share: by day the
    // same share of the way from text to white, at night the same share of text.
    for (const day of [0, 0.1, 0.15, 0.2]) {
      const p = M.palette('light', inked(day));
      check(Math.abs(p.text[0] - day) < 1e-12, `ink: --day-ink ${day} gives text ${p.text[0]}`);
      for (const k of INKS.slice(1)) check(Math.abs((1 - p[k][0]) / (1 - p.text[0]) - (1 - N[k][0]) / (1 - N.text[0])) < 1e-12, `ink: at --day-ink ${day}, --${k} is ${p[k][0]}, not its share of the way from text to white`);
      check(INKS.every((k, i) => !i || p[k][0] > p[INKS[i - 1]][0]), `ink: at --day-ink ${day} the four inks are out of order`);
      check(JSON.stringify(M.palette('dark', inked(day))) === JSON.stringify(M.palette('dark', M.SEED)), `ink: --day-ink ${day} moved a color at night`);
    }
    for (const night of [0.98, 1]) {
      const p = M.palette('dark', inked(null, night));
      check(Math.abs(p.text[0] - night) < 1e-12, `ink: --night-ink ${night} gives text ${p.text[0]}`);
      for (const k of INKS.slice(1)) check(Math.abs(p[k][0] / p.text[0] - N[k][1] / N.text[1]) < 1e-12, `ink: at --night-ink ${night}, --${k} is ${p[k][0]}, not its share of text`);
      check(JSON.stringify(M.palette('light', inked(null, night))) === JSON.stringify(M.palette('light', M.SEED)), `ink: --night-ink ${night} moved a color by day`);
    }
    // A softer ink leaves the quieter ones where they are, and stops at the second.
    for (const [day, night] of [[0.3, 0.9], [N['text-secondary'][0], N['text-secondary'][1]]]) for (const [theme, i, t] of [['light', 0, day], ['dark', 1, night]]) {
      const p = M.palette(theme, inked(day, night));
      check(Math.abs(p.text[0] - t) < 1e-12 && INKS.slice(1).every(k => p[k][0] === N[k][i]), `ink: a softer ink, ${t} in ${theme}, must move text alone; the inks are ${INKS.map(k => p[k][0]).join(', ')}`);
    }
    // Only an ink is moved: no ground, edge or hue.
    for (const theme of ['light', 'dark']) { const p = M.palette(theme, inked(0.15, 1)), q = M.palette(theme, M.SEED);
      check(Object.keys(q).every(k => INKS.includes(k) || JSON.stringify(p[k]) === JSON.stringify(q[k])), `ink: the knobs moved something that is not an ink, ${theme}`); }
    // The paper's depth and the night's lift still act on the ink the knob gives (D97, D98).
    check(Math.abs(M.palette('light', inked(0.15, null, { dayDepth: 0.02 })).text[0] - 0.15 * (1 - 0.06)) < 1e-12, 'ink: --day-depth must darken the ink --day-ink gives, three times as fast');
    check(Math.abs(M.palette('dark', inked(null, 0.9, { nightLift: 0.1 })).text[0] - (0.9 + 0.1 * 0.3)) < 1e-12, 'ink: --night-lift must lift the ink --night-ink gives toward white, three times as fast');
    for (const ok of ['--day-ink: 0;', '--day-ink: .15;', '--day-ink: .3;', '--day-ink: .397;', '--night-ink: 1;', '--night-ink: .93;', '--night-ink: .823;', '--day-ink: .3; --day-depth: .019;', '--night-ink: .9; --night-lift: -.025;', '--day-ink: .15; --night-ink: 1; --seed-ink: oklch(.55 .06 134.5);'])
      check(failsOf(layer(ok)).length === 0, `product.js: ${ok} must pass; it says ${failsOf(layer(ok))[0]}`);
    for (const [bad, says] of [['--day-ink: -.01;', /--day-ink is -0.01, under its floor of 0/], ['--day-ink: .398;', /--day-ink is 0.398, over its ceiling of 0.397/],
      ['--night-ink: .82;', /--night-ink is 0.82, under its floor of 0.823/], ['--night-ink: 1.01;', /--night-ink is 1.01, over its ceiling of 1/],
      ['--day-ink: 15%;', /--day-ink is "15%": it must be a plain number/], ['--night-ink: var(--day-ink);', /--night-ink is "var\(--day-ink\)": it must be a plain number/]]) {
      check(failsOf(layer(bad)).some(x => says.test(x)), `product.js: ${bad} must be refused, saying so; it says ${failsOf(layer(bad))[0]}`);
      check(failsOf(layer('', bad)).some(x => says.test(x)), `product.js: ${bad} on a scope must be refused, saying so; it says ${failsOf(layer('', bad))[0]}`);
    }
    // Inside its limits an ink knob breaks no floor that held without it: a stronger ink reads
    // better on every ground, and a softer one stops at the second ink, which has text's own
    // floors. So the limits are the whole of the knob's check. Shown on core and on every layer
    // and scope the contract holds, at both ends and between; the check reads the knob, so
    // past the limits it fails by name (above), and a layer that fails without it still does.
    for (const [f, label, seed, themes] of layersToCheck) {
      if (P.contrast(label, seed, themes).length) continue;
      for (const [day, night] of [[0, 1], [0.1, 0.98], [0.15, 1], [0.3, 0.9], [N['text-secondary'][0], N['text-secondary'][1]]]) {
        const s = JSON.parse(JSON.stringify(seed)); s.color.dayInk = day; s.color.nightInk = night;
        const broke = P.contrast(label, s, themes);
        check(broke.length === 0, `ink: ${label} holds its floors, and with --day-ink ${day} and --night-ink ${night} it says ${broke[0]}`);
      }
    }
    {
      const s = M.scope(M.SEED); s.color.dayInk = 0.6;
      check(P.contrast('p', s).some(x => /--day-ink is 0.6, over its ceiling/.test(x)) && M.contrast(M.palette('light', s).text, M.palette('light', s)['bg-sunken']) < 4.5, 'ink: past its ceiling an ink is refused by name, and the palette the check reads has it under its floor');
    }
  }
  check(far[0] < 0.1, `stages: a stage seeded oklch(${far.slice(2).map(x => +x.toFixed(2)).join(' ')}) leaves sRGB by ${far[0].toFixed(3)} in ${far[1]}`);
}
for (const [k, name] of [['lineH1', '--lh-h1'], ['lineHeadingStep', '--lh-h-step'], ['lineBody', '--lh-body'], ['lineParagraphStep', '--lh-p-step'], ['lineLabel', '--lh-label'], ['afterH1', '--mb-h1'], ['afterHeadingStep', '--mb-h-step']])
  check(parseFloat(coreDefaults.get(name)) === M.SEED.type[k], `math.js's ${k} is ${M.SEED.type[k]}; core's ${name} is ${coreDefaults.get(name)}`);
// The worked examples in the README, which a native screen must reproduce.
const fitAt = (width, dial) => M.fit({ width, target: M.cellTarget({ width, dial }), dpr: 3 });
for (const [width, dial, cells, cell, gutter] of [[393, 1, 40, 9.8125, 2], [440, 1, 44, 9.96875, 2], [375, 1, 38, 9.84375, 3], [852, 1, 74, 11.5, 3], [393, 14 / 12, 34, 11.53125, 3]]) {
  const f = fitAt(width, dial);
  check(f.cells === cells && f.cell === cell && f.gutterCells === gutter && Number.isInteger(f.modules), `math.js: a ${width}pt screen should fit ${cells} cells of ${cell} with a ${gutter}-cell gutter; got ${f.cells}, ${f.cell}, ${f.gutterCells}`);
}
check(M.gutterCells(40) === 2 && M.gutterCells(42) === 3 && M.gutterCells(40, 5) === 6, 'math.js: the gutter parity rule is off');
check(M.wholeCell(M.cellTarget({ width: 1440 })) === 12 && M.wideFrame({ width: 1440, cell: 12 }).frameCells === 100, 'math.js: a 1440pt screen should hold a 100-cell frame of 12pt cells');

// The runtime on a server.
try {
  require('../settle.js');
  delete require.cache[require.resolve('../settle.js')];
  require('../settle.js');
} catch (e) { fails.push('settle.js throws on a server: ' + e.message); }

console.log(`contract: ${classes.size} classes, ${named.size} named variables, ${knobs.size} knobs, ${new Set(layers).size} layers checked · ${fails.length ? fails.length + ' FAILED' : 'ok'}`);
fails.forEach(f => console.log('  ' + f));
process.exit(fails.length ? 1 : 0);

// Trellis · core.css through Lightning CSS
// Next.js, Vite and Parcel run an app's CSS through Lightning CSS, and it is
// stricter than a browser: a browser drops a rule it can't read, Lightning CSS
// stops the build. D134 shipped `::picker(select):popover-open`, a pseudo-class
// after a pseudo-element, which every browser that has the picker reads and
// Lightning CSS refuses, so every Next app that loaded core.css returned a 500.
// This parses core.css, the template and every example layer the way a bundler
// does, with error recovery off, and fails on the first thing it refuses. It
// also holds that nothing Trellis needs is lost on the way: the order of the
// layers, and a few features a bundler could drop or rewrite.
// Usage: node tests/lightning.js      (LIGHTNINGCSS=module path if it isn't resolvable)
// Exits 1 if anything is refused. Exits 0 with a note when the module is not
// installed, unless LIGHTNINGCSS_REQUIRED is set, as CI sets it.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
let lightning;
try { lightning = require(process.env.LIGHTNINGCSS || 'lightningcss'); } catch (e) {
  if (process.env.LIGHTNINGCSS_REQUIRED) { console.error('lightning: the lightningcss module is not installed (' + e.message.split('\n')[0] + ')'); process.exit(1); }
  console.log('lightning: skipped, the lightningcss module is not installed (set LIGHTNINGCSS to its path)');
  process.exit(0);
}
const files = ['core.css', 'product.template.css', ...fs.readdirSync(path.join(root, 'examples')).filter(f => f.endsWith('.css')).map(f => 'examples/' + f)];
const fails = [];
let out = '';
for (const file of files) {
  const code = fs.readFileSync(path.join(root, file));
  for (const minify of [false, true]) {
    try {
      const r = lightning.transform({ filename: file, code, minify, errorRecovery: false });
      if (r.warnings && r.warnings.length) fails.push(...r.warnings.map(w => `${file}${minify ? ', minified' : ''}: ${w.message} (line ${w.loc && w.loc.line})`));
      if (file === 'core.css' && !minify) out = r.code.toString();
    } catch (e) {
      const at = e.loc ? `:${e.loc.line}:${e.loc.column}` : '';
      const line = e.loc ? String(code).split('\n')[e.loc.line - 1].trim().slice(0, 160) : '';
      fails.push(`${file}${at}${minify ? ', minified' : ''}: ${e.message}${line ? '\n    ' + line : ''}`);
    }
  }
}
// What must come out the other side.
if (out) {
  const keep = [
    ['calc-size(), which rounds text to whole cells', /calc-size\(fit-content/],
    ['text-box trimming', /text-box:\s*trim-both cap alphabetic/],
    ['the customizable select', /appearance:\s*base-select/],
    ['the select\'s picker', /::picker\(select\)/],
    ['a registered property', /@property --state-act/],
  ];
  for (const [what, re] of keep) if (!re.test(out)) fails.push(`core.css: ${what} did not come through Lightning CSS`);
  // The order of the layers. Lightning CSS writes the statement out as the
  // layers in their order, an empty one where core has nothing in it (the
  // product's); what matters is that the order a browser reads is the one the
  // statement gave, so a product layer loaded later still sits under utilities.
  const want = ['reset', 'tokens', 'theme', 'base', 'layout', 'primitives', 'product', 'utilities'].map(n => 'trellis.' + n), seen = [];
  for (const m of out.matchAll(/@layer\s+([^{;]+)[{;]/g)) for (const n of m[1].split(',').map(x => x.trim())) if (!seen.includes(n)) seen.push(n);
  if (seen.join(' ') !== want.join(' ')) fails.push(`core.css: through Lightning CSS the layers come in the order ${seen.join(', ')}`);
}
console.log(`lightning: ${files.length} files parsed as a bundler parses them, plain and minified · ${fails.length ? fails.length + ' FAILED' : 'ok'}`);
fails.forEach(f => console.log('  ' + f));
process.exit(fails.length ? 1 : 0);

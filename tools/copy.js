#!/usr/bin/env node
/* Trellis · copy · the package's files, for a page with no bundler.
   A page that can't import from node_modules loads Trellis from a folder of its
   own. This writes that folder from the installed package, so the version still
   comes from package.json, as in an app with a bundler.

   trellis-copy <folder>                 core.css, settle.js and SOURCE.txt
   trellis-copy <folder> float.js ...    and those too: float.js, presets.js,
                                         math.js, tokens.json, product.template.css
   trellis-copy <folder> --check         write nothing; exit 1 if the folder isn't
                                         what the installed package would write

   SOURCE.txt lists the files, so a later copy or check needs only the folder.
   Commit the folder: the page runs where npm doesn't. Line endings don't count
   as a difference, since git may change them on Windows. */
'use strict';
const fs = require('fs');
const path = require('path');

const ALWAYS = ['core.css', 'settle.js'];
const MORE = ['float.js', 'presets.js', 'math.js', 'tokens.json', 'product.template.css'];
const pkg = path.join(__dirname, '..');
const args = process.argv.slice(2);
const check = args.includes('--check');
const [dir, ...named] = args.filter((a) => a !== '--check');
const unknown = named.filter((f) => !MORE.includes(f) && !ALWAYS.includes(f));
if (!dir || dir.startsWith('-') || unknown.length) {
  if (unknown.length) console.error(`trellis-copy doesn't know ${unknown.join(', ')}`);
  console.error(`usage: trellis-copy <folder> [${MORE.join('] [')}] [--check]`);
  process.exit(2);
}
if (path.resolve(dir) === path.resolve(pkg)) {
  console.error('that folder is the package itself');
  process.exit(2);
}

const read = (f) => { try { return fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'); } catch (e) { return null; } };
const listed = (read(path.join(dir, 'SOURCE.txt')) || '').split('\n').filter((l) => MORE.includes(l));
const files = [...ALWAYS, ...MORE.filter((f) => named.includes(f) || listed.includes(f))];
const { version } = JSON.parse(read(path.join(pkg, 'package.json')));
const want = files.map((f) => [f, read(path.join(pkg, f))]);
want.push(['SOURCE.txt', `Trellis ${version}, written by trellis-copy from the installed package.\nDon't edit these files: change the version in package.json, install, and copy again.\n${files.join('\n')}\n`]);

if (check) {
  const off = want.filter(([f, text]) => read(path.join(dir, f)) !== text).map(([f]) => f);
  if (off.length) {
    console.error(`${dir} is not the installed Trellis ${version}: ${off.join(', ')}. Run trellis-copy ${dir}`);
    process.exit(1);
  }
  console.log(`${dir} is Trellis ${version} · ok`);
} else {
  fs.mkdirSync(dir, { recursive: true });
  for (const [f, text] of want) fs.writeFileSync(path.join(dir, f), text);
  console.log(`Trellis ${version} in ${dir}: ${files.join(', ')}`);
}

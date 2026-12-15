/* Trellis specimen: controls, live readouts, drawings, the Measure overlay. */
(function () {
  'use strict';

  var root = document.documentElement;
  var page = document.getElementById('top');
  var KEY = 'trellis';
  var SVGNS = 'http://www.w3.org/2000/svg';

  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  var state = {
    theme: new URLSearchParams(location.search).get('theme') || saved.theme || 'auto',
    // The reader's dial: 12 is 100% of the target (10px on a phone, 12px wide).
    // A new key, so a size saved under the old meaning can't shrink the cell.
    dial: saved.dial || 12,
    // The grid: lines, dots at the crossings, or off. Dots unless chosen.
    grid: saved.grid === false || saved.grid === 'off' ? 'off' : saved.grid === 'lines' ? 'lines' : 'dots',
    measure: !!saved.measure,
    outset: saved.outset !== false,   // surfaces step out by default
    fit: saved.fit || 'auto',
    css: !!saved.css,
    math: !!saved.math,
    file: saved.file || 'core.css'
  };

  if (state.theme !== 'light' && state.theme !== 'dark') state.theme = 'auto';

  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  function resolvedTheme() {
    if (state.theme === 'auto') return darkQuery.matches ? 'dark' : 'light';
    return state.theme;
  }

  function unitPx() { return window.Trellis && Trellis.cell ? Trellis.cell() : parseFloat(getComputedStyle(root).getPropertyValue('--u-px')) || 12; }
  // --cells is an unregistered expression, so count the frame instead.
  function cells() { return fitted() ? Math.round(page.getBoundingClientRect().width / unitPx()) : 0; }
  function gutterCells() { return Math.round(parseFloat(getComputedStyle(page).paddingLeft) / unitPx()); }

  // Fit: the same condition as core.css. settle.js passes the real width and
  // the exact device pixel ratio.
  var touchQuery = window.matchMedia('(pointer: coarse) and (min-resolution: 1.5dppx)');
  var canFit = window.CSS && CSS.supports('width', 'calc(100vw / 1px * 1px)');
  function fitted() { return canFit && (state.fit === 'on' || (state.fit === 'auto' && touchQuery.matches)); }

  // ---- Controls ----------------------------------------------------------
  var GRID_NAMES = { lines: 'Grid', dots: 'Dots', off: 'No grid' };
  var GRID_NEXT = { lines: 'dots', dots: 'off', off: 'lines' };
  function apply() {
    if (state.theme === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', resolvedTheme());
    // The band in the other scheme: a scope with data-theme, the one the page isn't in.
    document.querySelectorAll('[data-scheme-opposite]').forEach(function (b) { b.setAttribute('data-theme', resolvedTheme() === 'dark' ? 'light' : 'dark'); });
    if (state.grid === 'off') root.removeAttribute('data-grid'); else root.setAttribute('data-grid', state.grid);
    root.toggleAttribute('data-measure', state.measure);
    root.toggleAttribute('data-no-outset', !state.outset);
    root.toggleAttribute('data-css', state.css);
    root.toggleAttribute('data-math', state.math);
    codePanel.hidden = !state.css;
    if (state.css) showFile(state.file);
    root.style.setProperty('--u-scale', String(state.dial / 12));
    if (state.fit === 'auto') root.removeAttribute('data-unit-fit');
    else root.setAttribute('data-unit-fit', state.fit);
    window.Trellis.fit();

    document.querySelectorAll('[data-set]').forEach(function (b) {
      var k = b.dataset.set, v = b.dataset.value, on;
      if (k === 'theme') on = state.theme === 'auto' ? v === 'auto' : v === resolvedTheme();
      else on = state[k] === v;
      b.setAttribute('aria-pressed', String(on));
    });
    document.querySelectorAll('[data-toggle]').forEach(function (b) {
      var k = b.dataset.toggle;
      // The grid has three states and names the one it's in; the rest are switches.
      var on = k === 'grid' ? state.grid !== 'off' : !!state[k];
      b.toggleAttribute('data-on', on);
      if (k === 'grid') {
        b.querySelector('.button-label').textContent = GRID_NAMES[state.grid];
        b.setAttribute('aria-label', 'Grid: ' + GRID_NAMES[state.grid]);
        return;
      }
      if (b.getAttribute('role') === 'switch') { b.setAttribute('aria-checked', String(on)); return; }
      b.setAttribute('aria-pressed', String(!!state[k]));
    });
    save();
    schedule();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-set], [data-toggle], [data-step]');
    if (!b) return;
    if (b.dataset.set) state[b.dataset.set] = b.dataset.value;
    if (b.dataset.toggle === 'grid') state.grid = GRID_NEXT[state.grid];
    else if (b.dataset.toggle) state[b.dataset.toggle] = !state[b.dataset.toggle];
    // A fitted unit is fractional anyway, so its target moves by 1px; a whole unit stays even.
    if (b.dataset.step) state.dial = Math.min(18, Math.max(9, state.dial + Number(b.dataset.step) * (fitted() ? 1 : 2)));
    if (!fitted() && state.dial % 2) state.dial += 1;
    apply();
  });
  darkQuery.addEventListener('change', function () { if (state.theme === 'auto') apply(); });
  touchQuery.addEventListener('change', apply);

  // Modals: open and close on the native dialog. A click on the backdrop is
  // settle.js's: it closes only when the press began there too.
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open-modal]');
    if (o) {
      var d = document.getElementById(o.dataset.openModal);
      // The tray demo is one dialog: the button names its side.
      if (o.dataset.traySide) { d.classList.remove('cc-left', 'cc-right', 'cc-top', 'cc-bottom'); d.classList.add(o.dataset.traySide); }
      d.showModal();
      return;
    }
    var dlg = e.target.closest('dialog.modal');
    if (dlg && e.target.closest('[data-close-modal]')) dlg.close();
  });
  // Prose: the same post as the Markdown it could have come from. Written
  // from the post itself, so the two never disagree. The paste at the end has
  // no Markdown of its own: only its words survive, which is the point.
  var NL2 = '\n\n';
  function md(node, depth) {
    var out = '';
    node.childNodes.forEach(function (n) {
      if (n.nodeType === 3) { out += n.textContent.replace(/\s+/g, ' '); return; }
      if (n.nodeType !== 1) return;
      var t = n.tagName.toLowerCase(), inner = function () { return md(n, depth).trim(); };
      if (/^h[1-6]$/.test(t)) out += NL2 + '######'.slice(0, +t[1]) + ' ' + inner() + NL2;
      else if (t === 'p' || t === 'div' || t === 'figcaption' || t === 'summary') { var x = inner(); if (x && x !== ' ') out += NL2 + x + NL2; }
      else if (t === 'ul' || t === 'ol') {
        var i = 0, pad = '  '.repeat(depth);
        out += '\n';
        n.querySelectorAll(':scope > li').forEach(function (li) {
          i++;
          out += '\n' + pad + (t === 'ol' ? i + '. ' : '- ') + md(li, depth + 1).trim().replace(/\n\n+/g, '\n');
        });
        out += NL2;
      }
      else if (t === 'blockquote') out += NL2 + inner().split(/\n+/).map(function (l) { return '> ' + l; }).join('\n>\n') + NL2;
      else if (t === 'pre') out += NL2 + '```\n' + n.textContent.replace(/\n$/, '') + '\n```' + NL2;
      else if (t === 'hr') out += NL2 + '---' + NL2;
      else if (t === 'img') out += '![' + (n.getAttribute('alt') || '') + '](' + n.getAttribute('src') + ')';
      else if (t === 'figure') out += NL2 + inner().replace(/\n\n+/g, '\n') + NL2;
      else if (t === 'iframe') out += NL2 + '<iframe src="' + n.getAttribute('src') + '"></iframe>' + NL2;
      else if (t === 'table') {
        var rows = Array.prototype.map.call(n.querySelectorAll('tr'), function (tr) {
          return '| ' + Array.prototype.map.call(tr.children, function (c) { return md(c, depth).trim(); }).join(' | ') + ' |';
        });
        if (rows.length) rows.splice(1, 0, rows[0].replace(/[^|]+/g, ' --- '));
        out += NL2 + rows.join('\n') + NL2;
      }
      else if (t === 'dl') out += NL2 + inner() + NL2;
      else if (t === 'dt') out += '\n**' + inner() + '**';
      else if (t === 'dd') out += '\n: ' + inner() + '\n';
      else if (t === 'details') out += NL2 + '<details>' + inner() + '\n</details>' + NL2;
      else if (t === 'em' || t === 'i' || t === 'cite') out += '_' + inner() + '_';
      else if (t === 'strong' || t === 'b') out += '**' + inner() + '**';
      else if (t === 'code' || t === 'kbd') out += '`' + n.textContent + '`';
      else if (t === 'a') out += '[' + inner() + '](' + n.getAttribute('href') + ')';
      else if (t === 'br') out += '  \n';
      else out += md(n, depth);
    });
    return out;
  }
  var proseBtn = document.querySelector('[data-prose-view]');
  if (proseBtn) proseBtn.addEventListener('click', function () {
    var post = document.getElementById('prose-post'), src = document.getElementById('prose-md');
    var showMd = proseBtn.getAttribute('aria-pressed') !== 'true';
    if (showMd && !src.textContent) src.textContent = md(post, 0).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, NL2).trim() + '\n';
    post.hidden = showMd; src.hidden = !showMd;
    proseBtn.setAttribute('aria-pressed', String(showMd));
    proseBtn.querySelector('.button-label').textContent = showMd ? 'Show the post' : 'Show the Markdown';
    schedule();
  });

  // Tabs: the selected state is all a tab has.
  document.querySelectorAll('.tabs').forEach(function (list) {
    list.addEventListener('click', function (e) {
      var t = e.target.closest('.tab'); if (!t) return;
      list.querySelectorAll('.tab').forEach(function (x) { x.setAttribute('aria-selected', String(x === t)); });
    });
  });

  // The demo's mixed checkbox: indeterminate is a property, not an attribute.
  document.querySelectorAll('[data-demo-mixed]').forEach(function (b) { b.indeterminate = true; });
  // Demo switches turn on and off.
  document.addEventListener('click', function (e) {
    var s = e.target.closest('[data-demo-switch]');
    if (s && s.getAttribute('aria-disabled') !== 'true') s.setAttribute('aria-checked', String(s.getAttribute('aria-checked') !== 'true'));
  });
  // Reactions toggle; the composer sends on Enter (Shift+Enter is a new line) and empties.
  document.addEventListener('click', function (e) {
    var r = e.target.closest('button.chat-reaction');
    if (r) r.setAttribute('aria-pressed', String(r.getAttribute('aria-pressed') !== 'true'));
  });
  // A field's own button: clear a search, show a password.
  document.addEventListener('click', function (e) {
    var clear = e.target.closest('[data-demo-clear]'), show = e.target.closest('[data-demo-show]'), b = clear || show;
    if (!b) return;
    var input = b.closest('.input').querySelector('.input-control');
    if (clear) { input.value = ''; input.focus(); }
    else { var on = input.type === 'password'; input.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', String(on)); }
  });
  document.querySelectorAll('[data-demo-composer]').forEach(function (form) {
    var input = form.querySelector('.composer-input');
    form.addEventListener('submit', function (e) { e.preventDefault(); input.value = ''; if (window.Trellis && Trellis.composer) Trellis.composer(input); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  });
  // Filter tags toggle
  var filters = document.getElementById('filter-tags');
  if (filters) filters.addEventListener('click', function (e) {
    var t = e.target.closest('button.tag');
    if (t) t.setAttribute('aria-pressed', String(t.getAttribute('aria-pressed') !== 'true'));
  });

  // Fill the scroll panes with real-looking rows
  var rows = ['Seed library', 'Food systems', 'Regenerative finance', 'Facilitation', 'Permaculture',
    'Pattern design', 'Community land trusts', 'Mutual aid', 'Bioregional mapping', 'Soil health',
    'Restorative justice', 'Cooperative housing', 'Commons governance', 'Seed libraries'];
  document.querySelectorAll('[data-fill-list]').forEach(function (list) {
    rows.forEach(function (r, i) {
      var p = document.createElement('p');
      p.className = 't-sm';
      p.textContent = r + (i % 3 === 0 ? ' · 12 members' : '');
      list.appendChild(p);
    });
  });

  // ---- Live readouts -----------------------------------------------------
  function px(v) { return Math.round(v * 10) / 10; }
  function px2(v) { return Math.round(v * 100) / 100; }
  function readouts() {
    var u = unitPx(), n = cells();
    document.getElementById('unit-value').textContent = px2(u) + 'px';
    var g = gutterCells();
    var frameCells = Math.round(page.getBoundingClientRect().width / u);
    document.getElementById('seed-u-note').textContent = n
      ? n + ' cells span this screen exactly: ' + ((n - 2 * g) / 4) + ' modules of 4 between ' + g + '-cell gutters.'
      : frameCells + ' cells across this frame: ' + ((frameCells - 2 * g) / 4) + ' modules of 4 between ' + g + '-cell gutters.';

    // The descender of the g, measured in the face that draws it.
    var ew = document.querySelector('.edge-word');
    if (ew) {
      var ecs = getComputedStyle(ew), mc = document.createElement('canvas').getContext('2d');
      mc.font = ecs.fontWeight + ' ' + ecs.fontSize + ' ' + ecs.fontFamily;
      var dsc = mc.measureText('g').actualBoundingBoxDescent;
      if (dsc > 0) ew.style.setProperty('--desc', dsc.toFixed(2) + 'px');
    }
    // Every row is read, then every row written: a write between two reads
    // would make the browser restyle the page for the second.
    var sizes = {};
    var typeRows = [].map.call(document.querySelectorAll('.type-row'), function (row) {
      var s = row.querySelector('.type-sample'), cs = getComputedStyle(s);
      return { row: row, s: s, fs: parseFloat(cs.fontSize), lh: parseFloat(cs.lineHeight), pad: parseFloat(cs.paddingTop) || 0 };
    });
    typeRows.forEach(function (t) {
      // The label's capitals meet the sample's: a headline's capitals sit
      // its settling pad below its box top; text hangs from its box top.
      t.row.style.setProperty('--cap-offset', t.pad + 'px');
      var bar = t.row.querySelector('.type-bar');
      if (bar) bar.style.setProperty('--w', t.fs.toFixed(2) + 'px');
      var role = (t.s.className.match(/t-(h\d|xl|lg|body|sm|xs|label|eyebrow)/) || [])[1];
      sizes[role] = t.fs;
      var out = t.row.querySelector('[data-readout]'), text = px(t.fs) + ' / ' + px(t.lh) + 'px';
      if (out.textContent !== text) out.textContent = text;
    });
    if (sizes.h1 && sizes.h2) {
      var rcs = getComputedStyle(root);
      var narrow = +parseFloat(rcs.getPropertyValue('--rh-min')).toFixed(3), wide = +parseFloat(rcs.getPropertyValue('--rh-max')).toFixed(3);
      document.getElementById('seed-r-note').textContent = 'On this page H1 is ' + (sizes.h1 / sizes.h2).toFixed(3) + ' times H2: the ratio goes from ' + narrow + ' in a narrow space to ' + wide + ' in a wide one.';
    }
    document.querySelectorAll('[data-ctx-readout]').forEach(function (o) {
      var h = o.closest('.card').querySelector('.t-h3');
      o.textContent = 'Heading: ' + px(parseFloat(getComputedStyle(h).fontSize)) + 'px.';
    });
    document.querySelectorAll('[data-px]').forEach(function (el) {
      el.setAttribute('title', Math.max(1, Math.round(u * Number(el.dataset.px))) + 'px');
    });
  }

  // ---- Avatar anatomy, drawn from the live tokens -------------------------
  function el(name, attrs, parent) {
    var n = document.createElementNS(SVGNS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function spreads(node) {
    var m = getComputedStyle(node).boxShadow.match(/(-?[\d.]+)px(?=\s*(,|$))/g) || [];
    return m.map(function (s) { return parseFloat(s); });
  }
  function anatomy() {
    var svg = document.getElementById('anatomy');
    if (!svg) return;
    var probe = document.querySelector('.avatar.cc-sm');
    var u = unitPx();
    var sp = probe ? spreads(probe) : [1, 3];
    var gap = sp[0] || 1, ring = (sp[1] || 3) - gap;
    var avail = svg.parentNode.clientWidth - 4 * u;
    // Wide: the notes sit to the right of the drawing. Narrow: they would
    // run off it, so the drawing takes the width and the notes go below it,
    // numbered.
    var narrow = avail < 7 * u * 5;
    var k = narrow ? Math.max(3, Math.min(8, Math.floor(avail / (4 * u)))) : Math.max(3, Math.min(8, Math.floor(avail / (7 * u))));   // whole-number magnification
    var D = 4 * u * k, ROW = 40;
    var W = narrow ? D : 7 * u * k, H = narrow ? Math.ceil((D + 3 * ROW + 28) / u) * u : D;   // whole cells, so what follows stays on its line
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.innerHTML = '';
    var g = el('g', { 'class': 'an-grid' }, svg);
    for (var i = 0; i <= 7 * 2; i++) {
      var x = i * u * k / 2;
      el('line', { x1: x, y1: 0, x2: x, y2: H, 'class': i % 2 ? 'an-half' : (i % 4 ? 'an-cell' : 'an-cell2') }, g);
    }
    for (var j = 0; j <= 4 * 2; j++) {
      var y = j * u * k / 2;
      if (y > D) break;
      el('line', { x1: 0, y1: y, x2: W, y2: y, 'class': j % 2 ? 'an-half' : (j % 4 ? 'an-cell' : 'an-cell2') }, g);
    }
    var cx = 2 * u * k, cy = 2 * u * k, r = u * k;
    el('rect', { x: u * k, y: u * k, width: 2 * u * k, height: 2 * u * k, 'class': 'an-cells' }, svg);
    el('circle', { cx: cx, cy: cy, r: r + (gap + ring) * k, 'class': 'an-ring' }, svg);
    el('circle', { cx: cx, cy: cy, r: r + gap * k, 'class': 'an-gap' }, svg);
    el('circle', { cx: cx, cy: cy, r: r, 'class': 'an-photo' }, svg);
    var lx = 4 * u * k + u * k / 2, nth = 0;
    function note(y1, x1, title, sub) {
      if (narrow) {
        nth++;
        el('circle', { cx: x1, cy: y1, r: 8, 'class': 'an-dot' }, svg);
        var m = el('text', { x: x1, y: y1 + 4, 'class': 'an-num' }, svg); m.textContent = nth;
        var ry = D + 12 + (nth - 1) * ROW;
        el('circle', { cx: 8, cy: ry + 6, r: 8, 'class': 'an-dot' }, svg);
        var m2 = el('text', { x: 8, y: ry + 10, 'class': 'an-num' }, svg); m2.textContent = nth;
        var t2 = el('text', { x: 24, y: ry + 10, 'class': 'an-title' }, svg); t2.textContent = title;
        var s2 = el('text', { x: 24, y: ry + 28, 'class': 'an-sub' }, svg); s2.textContent = sub;
        return;
      }
      el('polyline', { points: x1 + ',' + y1 + ' ' + (lx - 8) + ',' + y1, 'class': 'an-lead' }, svg);
      el('circle', { cx: x1, cy: y1, r: 3, 'class': 'an-dot' }, svg);
      var t = el('text', { x: lx, y: y1 - 4, 'class': 'an-title' }, svg); t.textContent = title;
      var s = el('text', { x: lx, y: y1 + 16, 'class': 'an-sub' }, svg); s.textContent = sub;
    }
    var a = Math.PI / 4;
    note(cy - (r + (gap + ring / 2) * k) * Math.sin(a), cx + (r + (gap + ring / 2) * k) * Math.cos(a), 'ring · ' + ring + 'px', 'the person’s color');
    note(cy, cx + r + gap * k / 2, 'gap · ' + gap + 'px', 'the surface behind it');
    note(cy + r * 0.55, cx + r * 0.6, 'photo · 2u = ' + (2 * u) + 'px', 'whole cells, on the lines');
    var e = el('text', { x: narrow ? 0 : u * k, y: narrow ? H - 4 : H - u * k / 3, 'class': 'an-sub' }, svg);
    e.textContent = 'outer edge: ' + (gap + ring) + 'px past the cell line';
  }

  // ---- Organic: a constellation on the 2:1 isometric lattice -------------
  var NODES = [
    { id: 'a', kind: 'group', x: .2, y: .38, n: 4, label: 'Seed Library' },
    { id: 'b', kind: 'group', x: .55, y: .3, n: 3, label: 'Food Systems' },
    { id: 'c', kind: 'group', x: .8, y: .58, n: 4, label: 'Garden Stewards' },
    { id: 'd', kind: 'group', x: .42, y: .74, n: 3, label: 'Soil Health' },
    { id: 'p1', kind: 'person', x: .08, y: .16, hue: 30 }, { id: 'p2', kind: 'person', x: .3, y: .12, hue: 300 },
    { id: 'p3', kind: 'person', x: .36, y: .48, hue: 200 }, { id: 'p4', kind: 'person', x: .66, y: .1, hue: 120 },
    { id: 'p5', kind: 'person', x: .7, y: .44, hue: 15 }, { id: 'p6', kind: 'person', x: .94, y: .3, hue: 260 },
    { id: 'p7', kind: 'person', x: .62, y: .86, hue: 45 }, { id: 'p8', kind: 'person', x: .9, y: .84, hue: 340 },
    { id: 'p9', kind: 'person', x: .2, y: .82, hue: 170 }, { id: 'p10', kind: 'person', x: .08, y: .6, hue: 80 }
  ];
  var LINKS = [['p1', 'a'], ['p2', 'a'], ['p3', 'a', 2], ['p3', 'b'], ['p3', 'd'], ['p2', 'b'], ['p4', 'b'], ['p5', 'b'],
    ['p5', 'c', 2], ['p6', 'c'], ['p8', 'c'], ['p7', 'c'], ['p7', 'd'], ['p9', 'd'], ['p10', 'a'], ['p10', 'd']];

  function organic() {
    var svg = document.getElementById('organic-art');
    if (!svg) return;
    var u = unitPx();
    var W = Math.floor(svg.parentNode.clientWidth / u) * u;
    var H = 30 * u;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.innerHTML = '';
    var dx = 2 * u, dy = u, step = 2;            // lattice: rhombi 4u wide, 2u tall
    var lat = el('g', { 'class': 'org-lattice' }, svg);
    var span = Math.ceil((W / 2 + H) / (dy * step)) + 2;
    for (var c = -span; c <= span; c++) {
      var b = c * dy * step;                        // y-intercept on a 2u spacing
      el('line', { x1: 0, y1: b, x2: W, y2: b + W / 2, 'class': c % 2 ? '' : 'cc-strong' }, lat);
      el('line', { x1: 0, y1: b, x2: W, y2: b - W / 2, 'class': c % 2 ? '' : 'cc-strong' }, lat);
    }
    function snap(n) {                               // nearest lattice point: x on 2u, y on u, parity matched
      var i = Math.round((n.x * (W - 8 * u) + 4 * u) / (dx * step) * 2) / 2;
      var j = Math.round((n.y * (H - 8 * u) + 4 * u) / (dy * step));
      if ((i % 1) !== 0) j += .5;
      return { x: i * dx * step, y: j * dy * step };
    }
    var pos = {};
    NODES.forEach(function (n) { pos[n.id] = snap(n); });
    var links = el('g', { 'class': 'org-links' }, svg);
    LINKS.forEach(function (l) {
      var a = pos[l[0]], b = pos[l[1]];
      el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, 'class': l[2] ? 'cc-strong' : '' }, links);
    });
    var nodes = el('g', {}, svg);
    NODES.forEach(function (n) {
      var p = pos[n.id];
      if (n.kind === 'person') {
        var r = u;                                     // 2u photo
        el('circle', { cx: p.x, cy: p.y, r: r + 2, 'class': 'org-person-ring' }, nodes);
        el('circle', { cx: p.x, cy: p.y, r: r + 1, 'class': 'org-gap' }, nodes);
        var f = el('circle', { cx: p.x, cy: p.y, r: r, 'class': 'org-person' }, nodes);
        f.style.setProperty('--hue', n.hue);
      } else {
        var s = n.n * u, h = s / 2, rr = s / 4;
        el('rect', { x: p.x - h - 2, y: p.y - h - 2, width: s + 4, height: s + 4, rx: rr + 2, 'class': 'org-group-ring' }, nodes);
        el('rect', { x: p.x - h - 1, y: p.y - h - 1, width: s + 2, height: s + 2, rx: rr + 1, 'class': 'org-gap' }, nodes);
        el('rect', { x: p.x - h, y: p.y - h, width: s, height: s, rx: rr, 'class': 'org-group' }, nodes);
        var base = Math.ceil((p.y + h + 2 * u) / u) * u;   // the label stands on a cell line
        var t = el('text', { x: p.x, y: base, 'class': 'org-label', 'text-anchor': 'middle' }, nodes);
        t.textContent = n.label;
      }
    });
  }

  // ---- Anchored menu: float.js places it, follows its button and closes it ----
  var menu = document.getElementById('roles-menu');
  if (menu && typeof menu.showPopover === 'function' && window.Trellis && Trellis.float) {
    document.querySelectorAll('[data-roles]').forEach(function (b) {
      b.addEventListener('click', function () { Trellis.float.toggle(menu, b, { align: 'end' }); });
    });
  }

  // ---- Measure -----------------------------------------------------------
  var layer = document.getElementById('measure-layer');
  var inspector = document.getElementById('inspector');
  var TEXT_ROLE = /\bt-(h\d|xl|lg|body|sm|xs|label|eyebrow)\b/;
  var SKIP = 'svg *, .grid-layer, .measure-layer, .frame-intro, .hero-vines, br, b, em, i, code, a, .edge-line, .edge-line *, [data-fill-list] > p:nth-child(n+4)';

  function name(v, u) {
    v = Math.round(v * 100) / 100;
    if (Math.abs(v) < .5) return null;
    if (v === 1) return { t: 'line' };
    if (v === 2) return { t: '2px' };
    var q = v / u;
    var map = { .25: '¼u', .5: '½u', .75: '¾u', 1: 'u', 1.5: '1½u', 2.5: '2½u', 3.5: '3½u' };
    for (var key in map) if (Math.abs(q - key) < .02) return { t: map[key] };
    if (Math.abs(v - Math.max(1, Math.round(u / 4))) < .5) return { t: '¼u' };
    if (Math.abs(q - Math.round(q)) < .02) return { t: Math.round(q) + 'u' };
    if (Math.abs(q * 2 - Math.round(q * 2)) < .02) return { t: Math.floor(q) + '½u' };
    return { t: v + 'px', off: true };
  }

  // measure() builds its boxes in a fragment and adds them once at the end. Added
  // one at a time, each box dirtied the layout and the next element's rectangle
  // forced it again: thousands of layouts of the whole page for one switch.
  var sink = layer;
  function box(cls, x, y, w, h) {
    var d = document.createElement('div');
    d.className = cls;
    d.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
    sink.appendChild(d);
    return d;
  }
  function label(text, x, y, cls) {
    var d = document.createElement('div');
    d.className = 'm-label' + (cls ? ' ' + cls : '');
    d.textContent = text;
    d.style.left = x + 'px'; d.style.top = y + 'px';
    sink.appendChild(d);
  }

  // A font's cap height and x-height, as shares of its size, read the way core
  // trims a box: a probe trimmed to each edge. At the element's own size, so a
  // variable font's optical size is the one on the page.
  var TRIMS = !!window.CSS && CSS.supports('text-box', 'trim-both cap alphabetic'), shares = {};
  function share(cs) {
    var key = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    if (shares[key]) return shares[key];
    var fs = parseFloat(cs.fontSize);
    function edge(e) {
      var s = document.createElement('span');
      s.textContent = 'x';
      s.style.cssText = 'position:absolute;visibility:hidden;display:block;line-height:1;text-box:trim-both ' + e + ' alphabetic;' +
        'font-style:' + cs.fontStyle + ';font-weight:' + cs.fontWeight + ';font-size:' + cs.fontSize + ';font-family:' + cs.fontFamily;
      layer.appendChild(s);                          // rare: once per face and size, then cached
      var h = s.getBoundingClientRect().height;
      s.remove();
      return h / fs;
    }
    return (shares[key] = { cap: edge('cap'), ex: edge('ex') });
  }

  function measure() {
    layer.textContent = '';
    if (!state.measure) return;
    var u = unitPx();
    var pr = page.getBoundingClientRect();
    var all = page.querySelectorAll('*');
    sink = document.createDocumentFragment();
    for (var n = 0; n < all.length; n++) {
      var e = all[n];
      if (e.matches(SKIP) || e.closest('.grid-layer, .measure-layer, [popover]')) continue;
      var cs = getComputedStyle(e);
      if (cs.display === 'inline' || cs.display === 'none' || cs.display === 'contents') continue;
      var r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      var x = r.left - pr.left, y = r.top - pr.top;
      var isText = TEXT_ROLE.test(e.className);

      if (isText) {
        // The line the text meets: a headline stands on its baseline, other text
        // hangs from its cap line. Beside it, dashed, the x-height of the same
        // line of text, which is where the eye reads lowercase: at 15px it is 3px
        // under the cap line, so a gap measured by eye from a name's lowercase
        // reads 3px wider than the cell it is.
        var stands = /\bt-h[123]\b/.test(e.className), fs = parseFloat(cs.fontSize);
        if (stands) box('m-base', x, y + r.height - 1, r.width, 1);
        else box('m-base cc-hang', x, y, r.width, 1);
        if (TRIMS && cs.textTransform !== 'uppercase') {
          var sh = share(cs);
          var xy = stands ? y + r.height - sh.ex * fs : y + (sh.cap - sh.ex) * fs;
          if (sh.ex > 0 && sh.ex < sh.cap) box('m-base cc-x', x, xy, r.width, 0);
        }
        continue;
      }
      box('m-box', x, y, r.width, r.height);

      var bt = parseFloat(cs.borderTopWidth), bl = parseFloat(cs.borderLeftWidth);
      var br = parseFloat(cs.borderRightWidth), bb = parseFloat(cs.borderBottomWidth);
      var it = bt + parseFloat(cs.paddingTop), il = bl + parseFloat(cs.paddingLeft);
      var ir = br + parseFloat(cs.paddingRight), ib = bb + parseFloat(cs.paddingBottom);
      if (it > .5) box('m-pad', x, y, r.width, it);
      if (ib > .5) box('m-pad', x, y + r.height - ib, r.width, ib);
      if (il > .5) box('m-pad', x, y + it, il, r.height - it - ib);
      if (ir > .5) box('m-pad', x + r.width - ir, y + it, ir, r.height - it - ib);
      if (r.width > 3 * u && r.height > 2 * u) {
        var nt = name(it, u), nl = name(il, u);
        if (nt && it >= u / 2) label(nt.t, x + r.width / 2, y + it / 2, nt.off ? 'cc-off' : '');
        if (nl && il >= u / 2 && (il !== it || r.height > 4 * u)) label(nl.t, x + il / 2, y + it + (r.height - it - ib) / 2, nl.off ? 'cc-off' : '');
      }

      if (/flex|grid/.test(cs.display)) {
        var cg = parseFloat(cs.columnGap) || 0, rg = parseFloat(cs.rowGap) || 0;
        if (!cg && !rg) continue;
        // The distance between two children is gap + their own margins (a
        // heading's space after it). Each gets its own band and its own name.
        var kids = [], kms = [];
        for (var c = 0; c < e.children.length; c++) {
          var k = e.children[c], kcs = getComputedStyle(k);
          if (kcs.position === 'absolute' || kcs.position === 'fixed' || kcs.display === 'none' || k.hasAttribute('popover')) continue;
          kids.push(k.getBoundingClientRect());
          kms.push({ t: parseFloat(kcs.marginTop) || 0, b: parseFloat(kcs.marginBottom) || 0 });
        }
        for (var q = 1; q < kids.length; q++) {
          var a = kids[q - 1], b = kids[q], ma = kms[q - 1].b, mb = kms[q].t;
          if (cg && b.left >= a.right - .5 && b.top < a.bottom && b.bottom > a.top) {
            var gy = Math.max(a.top, b.top), gh = Math.min(a.bottom, b.bottom) - gy;
            box('m-gap', a.right - pr.left, gy - pr.top, b.left - a.right, gh);
            var ng = name(cg, u);
            if (ng && gh > u) label(ng.t, a.right - pr.left + (b.left - a.right) / 2, gy - pr.top + gh / 2, 'cc-gap' + (ng.off ? ' cc-off' : ''));
          } else if (rg && b.top >= a.bottom - .5) {
            var gx = Math.max(a.left, b.left), gw = Math.min(a.right, b.right) - gx;
            if (gw <= 0) { gx = b.left; gw = b.width; }
            var lx = gx - pr.left + Math.min(gw / 2, 3 * u), y0 = a.bottom - pr.top;
            if (ma > .5) {
              box('m-own', gx - pr.left, y0, gw, ma);
              var no = name(ma, u);
              if (no && gw > 2 * u) label(no.t, lx + 4 * u, y0 + ma / 2, 'cc-own' + (no.off ? ' cc-off' : ''));
            }
            box('m-gap', gx - pr.left, y0 + ma, gw, rg);
            var nr = name(rg, u);
            if (nr && gw > 2 * u) label(nr.t, lx, y0 + ma + rg / 2, 'cc-gap' + (nr.off ? ' cc-off' : ''));
            if (mb > .5) {
              box('m-own', gx - pr.left, y0 + ma + rg, gw, mb);
              var nb = name(mb, u);
              if (nb && gw > 2 * u) label(nb.t, lx + 4 * u, y0 + ma + rg + mb / 2, 'cc-own' + (nb.off ? ' cc-off' : ''));
            }
          }
        }
      }
    }
    layer.appendChild(sink);
    sink = layer;
  }

  // Inspector: hover any element while Measure is on
  var hot = null;
  var VARS = {
    card: ['--card-pad-inline', '--card-pad-block', '--card-radius'], button: ['--btn-h', '--btn-radius', '--btn-fs'],
    tag: ['--tag-h', '--tag-radius', '--tag-pad', '--tag-fs'], avatar: ['--av-n', '--av-gap', '--av-ring'],
    float: ['--float-pad', '--float-radius'], stack: ['--stack-gap'], cluster: ['--cluster-gap'], grid: ['--grid-min', '--grid-gap']
  };
  function describe(e) {
    var u = unitPx(), r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    function nm(v) { var o = name(v, u); return o ? (o.off ? '<span class="off">' + o.t + '</span>' : o.t) : '0'; }
    var rowsHtml = [];
    rowsHtml.push(['size', nm(r.width) + ' × ' + nm(r.height)]);
    var ins = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map(function (v, i) {
      var b = [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth][i];
      return nm(parseFloat(v) + parseFloat(b));
    });
    if (ins.join() !== '0,0,0,0') rowsHtml.push(['inset', ins.join(' ')]);
    if (/flex|grid/.test(cs.display)) rowsHtml.push(['gap', nm(parseFloat(cs.rowGap) || 0) + ' / ' + nm(parseFloat(cs.columnGap) || 0)]);
    if (parseFloat(cs.marginBottom) > .5) rowsHtml.push(['space after', nm(parseFloat(cs.marginBottom))]);
    if (parseFloat(cs.borderTopLeftRadius)) rowsHtml.push(['corner', cs.borderTopLeftRadius === '50%' ? 'circle' : nm(parseFloat(cs.borderTopLeftRadius))]);
    rowsHtml.push(['type', px(parseFloat(cs.fontSize)) + ' / ' + (cs.lineHeight === 'normal' ? 'normal' : px(parseFloat(cs.lineHeight)) + 'px') + ' · ' + cs.fontFamily.split(',')[0].replace(/"/g, '')]);
    Object.keys(VARS).forEach(function (p) {
      if (!e.classList.contains(p)) return;
      VARS[p].forEach(function (v) {
        var val = cs.getPropertyValue(v).trim();
        if (val) rowsHtml.push([v, val.length > 40 ? val.slice(0, 40) + '…' : val]);
      });
    });
    var cls = e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '';
    return '<p class="inspector-title">' + e.tagName.toLowerCase() + cls + '</p><dl>' +
      rowsHtml.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>';
  }
  document.addEventListener('pointermove', function (ev) {
    if (!state.measure) { if (!inspector.hidden) inspector.hidden = true; return; }
    var t = ev.target;
    if (!(t instanceof Element) || !page.contains(t) || t.closest('svg') && t.tagName !== 'svg') { inspector.hidden = true; if (hot) { hot.remove(); hot = null; } return; }
    var pr = page.getBoundingClientRect(), r = t.getBoundingClientRect();
    if (!hot) hot = box('m-hot', 0, 0, 0, 0);
    if (!hot.isConnected) layer.appendChild(hot);
    hot.style.cssText = 'position:absolute;left:' + (r.left - pr.left) + 'px;top:' + (r.top - pr.top) + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    inspector.innerHTML = describe(t);
    inspector.hidden = false;
    var iw = inspector.offsetWidth, ih = inspector.offsetHeight;
    var lx = ev.clientX + 16, ly = ev.clientY + 16;
    if (lx + iw > window.innerWidth - 8) lx = ev.clientX - iw - 16;
    if (ly + ih > window.innerHeight - 8) ly = ev.clientY - ih - 16;
    inspector.style.left = Math.max(8, lx) + 'px';
    inspector.style.top = Math.max(8, ly) + 'px';
  });

  // ---- Color: contrast, as the browser computed it in each scheme ----------
  // A computed color comes back as oklch(), rgb() or color(srgb …); math.js
  // takes OKLCH or hex.
  function toColor(s) {
    var m = /oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/.exec(s);
    if (m) return [parseFloat(m[1]) / (m[2] ? 100 : 1), parseFloat(m[3]), parseFloat(m[4])];
    m = /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/.exec(s);
    var rgb = m ? [m[1], m[2], m[3]].map(Number) : null;
    if (!rgb && (m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(s))) rgb = [m[1], m[2], m[3]].map(function (v) { return v / 255; });
    if (!rgb) return null;
    return M.parseColor('#' + rgb.map(function (v) { return ('0' + Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16)).slice(-2); }).join(''));
  }
  function contrasts() {
    if (!M) return;
    document.querySelectorAll('.scheme').forEach(function (panel) {
      var out = panel.querySelector('[data-contrast]'); if (!out) return;
      var probe = document.createElement('span'); probe.style.cssText = 'position:absolute;visibility:hidden'; panel.appendChild(probe);
      function col(v) { probe.style.color = 'var(--' + v + ')'; return toColor(getComputedStyle(probe).color); }
      var bg = col('bg'), pairs = [['Text', col('text'), bg], ['Secondary', col('text-secondary'), bg], ['Tertiary', col('text-tertiary'), bg], ['Ink on the accent', col('accent-ink'), col('accent')]];
      probe.remove();
      out.textContent = !bg ? '' : pairs.map(function (p) { return p[1] && p[2] ? p[0] + ' ' + M.contrast(p[1], p[2]).toFixed(1) + ':1' : ''; }).filter(Boolean).join(' · ') + ' on its ground. WCAG AA asks 4.5:1 for text.';
    });
  }

  // ---- Scheduling ----------------------------------------------------------
  var queued = false;
  // ---- The math behind each type role -------------------------------------
  // Recomputed by math.js from the same root knobs the stylesheet reads, then
  // checked against what the browser actually set. math.js works in points; a
  // knob is in rem, so it is 16 points at the default text size.
  var M = window.TrellisMath;
  // The seven values are numbers on :root. The five that follow are numbers
  // only where a product set them: left to core they are expressions, which
  // read as NaN here, and math.js works them out as core.css does.
  function liveSeed(K) {
    var pt = function (k) { return K(k) * 16; };
    var type = M.typeFrom({ h1: pt('h1-max'), body: pt('body-max'), label: pt('label-max'), ratio: [K('rh-min'), K('rh-max')], spaceNarrow: pt('c-min'), spaceWide: pt('c-max') },
      { h1: pt('h1-min'), body: pt('body-min'), label: pt('label-min'), step: [K('rp-min'), K('rp-max')] });
    return { cell: M.SEED.cell, frame: M.SEED.frame, type: Object.assign(type, {
      lineH1: K('lh-h1'), lineHeadingStep: K('lh-h-step'), lineBody: K('lh-body'), lineParagraphStep: K('lh-p-step'), lineLabel: K('lh-label'),
      afterH1: K('mb-h1'), afterHeadingStep: K('mb-h-step') }) };
  }
  var ROLES = {
    h1: ['anchor', 'h1', '', 0], h2: ['h1 ÷ r', 'h1', 'rh', -1], h3: ['h1 ÷ r²', 'h1', 'rh', -2],
    h4: ['h1 ÷ r³', 'h1', 'rh', -3], h5: ['h1 ÷ r⁴', 'h1', 'rh', -4], h6: ['h1 ÷ r⁵', 'h1', 'rh', -5],
    xl: ['body × s²', 'body', 'rp', 2], lg: ['body × s', 'body', 'rp', 1], body: ['anchor', 'body', '', 0],
    sm: ['body ÷ s', 'body', 'rp', -1], xs: ['body ÷ s²', 'body', 'rp', -2], label: ['anchor', 'label', '', 0],
    eyebrow: ['label × s', 'label', 'rp', 1]
  };
  var SUP = ['', '', '²', '³', '⁴', '⁵'];
  function f(v, d) { return String(+v.toFixed(d == null ? 3 : d)); }
  function containerWidth(el) {
    if (!el.closest('.context')) return window.innerWidth;   // type follows the screen unless a context asks (D141)
    var c = el.parentElement;
    while (c && getComputedStyle(c).containerType === 'normal') c = c.parentElement;
    if (!c) return window.innerWidth;
    var cs = getComputedStyle(c);
    return c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  }
  function math() {
    if (!state.math) return;
    var cs = getComputedStyle(root), K = function (k) { return parseFloat(cs.getPropertyValue('--' + k)); };
    var rem = parseFloat(cs.fontSize), seed = liveSeed(K), scale = { textScale: rem / 16 };
    var cmin = K('c-min'), cmax = K('c-max');
    document.querySelectorAll('.type-row').forEach(function (row) {
      var s = row.querySelector('.type-sample'), out = row.querySelector('[data-math-out]');
      var role = (s.className.match(/t-(h\d|xl|lg|body|sm|xs|label|eyebrow)/) || [])[1];
      var R = ROLES[role]; if (!R || !out) return;
      var n = R[3], base = R[1], rk = R[2], p = Math.abs(n), op = n < 0 ? ' ÷ ' : ' × ';
      // A heading the ratio would put under body text is held at body's size (D89).
      var pts = M.typeEnds(role, seed), steps = M.typeSteps(role, seed);
      var ends = ['min', 'max'].map(function (e, i) {
        var v = seed.type[base][i] / 16, r = rk ? seed.type[rk === 'rh' ? 'headingRatio' : 'paragraphRatio'][i] : 1, held = pts[i] > steps[i] + 1e-9;
        return { v: pts[i] / 16, expr: n ? f(v) + op + f(r) + SUP[p] + ' = ' + (held ? f(steps[i] / 16) + ', held at body\'s ' : '') : '' };
      });
      var cw = containerWidth(s), slope = (ends[1].v - ends[0].v) / (cmax - cmin);
      var raw = ends[0].v + slope * (cw / rem - cmin);
      var px = M.typeSize(role, cw, scale, seed), sz = px / rem;
      var heading = M.isHeading(role), stands = M.stands(role), u0 = unitPx();
      var lhk = M.lineRatio(role, seed), mbk = heading ? seed.type.afterH1 + seed.type.afterHeadingStep * p : 0;
      var lh = M.lineHeight(role, px, u0, seed), mb = M.spaceAfter(role, px, u0, seed);
      var actual = parseFloat(getComputedStyle(s).fontSize);
      var check = Math.abs(actual - px) < .06 ? ' ✓' : ' (browser: ' + f(actual, 2) + 'px)';
      var clamp = ends[0].v > ends[1].v ? ', held at the narrow size, which is larger than the wide one: the ratio grows faster than the anchor'
        : raw < ends[0].v ? ', held at the narrow size' : raw > ends[1].v ? ', held at the wide size' : '';
      // One row per step, a name and its working, so nothing runs together.
      var rows = [
        ['ends', '<b>' + role + ' = ' + R[0] + '</b> · ' + ends[0].expr + f(ends[0].v) + 'rem at ' + f(cmin * rem, 0) + 'px · ' +
          ends[1].expr + f(ends[1].v) + 'rem at ' + f(cmax * rem, 0) + 'px'],
        ['here', f(cw, 1) + 'px wide: ' + f(ends[0].v) + ' + (' + f(ends[1].v) + ' − ' + f(ends[0].v) + ') × (' + f(cw, 1) + ' − ' +
          f(cmin * rem, 0) + ') ÷ ' + f((cmax - cmin) * rem, 0) + ' = ' + f(sz) + 'rem = <b>' + f(px, 2) + 'px</b>' + check + clamp],
        ['line', f(px, 2) + ' × ' + f(lhk, 2) + ' = ' + f(px * lhk, 2) +
          (stands ? ' → <b>' + f(lh, 2) + 'px</b>, ' + Math.round(lh / u0) + ' cells. It stands on the cells.'
                  : 'px, its own line. It hangs from a cell line, and its block rounds up to whole cells.')]
      ];
      if (heading) rows.push(['after', f(px, 2) + ' × ' + f(mbk, 2) + ' = ' + f(px * mbk, 2) + ' → <b>' + f(mb, 2) + 'px</b>, ' + Math.round(mb / u0) + ' cells']);
      // Write only when the math changed: new nodes would be settled again,
      // which resizes the page and runs this again.
      var html = rows.map(function (r) { return '<span class="math-k">' + r[0] + '</span><span class="math-v">' + r[1] + '</span>'; }).join('');
      if (out.dataset.html !== html) { out.dataset.html = html; out.innerHTML = html; }
    });
  }

  // ---- The CSS panel -------------------------------------------------------
  var codePanel = document.getElementById('code-panel');
  var codeView = document.getElementById('code-view');
  var codeBody = document.getElementById('code-body');
  var codeFind = document.getElementById('code-find');
  var codeCount = document.getElementById('code-count');
  var files = {}, shown = null, hits = [], hitAt = -1;
  function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var TOKEN = /(@[\w-]+)|(--[\w-]+)|("[^"]*"|'[^']*')|(#[0-9a-fA-F]{3,8}\b)|((?<![\w#.-])-?\d*\.?\d+(?:px|rem|em|%|cqi|vw|vh|svw|deg|ms|s|dppx|fr|ch|cap|ex)?(?![\w-]))/g;
  function tok(seg) {
    return esc(seg).replace(TOKEN, function (m, a, v, str, hex, num) {
      var c = a ? 'a' : v ? 'v' : str ? 's' : hex ? 'h' : 'n';
      return '<span class="tk-' + c + '">' + m + '</span>';
    });
  }
  function highlight(text) {
    var inC = false;
    return text.replace(/\r/g, '').split('\n').map(function (line, i) {
      var out = '', at = 0;
      while (at <= line.length) {
        if (inC) {
          var e = line.indexOf('*/', at), end = e < 0 ? line.length : e + 2;
          out += '<span class="tk-c">' + esc(line.slice(at, end)) + '</span>';
          at = end; if (e >= 0) inC = false; else break;
        } else {
          var st = line.indexOf('/*', at);
          out += tok(st < 0 ? line.slice(at) : line.slice(at, st));
          if (st < 0) break;
          at = st; inC = true;
        }
      }
      return '<span class="code-line" data-n="' + (i + 1) + '">' + (out || ' ') + '</span>';
    }).join('');
  }
  // The one product layer the page was given by address, if any (see index.html).
  var LAYER = window.TRELLIS_LAYER || null;
  var layerButton = document.querySelector('[data-layer-file]');
  if (LAYER && layerButton) {
    layerButton.dataset.file = LAYER.href;
    layerButton.querySelector('.button-label').textContent = LAYER.product;
    layerButton.hidden = false;
  }
  function fetchFile(name) {
    // A layer on another origin may not allow reading; the panel says so and the page carries on.
    if (!files[name]) files[name] = fetch(name, { cache: 'no-cache' }).then(function (r) { return r.text(); })
      .catch(function () { return '/* ' + name + " can't be read from here. */"; });
    return files[name];
  }
  function showFile(name, then) {
    state.file = name; save();
    document.querySelectorAll('[data-file]').forEach(function (b) { b.setAttribute('aria-current', String(b.dataset.file === name)); });
    if (shown === name) { find(); if (then) then(); return; }
    fetchFile(name).then(function (text) {
      if (state.file !== name) return;
      codeView.innerHTML = highlight(text);
      shown = name; codeBody.scrollTop = 0;
      find(); if (then) then();
    });
  }
  function find(step) {
    var q = codeFind.value.trim().toLowerCase();
    codeView.querySelectorAll('.cc-hit, .cc-now').forEach(function (l) { l.classList.remove('cc-hit', 'cc-now'); });
    hits = [];
    if (q) codeView.querySelectorAll('.code-line').forEach(function (l) { if (l.textContent.toLowerCase().indexOf(q) >= 0) hits.push(l); });
    if (!hits.length) { hitAt = -1; codeCount.textContent = q ? '0' : ''; return; }
    hitAt = step ? (hitAt + step + hits.length) % hits.length : 0;
    hits.forEach(function (l) { l.classList.add('cc-hit'); });
    reveal(hits[hitAt]);
    codeCount.textContent = (hitAt + 1) + '/' + hits.length;
  }
  function reveal(line) {
    line.classList.add('cc-now');
    codeBody.scrollTop = line.offsetTop - codeBody.clientHeight / 3;
  }
  codeFind.addEventListener('input', function () { find(); });
  codeFind.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); find(e.shiftKey ? -1 : 1); } });
  // With Measure on, a click on the page finds the element's rule: its
  // classes in order, in the core, then the product, then the specimen.
  function findRule(el) {
    var classes = [];
    for (var c = el; c && c !== page && classes.length < 6; c = c.parentElement)
      [].forEach.call(c.classList || [], function (k) { if (classes.indexOf(k) < 0) classes.push(k); });
    var order = LAYER ? ['core.css', LAYER.href, 'specimen.css'] : ['core.css', 'specimen.css'];
    Promise.all(order.map(fetchFile)).then(function (texts) {
      for (var i = 0; i < classes.length; i++) {
        // A selector line (it ends in "{") that names the class.
        var re = new RegExp('^[^/*\\n]*\\.' + classes[i] + '(?![\\w-])[^;\\n]*\\{', 'm');
        for (var j = 0; j < order.length; j++) {
          var m = re.exec(texts[j]);
          if (!m) continue;
          var lineNo = texts[j].slice(0, m.index).split('\n').length;
          codeFind.value = '.' + classes[i];
          showFile(order[j], function () {
            find();
            var line = codeView.querySelector('.code-line[data-n="' + lineNo + '"]');
            if (line) { codeView.querySelectorAll('.cc-now').forEach(function (l) { l.classList.remove('cc-now'); }); reveal(line); }
          });
          return;
        }
      }
      codeFind.value = classes[0] ? '.' + classes[0] : '';
      find();
    });
  }
  document.addEventListener('click', function (e) {
    if (!state.measure || !state.css || !page.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    findRule(e.target);
  }, true);
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-file]');
    if (b) showFile(b.dataset.file);
  });

  // ---- Grid, drawn in device pixels --------------------------------------
  // Each line is one device pixel at the device pixel its coordinate rounds
  // to, which is how the browser snaps box edges, so drawing and layout land
  // on the same pixels. Columns count from the field's left edge (the
  // strongest line), rows from the top of the page. The grid bleeds past
  // the frame to the screen's edges.
  var grid = document.getElementById('grid-canvas');
  var inkProbe = document.createElement('span');
  inkProbe.setAttribute('aria-hidden', 'true');
  inkProbe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  page.appendChild(inkProbe);
  function ink(v) { inkProbe.style.color = 'var(' + v + ')'; return getComputedStyle(inkProbe).color; }
  function drawGrid() {
    if (state.grid === 'off') return;
    var dpr = window.devicePixelRatio || 1;
    var cw = grid.clientWidth, ch = grid.clientHeight;
    var bw = Math.round(cw * dpr), bh = Math.round(ch * dpr);
    if (grid.width !== bw) grid.width = bw;
    if (grid.height !== bh) grid.height = bh;
    var ctx = grid.getContext('2d');
    ctx.clearRect(0, 0, bw, bh);
    var u = unitPx(), pr = page.getBoundingClientRect();
    if (!(u > 0)) return;
    var cs = getComputedStyle(root);
    var a = function (k) { return Math.min(1, (parseFloat(cs.getPropertyValue(k)) || 0) * dpr); };
    var text = ink('--text'), group = ink('--kind-group');
    var tiers = [[text, a('--grid-a-1')], [group, a('--grid-a-2')], [group, a('--grid-a-4')]];
    var tier = function (i) { i = ((i % 4) + 4) % 4; return i === 0 ? tiers[2] : i === 2 ? tiers[1] : tiers[0]; };
    var x0 = pr.left + parseFloat(getComputedStyle(page).paddingLeft);
    var top = Math.max(0, pr.top), bottom = Math.min(ch, pr.bottom);
    if (bottom <= top) return;
    var T = Math.round(top * dpr), B = Math.round(bottom * dpr);
    var k, x, j, y;
    if (state.grid === 'dots') {
      // One quiet level: a dot at every second crossing, two cells apart each
      // way, counted from the field's left edge and the top of the page. Each
      // is one CSS pixel square, in whole device pixels.
      var u2 = u * 2, d = Math.max(1, Math.round(dpr));
      var k0 = Math.ceil(-x0 / u2), j0 = Math.ceil((top - pr.top) / u2);
      ctx.fillStyle = text; ctx.globalAlpha = Math.min(1, parseFloat(cs.getPropertyValue('--grid-a-dot')) || 0);
      for (j = j0; (y = pr.top + j * u2) <= bottom; j++) {
        var Y = Math.round(y * dpr);
        for (k = k0; (x = x0 + k * u2) <= cw; k++) ctx.fillRect(Math.round(x * dpr) - (d >> 1), Y - (d >> 1), d, d);
      }
      ctx.globalAlpha = 1;
      return;
    }
    for (k = Math.ceil(-x0 / u); (x = x0 + k * u) <= cw; k++) {
      var tv = tier(k); ctx.fillStyle = tv[0]; ctx.globalAlpha = tv[1];
      ctx.fillRect(Math.round(x * dpr), T, 1, B - T);
    }
    for (j = Math.ceil((top - pr.top) / u); (y = pr.top + j * u) <= bottom; j++) {
      var th = tier(j); ctx.fillStyle = th[0]; ctx.globalAlpha = th[1];
      ctx.fillRect(0, Math.round(y * dpr), bw, 1);
    }
    ctx.globalAlpha = 1;
  }
  var gridQueued = false;
  function scheduleGrid() {
    if (gridQueued) return;
    gridQueued = true;
    requestAnimationFrame(function () { gridQueued = false; drawGrid(); });
  }
  window.addEventListener('scroll', scheduleGrid, { passive: true });

  function refresh() {
    queued = false;
    placeToc();
    drawGrid();
    readouts();
    contrasts();
    math();
    anatomy();
    organic();
    measure();
    if (typeof holdIntro === 'function') holdIntro();
  }
  // While a drag holds the cell (settle.js, D145) the page is not measured:
  // the readouts and drawings wait, and are made once when the hold lets go.
  var holding = function () { return window.Trellis && Trellis.holding && Trellis.holding(); };
  function schedule() {
    if (queued || holding()) return;
    queued = true;
    requestAnimationFrame(function () { requestAnimationFrame(refresh); });
  }
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(page);
  window.addEventListener('resize', schedule);
  new MutationObserver(schedule).observe(root, { attributes: true, attributeFilter: ['data-trellis-hold'] });
  document.addEventListener('scroll', function (e) {
    if (state.measure && e.target !== document && page.contains(e.target)) schedule();
  }, true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);

  // ---- On this page ------------------------------------------------------
  // The column takes the margin before the frame, less a cell so it never
  // touches the frame, at most 14 cells, its far edge a cell before the
  // frame. Names show when that is at least twelve cells; under two, it steps
  // aside. The frame keeps the margin clear (--frame-reserve-start).
  var toc = document.getElementById('toc');
  function placeToc() {
    if (!toc) return;
    var u = unitPx(), left = page.getBoundingClientRect().left;
    var w = Math.min(Math.floor((left - u) / u), 14) * u;
    toc.style.setProperty('--toc-w', Math.max(0, w) + 'px');
    toc.style.setProperty('--toc-x', Math.max(0, left - u - w) + 'px');
    toc.classList.toggle('cc-labels', w >= 12 * u);
    toc.classList.toggle('cc-none', w < 2 * u);
  }
  if (toc && 'IntersectionObserver' in window) {
    var tocLinks = {}, seen = {};
    toc.querySelectorAll('.toc-link').forEach(function (a) { tocLinks[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen[e.target.dataset.tocFor] = e.isIntersecting; });
      // The first section in reading order that is in view is the current one.
      var cur = null;
      Object.keys(tocLinks).some(function (id) { if (seen[id]) { cur = id; return true; } return false; });
      Object.keys(tocLinks).forEach(function (id) {
        if (id === cur) tocLinks[id].setAttribute('aria-current', 'location');
        else tocLinks[id].removeAttribute('aria-current');
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    // The hero stands in for the top of the page.
    Object.keys(tocLinks).forEach(function (id) {
      var t = id === 'top' ? page.querySelector('.hero') : document.getElementById(id);
      if (t) { t.dataset.tocFor = id; io.observe(t); }
    });
  }

  // ---- Vines on the trellis (experiments/vines.js) -------------------------
  var vines = document.getElementById('hero-vines');
  if (vines && window.TrellisVines) TrellisVines.mount(vines, { seed: 7, edge: 'right', band: 30, count: 5, narrow: { below: 20, count: 3, density: .6, blooms: .8 } });

  // ---- The frame draws itself ---------------------------------------------
  // On arrival, the frame's own space is drawn as the cells it is made of:
  // the six cells of padding above the hero, the gutter's cells down each
  // side, and the headline measured in cells. Then most of it fades. What
  // stays is the grid about the frame's top right corner, thinning with
  // distance, over the lattice the vines climb, so the two read together
  // (every lattice point is a cell's corner), and two rulers: the six cells
  // above and the gutter's cells beside. All of it comes back whenever
  // Measure is turned on. It is a canvas in its own layer: nothing flows
  // around it.
  var intro = document.createElement('canvas');
  intro.className = 'frame-intro';
  intro.setAttribute('aria-hidden', 'true');
  intro.setAttribute('data-settle-skip', '');
  page.insertBefore(intro, page.firstChild);
  var introStart = 0, introRaf = 0;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  function ease(t) { t = Math.max(0, Math.min(1, t)); return 1 - Math.pow(1 - t, 3); }
  function drawIntro(now) {
    var t = (now - introStart) / 1000;
    var dpr = window.devicePixelRatio || 1, u = unitPx();
    var W = page.clientWidth, H = intro.clientHeight;
    if (intro.width !== Math.round(W * dpr)) intro.width = Math.round(W * dpr);
    if (intro.height !== Math.round(H * dpr)) intro.height = Math.round(H * dpr);
    var ctx = intro.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var pcs = getComputedStyle(page);
    var padTop = parseFloat(pcs.paddingTop), gut = parseFloat(pcs.paddingLeft);
    var rows = Math.round(padTop / u), gcols = Math.round(gut / u), cols = Math.round(W / u), drows = Math.floor(H / u);
    var fade = 1 - ease((t - 3.4) / 0.9), stay = 1 - fade;
    var alpha = state.measure ? Math.max(fade, 0.55) : fade;
    var REM = Math.min(26, Math.floor(cols / 3));
    function rem(cx, cy) {
      var dx = cols - cx - 0.5, dy = cy + 0.5, d = Math.sqrt(dx * dx + dy * dy) / REM;
      return d >= 1 ? 0 : Math.pow(1 - d, 1.5) * 0.85;
    }
    var group = ink('--kind-group'), text = ink('--text');
    ctx.lineWidth = 1 / dpr;
    function cell(cx, cy, p, k) {
      if (p <= 0) return;
      k = k == null ? 1 : k;
      var a = Math.max(alpha * k, stay * rem(cx, cy));
      if (a < 0.004) return;
      var x = cx * u, y = cy * u, s = u * p;
      ctx.globalAlpha = a * 0.08; ctx.fillStyle = group; ctx.fillRect(x, y, s, s);
      ctx.globalAlpha = a * 0.32; ctx.strokeStyle = group; ctx.strokeRect(x + 0.5 / dpr, y + 0.5 / dpr, s - 1 / dpr, s - 1 / dpr);
    }
    // The padding above: a wave of cells from the field's center outward.
    var mid = cols / 2;
    for (var r = 0; r < rows; r++) for (var c = gcols; c < cols - gcols; c++) {
      cell(c, r, ease((t - 0.15 - Math.abs(c + 0.5 - mid) * 0.012 - r * 0.05) / 0.35));
    }
    // The gutters: down each side, a row at a time.
    for (var gr = 0; gr < drows; gr++) for (var gc = 0; gc < gcols; gc++) {
      var p = ease((t - 0.5 - gr * 0.03 - gc * 0.04) / 0.35);
      var k = 1 - gr / drows;
      cell(gc, gr, p, k); cell(cols - 1 - gc, gr, p, k);
    }
    // The rest of what stays: the field's cells inside that radius.
    if (stay > 0) for (var sr = rows; sr < REM; sr++) for (var sc = Math.max(gcols, cols - REM); sc < cols - gcols; sc++) cell(sc, sr, 1, 0);
    // Two rulers, once the cells are in, and they stay: a line down the cells
    // of padding above and one across the gutter's cells, a notch at every cell.
    ctx.font = '600 ' + Math.max(9, Math.round(u * 0.8)) + 'px ' + (getComputedStyle(root).getPropertyValue('--font-mono') || 'monospace');
    ctx.textBaseline = 'middle';
    var la = ease((t - 1.1) / 0.4) * Math.max(alpha, stay);
    if (la > 0) {
      var rx = (cols - gcols - 2) * u, ry = (rows + 2) * u, tk = Math.round(u / 3), i;
      ctx.globalAlpha = la * 0.8; ctx.fillStyle = text;
      ctx.fillRect(rx, 0, 1, rows * u + 1);
      for (i = 0; i <= rows; i++) ctx.fillRect(rx - tk, i * u, tk * 2 + 1, 1);
      ctx.textAlign = 'right';
      ctx.fillText(rows + ' cells', rx - u, rows * u / 2);
      ctx.fillRect((cols - gcols) * u, ry, gcols * u, 1);
      for (i = 0; i <= gcols; i++) ctx.fillRect(Math.min((cols - gcols + i) * u, W - 1), ry - tk, 1, tk * 2 + 1);
      ctx.textAlign = 'center';
      ctx.fillText(gcols + ' cells', (cols - gcols / 2) * u, ry + u);
    }
    // The headline, measured: a bracket of whole cells beside it.
    var h1 = page.querySelector('.hero .t-h1');
    if (h1) {
      var pr = page.getBoundingClientRect(), hr = h1.getBoundingClientRect();
      var top = hr.top - pr.top, n = Math.round(hr.height / u), hb = ease((t - 1.5) / 0.6);
      if (hb > 0 && top + n * u <= H) {
        var bx = gut - u * 1.5;
        ctx.globalAlpha = alpha; ctx.strokeStyle = text; ctx.fillStyle = text;
        ctx.beginPath();
        ctx.moveTo(bx + u * 0.5, top); ctx.lineTo(bx, top); ctx.lineTo(bx, top + n * u * hb); ctx.lineTo(bx + u * 0.5, top + n * u * hb);
        ctx.stroke();
        for (var m = 1; m < n * hb; m++) { ctx.fillRect(bx - u * 0.25, top + m * u - 0.5 / dpr, u * 0.25, 1 / dpr); }
        if (hb >= 1) {
          ctx.save(); ctx.translate(bx - u * 0.6, top + n * u / 2); ctx.rotate(-Math.PI / 2);
          ctx.textAlign = 'center'; ctx.fillText(n + ' cells', 0, 0); ctx.restore();
        }
      }
    }
    ctx.globalAlpha = 1;
    // With Measure on it holds its last frame; nothing moves after the fade, so
    // stop drawing. refresh() asks for one more frame when the page changes.
    if (t > 4.5) { introRaf = 0; return; }
    introRaf = requestAnimationFrame(drawIntro);
  }
  function holdIntro() {
    if (introRaf) return;
    introStart = performance.now() - 6000;
    introRaf = requestAnimationFrame(drawIntro);
  }
  function playIntro() {
    if (still.matches) { introStart = performance.now() - 6000; }
    else introStart = performance.now();
    if (!introRaf) introRaf = requestAnimationFrame(drawIntro);
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-toggle="measure"]') && state.measure) playIntro();
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(playIntro, 150); });
  else setTimeout(playIntro, 300);

  apply();
})();

// Interaction presets: the shared element moves between shelf and stage
// inside Trellis.transition, so it carries across where the browser can.
(function () {
  var card = document.querySelector('.demo-share-card');
  if (!card || !window.Trellis || !Trellis.transition) return;
  card.addEventListener('click', function () {
    var shelf = document.getElementById('demo-share-shelf'), stage = document.getElementById('demo-share-stage');
    var toStage = card.parentElement === shelf;
    Trellis.transition(function () {
      (toStage ? stage : shelf).prepend(card);
      card.setAttribute('aria-pressed', String(toStage));
    });
  });
})();

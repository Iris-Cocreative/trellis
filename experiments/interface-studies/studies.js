const byId = id => document.getElementById(id);
const inner = byId('inner');
const outer = byId('outer');
const gap = byId('gap');

function resizeFrame(event) {
  // Honor the active slider. Preserve the inset until a bound forces it to shrink.
  if (event?.target === outer) {
    gap.value = Math.min(gap.valueAsNumber, outer.valueAsNumber);
    inner.value = outer.valueAsNumber - gap.valueAsNumber;
  } else if (event?.target === gap) {
    inner.value = Math.min(inner.valueAsNumber, 7 - gap.valueAsNumber);
  } else {
    gap.value = Math.min(gap.valueAsNumber, 7 - inner.valueAsNumber);
  }
  const radius = inner.valueAsNumber;
  const cells = gap.valueAsNumber;
  outer.value = radius + cells;
  for (const slider of [inner, outer, gap]) {
    const value = slider.valueAsNumber;
    const label = value + (value === 1 ? ' cell' : ' cells');
    byId(slider === gap ? 'measure' : slider.id + 'Measure').value = label;
    slider.setAttribute('aria-valuetext', label);
    slider.style.setProperty('--range-at', (value - slider.min) / (slider.max - slider.min));
    byId(slider.id + 'Value').textContent = value;
  }
  // One cell spans 12 drawing units. Both arcs end on the same axes.
  const a = radius * 12;
  const x = 78 + a;
  const y = 64 + a;
  document.querySelector('#window rect').setAttribute('rx', a);
  const center = document.querySelector('#corners circle');
  center.setAttribute('cx', x);
  center.setAttribute('cy', y);
  byId('inside').setAttribute('d', `M78 ${y}A${a} ${a} 0 0 1 ${x} 64`);
  const g = cells * 12;
  const r = a + g;
  const right = 378 + g;
  const frame = { x: 78-g, y: 64-g, width: 300+2*g, height: 200+2*g, rx: r };
  for (const [key,value] of Object.entries(frame)) byId('frame').setAttribute(key,value);
  byId('outside').setAttribute('d', `M${78-g} ${y}A${r} ${r} 0 0 1 ${x} ${64-g}`);
  byId('axes').setAttribute('d', `M${78-g} ${y}H${x}V${64-g}`);
  // Keep the complete frame inside the plot even at the largest inset.
  const scale = Math.min(1, 260 / frame.height);
  const edge = 228 + (right - 228) * scale;
  const top = 164 - (100 + g) * scale;
  byId('drawing').setAttribute('transform', `translate(228 164) scale(${scale}) translate(-228 -164)`);
  byId('innerLine').setAttribute('d', `M290 ${164-100*scale}H${edge+8}L432 92H448`);
  byId('bracket').setAttribute('d', `M${228+150*scale} 164H448M${228+150*scale} 158V170M${edge} 158V170`);
  byId('outerLine').setAttribute('d', `M290 ${328-top}H${edge+8}L432 236H448`);
  byId('sum').textContent = `${radius} + ${cells} = ${radius+cells} cells`;
}
for (const slider of [inner, outer, gap]) slider.addEventListener('input', resizeFrame);
resizeFrame();

let animation;
function changePhoto(mode) {
  const target = mode === 'before' ? 12 : 40;
  const start = Number(byId('photo').dataset.radius || 40);
  const otherStart = Number(byId('photo').dataset.other || 12);
  const otherTarget = byId('allCorners').checked ? target : 12;
  const time = performance.now();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  cancelAnimationFrame(animation);
  byId('chipMath').textContent = mode === 'before' ? '24 + 16 ≠ 12 px' : '24 + 16 = 40 px';
  byId('chipTitle').textContent = `Chip radius 24 pixels, inset 16 pixels, photo radius ${target} pixels.`;
  function draw(now) {
    const t = reduced ? 1 : Math.min(1, (now - time) / 300);
    const r = target + (start - target) * (1 - t) ** 3;
    byId('photo').dataset.radius = r;
    const b = otherTarget + (otherStart - otherTarget) * (1 - t) ** 3;
    byId('photo').dataset.other = b;
    byId('photo').setAttribute('d', `M0 ${r}A${r} ${r} 0 0 1 ${r} 0H${336-b}a${b} ${b} 0 0 1 ${b} ${b}V${224-b}a${b} ${b} 0 0 1 ${-b} ${b}H${b}a${b} ${b} 0 0 1 ${-b} ${-b}Z`);
    byId('photoArc').setAttribute('d', `M0 ${r}A${r} ${r} 0 0 1 ${r} 0`);
    if (t < 1) animation = requestAnimationFrame(draw);
  }
  draw(time);
}

byId('allCorners').onchange = () => changePhoto(document.querySelector('#chip [aria-checked=true]').dataset.mode);

const lesson = byId('lesson');
const lessons = {
  before: 'The center line connects the text, but equal gaps give every item the same weight.',
  aligned: 'The left edge is easier to scan. The price is still as far from the button as it is from the description.',
  after: lesson.innerHTML
};
function arrange(section, mode) {
  const parts = [...section.querySelectorAll('.tour-title > *, img, .offer > *')];
  const positions = parts.map(part => part.getBoundingClientRect());
  section.dataset.mode = mode;
  const shape = section.querySelector('.offer button').classList;
  shape.toggle('cc-hold-ee', mode === 'after');
  shape.toggle('cc-hold-es', mode === 'aligned');
  lesson.innerHTML = lessons[mode];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  parts.forEach((part, i) => {
    const rect = part.getBoundingClientRect();
    const dx = positions[i].left - rect.left;
    const dy = positions[i].top - rect.top;
    part.animate([{transform: `translate(${dx}px,${dy}px)`}, {transform: 'none'}],
      {duration: 380, easing: 'ease-out'});
  });
}

for (const button of document.querySelectorAll('.stage button[aria-pressed]')) {
  const label = button.textContent;
  button.addEventListener('click', () => {
    const saved = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', saved);
    button.textContent = saved ? 'Saved ✓' : label;
  });
}

for (const group of document.querySelectorAll('[role=radiogroup]')) {
  const buttons = [...group.querySelectorAll('button')];
  const section = group.closest('section');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const option of buttons) {
        option.tabIndex = option === button ? 0 : -1;
        option.setAttribute('aria-checked', option === button);
      }
      const mode = button.dataset.mode;
      const sample = section.querySelector('.sample');
      if (sample) sample.dataset.theme = mode;
      else if (section.id === 'chip') changePhoto(mode);
      else arrange(section, mode);
    });
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      const step = ['ArrowLeft','ArrowUp'].includes(event.key) ? -1 : 1;
      const next = buttons[(buttons.indexOf(button) + step + buttons.length) % buttons.length];
      next.focus();
      next.click();
    });
  }
}

// A local illustration. Actions show sample information only.
const wallet = byId('wallet');
const more = byId('more');
const extras = byId('extras');
const activity = byId('bankInfo');
const recent = activity.innerHTML;
const examples = {
  Send: 'Choose a recipient from your contacts.',
  'Add money': 'Choose a linked account or debit card.',
  Request: 'Choose who to request money from.',
  Statements: 'November · 18 transactions',
  Limits: 'Daily transfer limit · £500',
  'Card settings': 'Travel card · ending in 2048'
};
function disclose(open) {
  extras.hidden = !open;
  more.setAttribute('aria-expanded', open);
  more.textContent = open ? 'Less' : 'More';
}
more.onclick = () => disclose(extras.hidden);
function prioritize() {
  const on = byId('prioritize').checked;
  more.hidden = !on;
  disclose(!on);
  for (const button of document.querySelectorAll('#wallet button:not(#more)')) {
    button.classList.toggle('cc-primary', !on || button === wallet.firstElementChild);
  }
  activity.innerHTML = recent;
}
byId('prioritize').onchange = prioritize;
prioritize();
for (const button of document.querySelectorAll('#wallet button:not(#more)')) {
  button.onclick = () => {
    const label = button.textContent;
    const back = document.createElement('button');
    back.className = 'button cc-sm';
    back.textContent = 'Back to activity';
    back.onclick = () => { activity.innerHTML = recent; button.focus(); };
    activity.replaceChildren(document.createTextNode(examples[label]), back);
  };
}

const tracks = [
  [['Afterglow','Mira West','3:42'],['First light','Low Valley','4:05'],['Switchbacks','Ari Lane','2:56']],
  [['Overlook','Low Valley','10 songs'],['Daybreak','Ari Lane','8 songs'],['Northbound','Mira West','12 songs']],
  [['On the ridge','Walking mix','55 min'],['Slow mornings','Acoustic','42 min'],['Last train','Late night','68 min']]
];
const tabs = [...document.querySelectorAll('#motion [role=tab]')];
const library = byId('library');
const indicator = byId('indicator');
// Keep all three lists mounted so a quick reversal continues from the visible frame.
const panels = tracks.map((songs, index) => {
  const panel = index ? library.cloneNode(true) : library;
  panel.id = index ? 'library' + index : 'library';
  panel.setAttribute('aria-labelledby', tabs[index].id);
  tabs[index].setAttribute('aria-controls', panel.id);
  panel.inert = index !== 0;
  [...panel.children].forEach((row, i) => {
    const [title, artist, duration] = songs[i];
    row.querySelector('.metadata > span').textContent = title;
    row.querySelector('.artist').textContent = artist;
    row.lastElementChild.textContent = duration;
  });
  if (index) library.parentElement.append(panel);
  return panel;
});

let selected = 0;
const motion = byId('motion');
function placeIndicator() {
  const label = tabs[selected].firstElementChild.getBoundingClientRect();
  const bar = indicator.parentElement.getBoundingClientRect();
  const scale = label.width / indicator.offsetWidth;
  indicator.style.setProperty('--start', label.left - bar.left + 'px');
  indicator.style.setProperty('--span', scale);
}
const observer = new ResizeObserver(placeIndicator);
observer.observe(indicator.parentElement);
tabs.forEach(tab => observer.observe(tab));
placeIndicator();

function selectMusic(index) {
  if (selected === index) return;
  selected = index;
  tabs.forEach((tab, i) => {
    tab.tabIndex = i === index ? 0 : -1;
    tab.setAttribute('aria-selected', i === index);
    panels[i].inert = i !== index;
  });
  // Commit both targets in one style update, after measuring the new label.
  placeIndicator();
  library.parentElement.style.setProperty('--page', selected);
  motion.dataset.moving = '';
  for (const animation of indicator.getAnimations({subtree: true})) {
    if (animation.animationName === 'stretch-mark') animation.currentTime = 0;
  }
}
tabs.forEach((tab,i) => {
  tab.onclick = () => selectMusic(i);
  tab.onkeydown = event => {
    const next = {ArrowLeft:(i+2)%3, ArrowRight:(i+1)%3, Home:0, End:2}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    tabs[next].focus();
    selectMusic(next);
  };
});


// The orange mark remains unchanged. Compute contrast from the actual button RGB.
function updatePass() {
  const shade = +byId('shade').value;
  const hex = getComputedStyle(document.documentElement).getPropertyValue('--seed-own-orange').trim();
  const rgb = hex.match(/[\da-f]{2}/gi).map(pair => Math.round(parseInt(pair, 16) * (1 - shade / 100)));
  const paint = '#' + rgb.map(n => n.toString(16).padStart(2, '0')).join('');
  byId('reserve').style.setProperty('--pass-color', paint);
  const linear = rgb.map(n => n / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  const luminance = .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
  const ratio = byId('darkInk').checked ? (luminance + .05) / .05 : 1.05 / (.05 + luminance);
  byId('shadeValue').value = shade + '%';
  byId('shadeHex').textContent = paint.toUpperCase();
  byId('ratio').textContent = ratio.toFixed(2) + '∶1 · ' + (ratio >= 4.5 ? 'Meets AA' : 'Below AA');
  byId('ratio').toggleAttribute('data-low', ratio < 4.5);
}
byId('shade').oninput = byId('darkInk').onchange = updatePass;
updatePass();
byId('reserve').onclick = e => {
  e.currentTarget.textContent = e.currentTarget.textContent === 'Reserve pass' ? 'Reserved ✓' : 'Reserve pass';
};

function nameButton() {
  const primary = byId('primary').checked;
  const disabled = byId('disabledDemo').checked;
  const button = byId('namedButton');
  button.classList.toggle('cc-primary', primary);
  button.disabled = disabled;
  button.textContent = 'Save route';
  const parts = ['button', primary ? 'primary' : 'secondary', disabled ? 'disabled' : 'default'];
  parts.forEach((part, i) => byId('part' + i).textContent = part);
  byId('tokenName').textContent = parts.join('.');
}
byId('primary').onchange = byId('disabledDemo').onchange = nameButton;
byId('namedButton').onclick = e => {
  e.currentTarget.textContent = e.currentTarget.textContent === 'Save route' ? 'Saved ✓' : 'Save route';
};
nameButton();

const workspace = document.querySelector('.workspace');
const labels = workspace.querySelectorAll('span');
function resizeMarks() {
  const step = +byId('typeStep').value;
  const type = ['t-sm','t-body','t-lg','t-xl'][step];
  labels.forEach(label => label.className = type);
  byId('typeStepValue').value = '.' + type;
  const size = parseFloat(getComputedStyle(labels[0]).fontSize);
  const cell = parseFloat(getComputedStyle(document.querySelector('#scale .stage')).backgroundSize);
  const cells = byId('linked').checked ? size * 1.2 / cell : 1.5;
  workspace.style.setProperty('--symbol-cells', cells.toFixed(4));
  byId('scaleRatio').textContent = (cells * cell / size).toFixed(2) + '×';
}
byId('typeStep').oninput = byId('linked').onchange = resizeMarks;
window.addEventListener('resize', resizeMarks);
resizeMarks();

// Use one lattice across the page, including the dots behind each example.
// The image absorbs rounding in the two held cards, preserving their insets.
const field = document.querySelector('main');
const stages = [...field.querySelectorAll('.stage')];
function fitStudies() {
  const origin = field.getBoundingClientRect().left;
  const unit = parseFloat(getComputedStyle(stages[0]).backgroundSize);
  if (!unit) return;
  const delta = x => Math.round(x / unit) * unit - x;
  const writes = [];
  function set(el, key, value) {
    const next = value.toFixed(4) + 'px';
    if (el.style.getPropertyValue(key) !== next) writes.push(() => el.style.setProperty(key, next));
  }
  for (const stage of stages) {
    const box = stage.getBoundingClientRect();
    set(stage, '--grid-x', delta(box.left - origin) - unit / 2);
    set(stage, '--grid-y', delta(box.top + scrollY) - unit / 2);
    const card = stage.querySelector('.card');
    if (!card) continue;
    const rect = card.getBoundingClientRect();
    const group = stage.firstElementChild;
    const previous = key => parseFloat(group.style.getPropertyValue(key)) || 0;
    const height = rect.height - previous('--grid-extra');
    const extra = delta(height);
    if (Math.abs(extra - previous('--grid-extra')) > .1) set(group, '--grid-extra', extra);
    const left = delta(rect.left - origin - previous('--snap-left'));
    const top = delta(rect.top + scrollY - previous('--snap-top'));
    set(group, '--snap-left', left);
    set(group, '--snap-top', top);
  }
  writes.forEach(write => write());
}
let gridFrame;
function queueGrid() {
  cancelAnimationFrame(gridFrame);
  gridFrame = requestAnimationFrame(fitStudies);
}
const studyObserver = new ResizeObserver(queueGrid);
document.querySelectorAll('header, main, .intro, section, .stage, .stage .card, .keys').forEach(el => studyObserver.observe(el));
window.addEventListener('resize', queueGrid);
fitStudies();

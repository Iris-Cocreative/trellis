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
      else if (section.id === 'choices') showControls(mode);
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

function showRange(id, label) {
  const input = byId(id);
  byId(id + 'Value').value = label;
  input.setAttribute('aria-valuetext', label);
  input.style.setProperty('--range-at', (input.valueAsNumber - input.min) / (input.max - input.min));
}
function castShadows() {
  const position = byId('lamp').valueAsNumber;
  const scene = document.querySelector('#light .lesson');
  scene.style.setProperty('--source', (50 + position / 2) + '%');
  scene.style.setProperty('--throw', -position / 100);
  showRange('lamp', position === 0 ? 'Center' : Math.abs(position) + (position < 0 ? '% left' : '% right'));
}
byId('lamp').oninput = castShadows;
castShadows();

let startedAt = null;
let misses = 0;
const target = byId('hitDot');
function endTrial(status) {
  startedAt = null;
  target.setAttribute('aria-disabled', 'true');
  byId('attempt').textContent = status;
}
function setTarget() {
  const diameter = byId('hitSize').valueAsNumber;
  showRange('hitSize', diameter + ' cells');
  target.style.setProperty('--diameter', diameter);
  endTrial('Ready');
}
byId('hitSize').oninput = setTarget;
byId('showHit').onchange = () => endTrial('Ready');
setTarget();
byId('beginTap').onclick = () => {
  startedAt = performance.now();
  misses = 0;
  target.setAttribute('aria-disabled', 'false');
  byId('attempt').textContent = 'Hit the dot';
};
document.querySelector('.arena').onclick = event => {
  if (startedAt === null || event.target === byId('beginTap')) return;
  if (event.target !== target) {
    byId('attempt').textContent = ++misses + (misses === 1 ? ' miss' : ' misses');
    return;
  }
  const elapsed = Math.round(performance.now() - startedAt);
  byId('lastTap').textContent = byId('hitSize').value + ' cells · ' + elapsed + ' ms';
  endTrial(misses ? misses + (misses === 1 ? ' miss' : ' misses') : 'First try');
};

const atlas = document.querySelector('.atlas');
const landmarks = [...document.querySelectorAll('.landmarks button')];
let activePin = landmarks[0];
function updateAtlas() {
  const zoom = byId('magnify').valueAsNumber / 100;
  showRange('magnify', zoom.toFixed(2) + '×');
  atlas.style.setProperty('--zoom', zoom);
  let offMap = false;
  for (const [axis, extent] of [['x', 360], ['y', 230]]) {
    if (!byId('pinZoom').checked && Math.abs(activePin.dataset[axis] / extent - .5) * zoom > .5) offMap = true;
    const point = activePin.dataset[axis] * 100 / extent + '%';
    atlas.style.setProperty('--p' + axis, point);
    atlas.style.setProperty('--o' + axis, byId('pinZoom').checked ? point : '50%');
  }
  for (const button of landmarks) {
    button.classList.toggle('cc-primary', button === activePin);
    button.setAttribute('aria-pressed', button === activePin);
  }
  byId('landmark').textContent = activePin.textContent + (offMap ? ' · Out of view' : '');
}
landmarks.forEach(button => button.onclick = () => {
  activePin = button;
  updateAtlas();
});
byId('magnify').oninput = byId('pinZoom').onchange = updateAtlas;
updateAtlas();

// Sample the browser's own easing function so the scrubber and replay agree.
const lanes = [...document.querySelectorAll('.lane')];
const timingStyle = getComputedStyle(byId('timing'));
const curve = new KeyframeEffect(null, [], {
  duration: 100, fill: 'both', easing: timingStyle.getPropertyValue('--ease-out').trim()
});
const sampleCurve = new Animation(curve);
const durationToken = timingStyle.getPropertyValue('--dur-in-slow').trim();
const normalTime = parseFloat(durationToken) * (durationToken.endsWith('ms') ? 1 : 1000);
const raceTime = () => normalTime * (byId('slowRace').checked ? 6 : 1);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let raceFrame;
function displayTime(percent) {
  sampleCurve.currentTime = percent;
  byId('moment').value = Math.round(percent);
  showRange('moment', Math.round(percent) + '%');
  byId('elapsed').textContent = Math.round(percent * raceTime() / 100) + ' / ' + raceTime() + ' ms';
  const positions = [percent, curve.getComputedTiming().progress * 100];
  lanes.forEach((lane, i) => {
    lane.style.setProperty('--position', positions[i] + '%');
    lane.querySelector('strong').textContent = Math.round(positions[i]) + '%';
  });
}
function freezeTime(percent) {
  cancelAnimationFrame(raceFrame);
  displayTime(percent);
}
byId('moment').oninput = () => freezeTime(byId('moment').valueAsNumber);
byId('halfway').onclick = () => freezeTime(50);
byId('slowRace').onchange = () => freezeTime(byId('moment').valueAsNumber);
function useMotionPreference() {
  freezeTime(50);
  byId('race').textContent = reduced.matches ? 'Step 25%' : 'Play both';
}
reduced.onchange = useMotionPreference;
useMotionPreference();
byId('race').onclick = () => {
  if (reduced.matches) {
    const current = byId('moment').valueAsNumber;
    freezeTime(current === 100 ? 0 : Math.min(current + 25, 100));
    return;
  }
  freezeTime(0);
  const start = performance.now();
  function advance(now) {
    const percent = Math.min(100, Math.max(0, now - start) * 100 / raceTime());
    displayTime(percent);
    if (percent < 100) raceFrame = requestAnimationFrame(advance);
  }
  raceFrame = requestAnimationFrame(advance);
};

function centerPlay() {
  const amount = byId('nudge').value + '%';
  showRange('nudge', amount);
  byId('optics').style.setProperty('--nudge', amount);
}
byId('nudge').oninput = centerPlay;
centerPlay();

// Hourly counts are illustrative. Use one series for the line, labels and readout.
const plot = document.querySelector('.plot');
const trailSeries = [
  ['Ridge', 'accent', [17, 25, 47, 38, 59, 53, 65, 72, 69]],
  ['Glen', 'kind-event', [41, 53, 35, 50, 70, 68, 48, 35, 42]],
  ['Lake', 'kind-group', [11, 18, 28, 41, 33, 24, 38, 29, 16]]
].map(([name, token, data]) => {
  const color = 'var(--' + token + ')';
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  line.setAttribute('points', data.map((count,i) => (i * 37.5) + ',' + (150 - count * 1.75)).join(' '));
  line.setAttribute('fill', 'none');
  line.setAttribute('stroke', color);
  line.setAttribute('stroke-width', 3);
  line.setAttribute('stroke-linejoin', 'round');
  line.setAttribute('vector-effect', 'non-scaling-stroke');
  const dot = document.createElementNS(line.namespaceURI, 'circle');
  dot.setAttribute('r', 5);
  dot.setAttribute('fill', color);
  dot.setAttribute('stroke', 'var(--white)');
  dot.setAttribute('stroke-width', 2);
  plot.querySelector('svg').append(line, dot);
  const key = document.createElement('span');
  const end = document.createElement('strong');
  const reading = document.createElement('span');
  for (const el of [key, end, reading]) {
    el.textContent = name;
    el.style.setProperty('--series', color);
  }
  end.style.setProperty('--end', (150 - data.at(-1) * 1.75) / 1.6 + '%');
  end.setAttribute('aria-hidden', 'true');
  document.querySelector('.trail-key').append(key);
  plot.append(end);
  const count = document.createElement('strong');
  reading.append(count);
  document.querySelector('.readings').append(reading);
  return { data, dot, count };
});
function readTrails() {
  const hour = byId('hour').valueAsNumber;
  const x = (hour - 8) * 37.5;
  showRange('hour', hour === 12 ? 'Noon' : hour % 12 + (hour < 12 ? ' am' : ' pm'));
  byId('cursorTime').setAttribute('d', 'M' + x + ' 0V160');
  for (const { data, dot, count } of trailSeries) {
    count.textContent = data[hour - 8];
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', 150 - data[hour - 8] * 1.75);
  }
}
byId('hour').oninput = readTrails;
readTrails();

// Simulate a delayed response without making a network request.
let loadTimer;
const story = document.querySelector('.story');
function showShift() {
  const title = story.querySelector('.metadata');
  const before = title.offsetTop;
  story.removeAttribute('data-waiting');
  const movement = title.offsetTop - before;
  byId('jump').textContent = movement + ' px shift';
  byId('loadStatus').textContent = 'Loaded';
}
function replayPhoto() {
  clearTimeout(loadTimer);
  story.setAttribute('data-waiting', '');
  byId('loadStatus').textContent = 'Loading…';
  byId('jump').textContent = 'Waiting for image';
  loadTimer = setTimeout(showShift, 1300);
}
byId('reserveSpace').onchange = byId('loadPhoto').onclick = replayPhoto;
function measureStory() {
  if (story.hasAttribute('data-waiting')) return;
  story.setAttribute('data-waiting', '');
  showShift();
}
new ResizeObserver(measureStory).observe(story);
measureStory();

// Unit step response, at rest at t = 0. Both views use this exact solution.
let springFrame;
const rail = document.querySelector('.springRail');
const springSeconds = 3;
function response(t) {
  const z = byId('damping').valueAsNumber / 100;
  const u = 15 * t;
  if (z === 1) return 1 - (1 + u) * Math.exp(-u);
  const b = Math.sqrt(Math.abs(1 - z * z));
  const c = z < 1 ? Math.cos : Math.cosh;
  const s = z < 1 ? Math.sin : Math.sinh;
  return 1 - Math.exp(-z * u) * (c(b * u) + z / b * s(b * u));
}
function placeSpring(t) {
  const value = response(t);
  rail.style.setProperty('--spring-x', value * 55 + '%');
  byId('tracer').setAttribute('cx', 360 * t / springSeconds);
  byId('tracer').setAttribute('cy', 136 - 72 * value);
}
function drawSpring() {
  cancelAnimationFrame(springFrame);
  const z = byId('damping').valueAsNumber / 100;
  showRange('damping', z.toFixed(2));
  byId('regime').textContent = z < 1 ? 'Underdamped' : z === 1 ? 'Critical damping' : 'Overdamped';
  const peak = z < 1 ? 100 * Math.exp(-Math.PI * z / Math.sqrt(1 - z * z)) : 0;
  byId('peak').textContent = (peak > 0 && peak < 1 ? '<1' : Math.round(peak)) + '% overshoot';
  byId('trajectory').setAttribute('d', Array.from({length:361}, (_, x) =>
    (x ? 'L' : 'M') + x + ' ' + (136 - 72 * response(x / 360 * springSeconds)).toFixed(2)).join(''));
  placeSpring(z < 1 ? Math.min(.55, Math.PI / (15 * Math.sqrt(1 - z * z))) : .5);
}
function releaseSpring() {
  cancelAnimationFrame(springFrame);
  const start = performance.now();
  const step = now => {
    const t = Math.min(springSeconds, Math.max(0, now - start) / 1000);
    placeSpring(t);
    if (t < springSeconds) springFrame = requestAnimationFrame(step);
  };
  step(start);
}
function springPreference() {
  drawSpring();
  byId('launchSpring').textContent = reduced.matches ? 'Step 50 ms' : 'Release';
}
byId('damping').oninput = drawSpring;
byId('critical').onclick = () => {
  byId('damping').value = 100;
  drawSpring();
  if (!reduced.matches) releaseSpring();
};
byId('launchSpring').onclick = () => {
  if (!reduced.matches) return releaseSpring();
  const t = Number(byId('tracer').getAttribute('cx')) / 360 * springSeconds;
  placeSpring(t >= springSeconds ? 0 : Math.min(springSeconds, t + .05));
};
reduced.addEventListener('change', springPreference);
springPreference();

// 19 · Count lines from rendered text ranges without changing the wrap.
const headline = byId('headline');
function countWords() {
  const lines = new Map();
  const range = document.createRange();
  for (const word of headline.textContent.matchAll(/\S+/g)) {
    range.setStart(headline.firstChild, word.index);
    range.setEnd(headline.firstChild, word.index + word[0].length);
    const top = Math.round(range.getBoundingClientRect().top);
    lines.set(top, (lines.get(top) || 0) + 1);
  }
  byId('wordCounts').textContent = [...lines.values()].join(' · ');
}
function changeMeasure() {
  const measure = byId('measureTitle').value + '%';
  showRange('measureTitle', measure);
  headline.parentElement.style.setProperty('--measure-title', measure);
  countWords();
}
byId('measureTitle').oninput = changeMeasure;
byId('wrapTitle').onchange = countWords;
new ResizeObserver(countWords).observe(headline);
document.fonts.ready.then(countWords);
changeMeasure();

// 20–22 · A single control drives both the diagram and its measurements.
function mixSamples() {
  const value = byId('blend').value + '%';
  showRange('blend', value);
  byId('mixing').style.setProperty('--blend', value);
}
byId('blend').oninput = mixSamples;
mixSamples();

function cropLandscape() {
  const value = byId('focusX').value + '%';
  showRange('focusX', value);
  byId('crop').style.setProperty('--focus-x', value);
}
byId('focusX').oninput = cropLandscape;
byId('findSun').onclick = () => {
  // The sun is at x=208 in the 300-unit source image.
  byId('focusX').value = Math.round(100 * (208 / 300 - 2 / 9) / (5 / 9));
  cropLandscape();
};
cropLandscape();

function chartBars() {
  const base = byId('barStart').valueAsNumber;
  showRange('barStart', String(base));
  const values = [80,96];
  document.querySelectorAll('.barPlot i').forEach((bar,i) =>
    bar.style.setProperty('--fill', (values[i] - base) / (100 - base) * 100 + '%'));
  document.querySelectorAll('.barTicks span').forEach((tick,i) =>
    tick.textContent = base + (100 - base) * i / 2);
  byId('barRatio').textContent = ((values[1] - base) / (values[0] - base)).toFixed(2) + '×';
}
byId('barStart').oninput = chartBars;
byId('zeroBars').onclick = () => {
  byId('barStart').value = 0;
  chartBars();
};
chartBars();

// 23 · Keep the user's input through validation. Nothing is submitted.
const partySize = byId('partySize');
function validateParty() {
  const input = partySize.value.trim();
  const valid = /^[1-6]$/.test(input);
  partySize.setAttribute('aria-invalid', String(!valid));
  byId('partyHint').textContent = valid ? 'Group saved for ' + input + '.' :
    byId('explainError').checked ? 'Enter a whole number from 1 to 6.' : 'Invalid number';
  return valid;
}
byId('partyForm').onsubmit = event => {
  event.preventDefault();
  if (!validateParty()) partySize.focus();
};
partySize.oninput = () => {
  partySize.removeAttribute('aria-invalid');
  byId('partyHint').textContent = 'Save to check the group size.';
};
byId('explainError').onchange = () => {
  if (partySize.getAttribute('aria-invalid') === 'true') validateParty();
};
byId('partyForm').onreset = () => requestAnimationFrame(validateParty);

// 24 · Keep each removed item in its original slot for a reversible demo.
const savedRows = [...document.querySelectorAll('.savedTrails > div')];
const removedRows = [];
const undoButton = byId('restoreTrail');
function reportTrails(message) {
  byId('trailStatus').textContent = message;
  undoButton.hidden = !removedRows.length || !byId('offerUndo').checked;
}
savedRows.forEach(row => {
  row.querySelector('button').onclick = () => {
    row.hidden = true;
    removedRows.push(row);
    reportTrails(row.querySelector('strong').textContent + ' removed');
    const next = savedRows.find(item => !item.hidden);
    (undoButton.hidden ? next?.querySelector('button') || byId('resetTrails') : undoButton).focus({preventScroll:true});
  };
});
undoButton.onclick = () => {
  const row = removedRows.pop();
  row.hidden = false;
  reportTrails(row.querySelector('strong').textContent + ' restored');
  if (undoButton.hidden) row.querySelector('button').focus({preventScroll:true});
};
function resetTrails() {
  removedRows.length = 0;
  savedRows.forEach(row => row.hidden = false);
  reportTrails('3 trails saved');
}
byId('offerUndo').onchange = byId('resetTrails').onclick = resetTrails;

// 25 · Start each new sort at the currently visible positions.
const hikes = document.querySelector('.hikes');
const hikeRows = [...hikes.children];
hikeRows[0].dataset.beacon = '';
let byDistance = false;
const studyEase = getComputedStyle(hikes).getPropertyValue('--ease-out').trim();
function stopRows() {
  hikeRows.forEach(row => row.getAnimations().forEach(animation => animation.cancel()));
}
byId('animateOrder').onchange = stopRows;
byId('sortHikes').onclick = event => {
  const before = hikeRows.map(row => row.getBoundingClientRect().top);
  stopRows();
  byDistance = !byDistance;
  const order = hikeRows.slice();
  if (byDistance) order.sort((a,b) => parseFloat(a.lastElementChild.textContent) - parseFloat(b.lastElementChild.textContent));
  hikes.append(...order);
  event.currentTarget.textContent = byDistance ? 'Sort by name' : 'Sort by distance';
  if (reduced.matches || !byId('animateOrder').checked) return;
  const offsets = hikeRows.map((row,i) => before[i] - row.getBoundingClientRect().top);
  hikeRows.forEach((row,i) => row.animate([
    {transform: 'translateY(' + offsets[i] + 'px)'}, {transform:'translateY(0)'}
  ], {duration: 520, easing: studyEase}));
};

// 26 · The timing diagram remains useful even with motion disabled.
const prints = [...document.querySelectorAll('.gallery > div')];
const bars = prints.map(() => byId('stagger').querySelector('.delayDiagram').appendChild(document.createElement('i')));
function planPrints(play = false) {
  const delay = byId('lag').valueAsNumber;
  const origin = byId('fromMiddle').checked ? 2 : 0;
  const last = (4 - origin) * delay;
  const total = normalTime + last;
  showRange('lag', delay + ' ms');
  byId('totalTime').textContent = total + ' ms total';
  byId('waitTime').textContent = 'Last start · ' + last + ' ms';
  byId('playPrints').disabled = reduced.matches;
  prints.forEach((print,i) => {
    const offset = Math.abs(i - origin) * delay;
    bars[i].style.setProperty('--start-share', offset / total * 100 + '%');
    bars[i].style.setProperty('--duration-share', normalTime / total * 100 + '%');
    print.getAnimations().forEach(animation => animation.cancel());
    if (play && !reduced.matches) print.animate([
      {opacity:0, transform:'translateY(25%)'}, {opacity:1, transform:'translateY(0)'}
    ], {duration: normalTime, delay: offset, fill: 'backwards', easing: studyEase});
  });
}
byId('lag').oninput = () => planPrints();
byId('lag').onchange = byId('playPrints').onclick = byId('fromMiddle').onchange = () => planPrints(true);
reduced.addEventListener('change', () => {
  stopRows();
  planPrints();
});
planPrints();

// 27 · Strength controls the color cue independently of shape.
function tintRows() {
  const mix = byId('rowStrength').value + '%';
  byId('similarity').style.setProperty('--strength', mix);
  showRange('rowStrength', mix);
}
byId('rowStrength').oninput = tintRows;
tintRows();

// 28 · Seat names and availability stay accessible in either visual mode.
const seatMap = document.querySelector('.seatMap');
const seats = [];
for (let row = 1; row <= 5; row++) {
  for (const letter of 'AB CD') {
    if (letter === ' ') {
      const aisle = document.createElement('span');
      aisle.textContent = row;
      seatMap.append(aisle);
      continue;
    }
    const seat = document.createElement('button');
    const id = row + letter;
    const side = 'AD'.includes(letter) ? 'window' : 'aisle';
    seat.disabled = ['1A','1C','2B','2D','3C','4A','4B','5D'].includes(id);
    seat.setAttribute('aria-label', id + ', ' + side + (seat.disabled ? ', taken' : ', free'));
    if (!seat.disabled) seat.setAttribute('aria-pressed', 'false');
    seat.onclick = () => {
      for (const other of seats) {
        if (!other.disabled) other.setAttribute('aria-pressed', String(other === seat));
        other.textContent = other === seat ? id : '';
      }
      byId('seatChoice').textContent = id + ' · ' + side;
    };
    seatMap.append(seat);
    seats.push(seat);
  }
}

// 29 · The same four controls switch between icons and labeled icons.
const views = [...document.querySelectorAll('.guideTools button')];
const viewDescriptions = ['Three routes start near the station.', 'Pine loop and River path are accessible by train.', 'North ridge requires a day permit.', 'Walkers recommend the ridge at sunrise.'];
views.forEach((button,i) => {
  button.setAttribute('aria-pressed', 'false');
  button.onclick = () => {
    for (const view of views) {
      view.classList.toggle('cc-primary', view === button);
      view.classList.toggle('cc-ghost', view !== button);
      view.setAttribute('aria-pressed', String(view === button));
    }
    document.querySelector('.guideResult strong').textContent = button.getAttribute('aria-label');
    document.querySelector('.guideResult span').textContent = viewDescriptions[i];
  };
});

// 30 · Read the layout that CSS selected, including at fractional cell sizes.
const storyFrame = document.querySelector('.storyFrame');
function reportFrame() {
  const cells = storyFrame.getBoundingClientRect().width / parseFloat(getComputedStyle(storyFrame).fontSize);
  byId('frameMeasure').textContent = Math.round(cells) + ' cells';
  byId('frameMode').textContent = getComputedStyle(storyFrame.firstElementChild).gridTemplateColumns.includes(' ') ? 'Side by side' : 'Stacked';
}
function fitStory() {
  const width = byId('storyWidth').value + '%';
  showRange('storyWidth', width);
  storyFrame.style.setProperty('--story-width', width);
  reportFrame();
}
byId('storyWidth').oninput = fitStory;
byId('adaptStory').onchange = reportFrame;
new ResizeObserver(reportFrame).observe(storyFrame);
fitStory();

// 31 · Test a live pointer or a repeatable diagonal in the same coordinate space.
const flyout = document.querySelector('.flyout');
const categoryRows = [...flyout.querySelectorAll('button')];
const places = [['Ridge','Forest','Lakeside'],['Cabins','Lodges','Camping'],['Kayak','Walking','Cycling']];
let menuFrame, menuTimer, menuIndex = 0;
let anchorX = 17, anchorY = 100 / 6;
function openCategory(index) {
  menuIndex = index;
  categoryRows.forEach((row,i) => {
    row.classList.toggle('cc-primary', i === index);
    row.classList.toggle('cc-ghost', i !== index);
    row.setAttribute('aria-pressed', String(i === index));
  });
  flyout.querySelectorAll('.destinations span').forEach((item,i) => item.textContent = places[index][i]);
  byId('menuOutcome').textContent = categoryRows[index].textContent + ' open · ' + places[index][2] + ' available';
}
function setAnchor(x,y) {
  anchorX = x;
  anchorY = y;
  flyout.querySelector('polygon').setAttribute('points', x + ',' + y + ' 45,0 45,100');
}
function inCorridor(x,y) {
  if (!byId('safeMenu').checked || x < anchorX || anchorX >= 45) return false;
  const progress = (x - anchorX) / (45 - anchorX);
  return y >= anchorY * (1 - progress) && y <= anchorY + (100 - anchorY) * progress;
}
function stopMenu() {
  clearTimeout(menuTimer);
  cancelAnimationFrame(menuFrame);
}
function previewMenu(percent) {
  flyout.removeAttribute('data-live');
  setAnchor(17, 100 / 6);
  byId('pathStep').value = percent;
  showRange('pathStep', Math.round(percent) + '%');
  const x = 17 + 55 * percent / 100;
  const y = (1 + 4 * percent / 100) * 100 / 6;
  flyout.style.setProperty('--pointer-x', x + '%');
  flyout.style.setProperty('--pointer-y', y + '%');
  const index = y < 100 / 3 || inCorridor(x,y) ? 0 : 1;
  if (menuIndex !== index) openCategory(index);
}
categoryRows.forEach((button,i) => button.onclick = () => {
  stopMenu();
  flyout.dataset.live = '';
  setAnchor(17, (i + .5) * 100 / 3);
  openCategory(i);
});
flyout.onpointermove = event => {
  if (event.pointerType === 'touch') return;
  stopMenu();
  flyout.dataset.live = '';
  const rect = flyout.getBoundingClientRect();
  const x = (event.clientX - rect.left) * 100 / rect.width;
  const y = (event.clientY - rect.top) * 100 / rect.height;
  if (x >= 45) return;
  const next = Math.max(0,Math.min(2,Math.floor(y * 3 / 100)));
  const enter = () => {
    if (next !== menuIndex) openCategory(next);
    setAnchor(x,y);
  };
  if (next !== menuIndex && inCorridor(x,y)) menuTimer = setTimeout(enter, 320);
  else enter();
};
flyout.onpointerleave = () => clearTimeout(menuTimer);
byId('safeMenu').onchange = byId('pathStep').oninput = () => {
  stopMenu();
  previewMenu(byId('pathStep').valueAsNumber);
};
byId('runPath').onclick = () => {
  stopMenu();
  if (reduced.matches) {
    const current = byId('pathStep').valueAsNumber;
    return previewMenu(current === 100 ? 0 : Math.min(100, current + 25));
  }
  const start = performance.now();
  function travel(now) {
    const p = Math.min(100, Math.max(0, now - start) / 14);
    previewMenu(p);
    if (p < 100) menuFrame = requestAnimationFrame(travel);
  }
  travel(start);
};
openCategory(0);
previewMenu(45);

// 32 · Never expose the visual overshoot as a value.
const rubber = document.querySelector('.rubber');
const railBox = rubber.firstElementChild;
let volume = 72, releaseTimer;
function setVolume(raw, returning = false) {
  const resistance = byId('resistance').valueAsNumber;
  const bounded = Math.min(100,Math.max(0,raw));
  volume = Math.round(bounded);
  const delta = raw - bounded;
  const stretch = byId('giveTrack').checked ? Math.sign(delta) * 8 * (1 - Math.exp(-Math.abs(delta) / (4 * resistance))) : 0;
  rubber.toggleAttribute('data-return', returning);
  rubber.style.setProperty('--volume', volume + '%');
  rubber.style.setProperty('--pull', stretch + '%');
  rubber.style.setProperty('--knob', stretch < 0 ? '0%' : '100%');
  rubber.setAttribute('aria-valuenow', volume);
  rubber.setAttribute('aria-valuetext', volume + '%');
  byId('volumeText').textContent = volume + '%';
  byId('extraPull').textContent = stretch ? Math.abs(stretch).toFixed(1) + '% extra' : delta ? 'At limit' : 'At rest';
}
function dragVolume(event) {
  const rect = railBox.getBoundingClientRect();
  setVolume((event.clientX - rect.left) / rect.width * 100);
}
rubber.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  clearTimeout(releaseTimer);
  rubber.setPointerCapture(event.pointerId);
  dragVolume(event);
};
rubber.onpointermove = event => {
  if (rubber.hasPointerCapture(event.pointerId)) dragVolume(event);
};
rubber.onlostpointercapture = () => setVolume(volume,true);
rubber.onkeydown = event => {
  const value = {Home:0,End:100,ArrowRight:volume+1,ArrowLeft:volume-1,ArrowUp:volume+1,ArrowDown:volume-1}[event.key];
  if (value === undefined) return;
  event.preventDefault();
  clearTimeout(releaseTimer);
  setVolume(Math.max(0,Math.min(100,value)));
};
byId('pullEnd').onclick = () => {
  clearTimeout(releaseTimer);
  setVolume(120);
  releaseTimer = setTimeout(() => setVolume(100,true), 750);
};
byId('giveTrack').onchange = byId('resistance').oninput = () => {
  clearTimeout(releaseTimer);
  showRange('resistance', byId('resistance').value + ' / 8');
  setVolume(volume);
};
byId('resistance').oninput();
function pathPreference() {
  stopMenu();
  byId('runPath').textContent = reduced.matches ? 'Step path' : 'Replay path';
}
reduced.addEventListener('change',pathPreference);
pathPreference();


// 33 · Both forms read the same local selections. Continue only previews them.
const teamSizes = ['1–3', '4–10', '11–25', '26–50', '51+'];
const workspaceTools = ['Claude', 'Cursor', 'ChatGPT', 'Dovetail', 'Figma', 'Framer', 'Notion', 'Slack'];
const pickedTools = new Set(['Cursor', 'Figma', 'Framer']);
const teamSelect = byId('teamSelect');
const toolsMenu = byId('toolsMenu');
const reviewSetup = byId('reviewSetup');

function choiceRow(parent, label, type) {
  const row = document.createElement('label');
  row.className = 'choice';
  const control = document.createElement('input');
  control.type = type;
  control.value = label;
  const text = document.createElement('span');
  text.className = 'choice-label';
  text.textContent = label;
  row.append(control, text);
  parent.append(row);
  return control;
}
const teamRadios = teamSizes.map(size => {
  teamSelect.add(new Option(size, size));
  const radio = choiceRow(byId('teamOptions'), size, 'radio');
  radio.name = 'teamSize';
  radio.onchange = () => { teamSelect.value = size; };
  return radio;
});
teamSelect.onchange = () => { teamRadios[teamSelect.selectedIndex].checked = true; };
teamSelect.selectedIndex = 2;
teamSelect.onchange();

const toolPairs = workspaceTools.map(tool => {
  const checkbox = choiceRow(byId('toolOptions'), tool, 'checkbox');
  const chip = document.createElement('button');
  chip.className = 'button cc-outline';
  chip.textContent = tool;
  byId('toolChips').append(chip);
  chip.onclick = () => checkbox.click();
  checkbox.onchange = () => {
    if (checkbox.checked) pickedTools.add(tool);
    else pickedTools.delete(tool);
    syncToolChoices();
  };
  return { checkbox, chip, tool };
});
function syncToolChoices() {
  for (const {checkbox, chip, tool} of toolPairs) {
    checkbox.checked = pickedTools.has(tool);
    chip.setAttribute('aria-pressed', String(checkbox.checked));
  }
  const n = pickedTools.size;
  byId('toolsSummary').textContent = n ? n + (n === 1 ? ' tool selected' : ' tools selected') : 'Select tools';
}
function reviewChoices(review) {
  toolsMenu.open = false;
  byId('setupFields').hidden = review;
  const summary = byId('setupReview');
  summary.hidden = !review;
  reviewSetup.textContent = review ? 'Edit answers' : 'Continue';
  if (!review) return;
  const size = document.createElement('strong');
  size.textContent = teamSelect.value + ' people';
  const tools = document.createElement('span');
  tools.textContent = workspaceTools.filter(tool => pickedTools.has(tool)).join(' · ') || 'No tools selected';
  summary.replaceChildren(size, tools);
}
reviewSetup.onclick = () => reviewChoices(byId('setupReview').hidden);
function showControls(mode) {
  reviewChoices(false);
  byId('teamMenu').hidden = mode !== 'menus';
  byId('teamList').hidden = mode === 'menus';
  toolsMenu.hidden = mode === 'chips';
  byId('toolChips').hidden = mode !== 'chips';
  byId('toolsPrompt').textContent = mode === 'chips' ? 'Which tools do you use?' : 'Tools';
  byId('choiceNote').textContent = {
    menus: 'Open each menu to find out what’s available and how many answers you can choose.',
    radios: 'All five team sizes are visible. Choosing a new size replaces the old one.',
    chips: 'Change the team size, then add a tool. Only the tools let you keep your previous picks.'
  }[mode];
}
syncToolChoices();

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

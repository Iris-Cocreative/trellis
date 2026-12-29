# Trellis tests

They run in CI on every push and pull request (`.github/workflows/test.yml`), in Chromium and WebKit.

| Test | What it proves |
|---|---|
| `contract.js` | No browser. Every class in `core.css` is in the README's Public API; product layers only set variables on `:root` (every layer in `examples/`, the scopes study's in `experiments/scopes/`, and any path given as an argument); every knob is in `product.template.css` with core's default; the generated tokens in `core.css` are exactly what `tokens.json` makes, and no web unit is in the token file; every text role, the accent and its ink, each status as a line, and every stage's ink, meet their contrast floors in both themes, and the label of every filled control does in every state, hovered, pressed and selected (D120), for core and every product layer and scope (WCAG AA, with `math.js` doing the same arithmetic as `core.css`); the light theme is skipped only for a scope whose rule asks for the dark one, and that is checked on layers that fail by day, at night and in neither; a product's own colors are found and held, and for about 6,900 colors across sRGB an ink, a solid label and a tint read; the palette's numbers are read with their signs on every scope, and refused under their floors; text and the second ink read on a chosen card's ground (D116), in every layer and scope and for 48 accents; the words and the second ink read on a chat bubble's ground, others' and your own (D122), in every layer and scope and for 48 accents, and core draws the ground the check computes; the package exports what it should and carries its license; `math.js` has no DOM, carries the token source's seed and reproduces the README's worked examples; `settle.js` loads on a server. It reads files with either line ending. |
| `lightning.js` | No browser. `core.css`, the template and every example layer parse in Lightning CSS with error recovery off, plain and minified, as Next.js, Vite and Parcel parse an app's CSS: a browser skips a rule it can't read, a bundler stops the build. And the order of the layers and the newer features (`calc-size()`, `text-box`, the customizable select, registered properties) come out the other side. Needs the `lightningcss` module: `LIGHTNINGCSS=/path/to/node_modules/lightningcss`; without it the test says it was skipped, and CI installs a pinned one and requires it. |
| `align.js` | Every edge lands on a cell line: a headline's last baseline, the top of every other text block that stacks, the top and left of every box, and every block in the `.prose` post, read from its bare tag. Text in a row (D124) hangs from a line or is centered in what holds it. Also fails a block that collapsed, a block past its column, a region that scrolls sideways with no way in for a keyboard (a `tabindex`, something focusable in it, or a textarea that can take focus), sideways scroll past the width it was given and console errors. Opens every `details` and measures again. On the specimen's band in the opposite scheme (D96) it also reads every color role and compares it with the page's own in that theme, finds the band's ground in the pixels, and holds each role's floor and 4.5:1 on every piece of text in it. It holds every eyebrow on the specimen, and the labels colored like them, at 4.5:1 on the ground under it, in both themes of the layer it opened. |
| `pixel.js` | Lines are planes: each card's edge covers the same device pixels as the grid line it stands on, one CSS pixel (3 device pixels) wide; a chosen card's two-line edge (D116) covers them too. |
| `layout.js` | What a position check can't see: a card's padding is equal by default and each of its two knobs moves one direction alone; a small padding on a very round card is raised to clear its corner, and bleeding media still meets its edges; a list row is whole cells and its rule adds no height; the same shell markup is a column in a wide box and a tab bar in a narrow one; a shell keeps a column for an aside only when it has one, and a side column's brand is not in the tab bar; prose in a message's bubble has the width of its words, and a message keeps its typed line breaks; a cover's media reaches both screen edges with no sideways scroll; a board scrolls; inputs meet the touch target and 16px type on touch; a modal and a sheet really open, lock the page, sit where they should and undo it all on close; a mark in a list row sits on the middle of its first line's capitals; a ring dot keeps its box and its line; each kind of icon draws the ink it should, at each weight, and an icon of old as it did (D118); a product's own color reads on its tag, its dot, a part of an app's own and a button, in both themes, and draws in forced colors; a card's link covers the card while its own button and tag keep their clicks, and its focus ring is drawn round the card; an image fills its frame at its focal point, and a bleeding frame meets its card's edges and corners; on a full bleed, in both themes, a control with no fill of its own reads on the scrim (its ground taken from the pixels), at rest, hovered, pressed and focused, and one with a fill or on a surface is as it is elsewhere; a long tag in a member tile stops at the tile's padding; a button's kinds, its outline and a quiet tag read at 4.5:1 as drawn, on every ground, in both themes, keep a button's box and take its disabled state; every control with a fill of its own (each filled kind alone and selected, a button in a product's own color, a solid tag in every kind, status, stage and the neutral) reads at 4.5:1 at rest, hovered and pressed under the pointer, each state a hundredth of OKLab from the one before (D120); a count sits on its icon button's corner at every size and covers no icon or neighbor at 312% text; a bar is opaque unless told otherwise and its words hold over black and white at 85%; a product's face for code and dense corner reach what they name; an invalid field's edge, and an invalid choice's, checked or touched included, is the alert's at rest and under the pointer, and the system's Mark in forced colors; a field with something in its box is the input's own box in every state, its control reaches every point of it but a button, its words stay half a cell off the slots in both directions and at 312% text, the browser's spinner and clear stay between them, and a unit's capitals are level with the value's, read from a screenshot; a card that is a choice is its label's at every point but its own controls', takes the arrows, Space, a press and a tap, is lit when chosen and quiet when disabled, rings as one, and its inks read on the lit ground at three levels in both themes; at 340% text a choice's wrapped label is marked, its lines clear each other and its row is whole cells; at 312% text the specimen's options cards grow with their type in whole cells, stay on the screen and cut off no label that fits it; clamped text is whole cells tall and, read from a screenshot, keeps its last line's descenders with nothing of the hidden line under them, and so does a reply's two-line quote in a narrow column; a chat bubble (D122) has no edge, a cell of padding, the speaker's top corner square on the first of a run only, in both directions of writing, and a faint ground under which the words, the second ink and the third read at 4.5:1 as drawn, in both themes on the page and on nested cards, and each of its knobs, the three D99 gave included, reaches it; in forced colors a bubble with a ground keeps its edge and a wall post, a system line or a flat row draws none through its words, and a divider's rules, the typing dots and a file's edge are drawn in system colors; one line of text in a row of a set height is centered on its capitals, a block of text in each stacking container is whole cells, and `settle.js` counts no cells for text in a row (D124); a face, a square, an icon or a dot at the start of a button, a tag or a menu row has the same space over, under and before it, a face's corner and its holder's start corner share a center, an end glyph is as far from the end as from the bottom, a menu of faces has its rows' corner plus its padding, a face, its tag and the card that holds the tag in its corner share one center in both directions of writing, and a hidden control leaves its card's corner as it was (D123). |
| `layers.js` | The import order the README requires, against the shape of Tailwind v4's layers (a preflight in `base`, a margin in `utilities`). |
| `tailwind.js` | The same against Tailwind v4 itself (`experiments/tailwind/`, built by its `build.js` into a committed `dist/`), in seven orders, each compared with Trellis alone: with the `@layer` statement, Trellis first or Tailwind first or bundled for production, every Trellis box sits where it does without Tailwind, a margin utility beats the reset, a type role beats preflight, Trellis's names shared with Tailwind's theme keep Trellis's values, and `.list-item` and `.outline` stay Trellis's (the app's `@source not inline` line); without the statement or that line, the order breaks what the README says. Reports what the statement can't fix: the app's unlayered tokens, a layout in Tailwind's rem lengths, Trellis's `.grid` on a Tailwind `grid`. `LAYER=name=<address>` adds a product layer. |
| `math.js` | `math.js` at the root says in arithmetic what `core.css` says in CSS. This checks that they agree across eight screens and all three layers: the fit's count, cell and gutter; the whole cell, frame and gutter on a wide screen; every type role's size from the live knobs; standing and hanging; and the specimen's ratio playground, whose sample boxes carry knobs of their own: every role at its wide end and at its narrow end, and the half step as the root of the ratio; from the browser alone, that no heading is smaller than body text (D89); and that the seeds the browser derives from an accent, the seven stages among them, are the ones `math.js` derives, for core's accent and four others (D90); a scope's roles, a pale stage's fill and ink among them, in both themes (D96, D107), the five roles of a product's own colors (D117), a night lifted over and under core's, and a text set stronger and softer than core's, by day and at night (D125). 2,303 checks. |
| `hold.js` | A window being dragged (D145): while its width changes, `settle.js` holds the cell and the type where the drag's first step put them and marks the root `data-trellis-hold`; the frame still follows the window; when it lets go nothing it set is left on the root, a value the page set there itself is put back, `--fit-width` is pixels again, and the page is the one a fresh load at that width makes (the cell, the frame, and 400 text blocks on the same lines). A change of height alone holds nothing. Fitted and not. |
| `perf.js` | The runtime under load: see below. |
| `root.js` | What the whole page pays when something changes on the root (the theme, the unit, any variable): see below. |
| `bisect.js` | Not a test: times `root.js`'s page on variants of `core.css`, to find where the cost comes from. See below. |
| `matrix.js` | Runs all of the browser tests across the list below. |
| `package.js` | What an installed consumer gets. It runs `npm pack`, installs the tarball and a pinned esbuild into a clean project in a temporary folder, and from there: the tarball carries every export, both commands and the skill, and nothing of the repository's own; `settle.js`, `float.js` and `presets.js`, imported by their package paths, survive a minified, tree-shaken bundle and set their `window.Trellis` APIs in each engine (a control bundle with the old `sideEffects` list must lose two of them); `trellis-check` counts a raw length and a raw color and exits 1 over its budget; `trellis-product` accepts the template and a layer with a scope, and rejects a layer that sets a property, an unknown knob and an unreadable accent; `trellis-copy` writes the package's own files into a folder, and its `--check` passes on them, ignores line endings and names an edited one; every installed path, import and command the packaged docs name resolves. Needs npm and the network. Not in the matrix: CI runs it as its own step. |
| `ready.js` | What they all wait on: the document, then the runtime, then `Trellis.settled()`. `networkidle` doesn't mean parsed. |
| `chromium.js` | How `align.js` and `layout.js` launch Chromium: unhinted on Linux at 3x (`fonts.conf`), because there an SVG image can give a 3x page a 1x screen's font metrics. `align.js` ends each Chromium phone run by checking that an SVG image moves no font's capitals. See Fonts at 3x on Linux. |
| `tailwind-fresh.js` | Whether the spike's committed bundle holds today's `core.css`. When it doesn't, `tailwind.js` skips the bundle and the matrix runs the statement order in its place; CI rebuilds the spike first. |
| `target.js` | Which specimen a test opens: core alone, an example layer, or a layer from outside the repository. |

## Running them

Serve the repository root, then point the tests at the specimen:

```bash
python -m http.server 8765 --bind 127.0.0.1          # from the repository root
export PLAYWRIGHT=/path/to/node_modules/playwright   # if it isn't resolvable
node tests/contract.js
LIGHTNINGCSS=/path/to/node_modules/lightningcss node tests/lightning.js   # no server
node tests/matrix.js http://127.0.0.1:8765/ all      # or: chromium, webkit, and --quick
node tests/package.js                                # or: chromium, webkit; no server
```

Each browser needs the Playwright version its build came from. On a machine with mismatched builds, run `matrix.js ... chromium` and `... webkit` with a different `PLAYWRIGHT` each.

One at a time:

```bash
node tests/align.js http://127.0.0.1:8765/ 393x852 quarry light touch webkit
node tests/pixel.js http://127.0.0.1:8765/ 393x852 webkit
node tests/layout.js http://127.0.0.1:8765/ webkit 393x852 touch
node tests/perf.js http://127.0.0.1:8765/ webkit
```

`align.js` takes a size, then a layer, then a theme, then flags. The layer is `neutral` (core alone), the name of an example (`quarry`, `almanac`), or `name=<address>` for a layer from outside the repository. The theme is `auto`, `light` or `dark`.

`align.js` flags: `touch` (a 3× phone), `webkit` (the engine of every iPhone browser), `u9`…`u18` (the reader's dial, 12 = 100%), `fit-on` / `fit-off`, `measure`, `math`, `css`, `outset`, `slow` (a CPU throttled 6×, Chromium only), `ax` (the reader's text size at 312%, the largest iOS accessibility size). `VERBOSE=1` lists everything checked; `SHOW=n` lists more of what's off.

Run the WebKit cases: Safari is where `calc-size()` is missing and `settle.js` does the rounding, and Chrome's device emulation snaps edges to whole CSS pixels, so it can't see the micro scale.

Tests wait on `ready.js` and on the real transition, never on a guessed delay.

### Fonts at 3x on Linux

Run 45540029963 (2026-11-25, CI) failed once at `393x852 neutral dark touch slow`: text and boxes 0 off, then, with every `details` open, 55 of 103 prose blocks off by the same 0.70px, and the band not where its pixels were expected. Waiting longer would not have ended it. In Ubuntu 24.04 with CI's Playwright and its default font, the same commit failed the same way in 9 of 54 runs (nine at once on six cores), two of them with the band's pixels too, and the heights, taken at every step, say why. Unhinted, it failed in 0 of 54.

- A headline's padding is worked out from `1cap`. In a failed run a font's capitals had two heights: 18.78 and 20px in 25.78px type (so H3s were a cell taller or not), 64.38 and 65.08px in the specimen's 88px word (0.70px). Those are the metrics of a 3x screen, unhinted, and of a 1x screen, hinted. Where style and layout took different ones, the block was off by the difference, and everything after it.
- Chromium keeps the density it asks for fonts with in one value for the whole renderer process, set whenever a document is laid out (`LayoutView::LayoutRoot`, for Linux and ChromeOS only). An SVG image is a document of its own, laid out at 1x. A font first asked for between that and the page's next layout is hinted. It happens every time when forced: load an SVG image, then ask for a size not asked for yet. A throttled CPU only widens the gap.
- With hinting off the two are the same, and nothing moves. `--font-render-hinting=none` does not turn it off in Playwright's headless Chromium; fontconfig does.

A reader on Linux or ChromeOS with a screen above 1x can meet it; the source compiles it out everywhere else, and it was not seen on Windows.

## A product layer from outside the repository

A product layer lives with its product, and may be private. It runs through the same tests from where it lives:

```bash
# 1. The contract: one :root rule of variables, in @layer trellis.product, every knob known.
node tests/contract.js ../my-app/styles/product.css

# 2. Alignment, in both engines. Serve the layer anywhere a local browser can reach,
#    serve this repository on localhost, and name the layer by its data-product value.
LAYER=mine=http://127.0.0.1:9000/styles/product.css node tests/matrix.js http://127.0.0.1:8765/ all
```

`LAYER` adds seven `align.js` runs for that layer to the list below. To look at it, open the specimen with `?layer=<address>&product=<name>`. The specimen loads a layer from another origin only when it is itself served from localhost, so the public page can't be restyled by a link. Fonts are the product's job: a layer that names a web font is tested with its fallback unless the page loads that font.

## The matrix

`matrix.js` holds the list. As of v0.9. Neutral is core alone; Quarry and Almanac are the invented layers in `examples/`.

| Engine | Screens and settings |
|---|---|
| Chromium `align.js` | 1440×900 neutral dark · 1440×900 Quarry light, Outset · 1280×800 Almanac dark, math · 1024×768 neutral light, CSS panel · 1280×800 neutral dark, Measure · 768×1024 Quarry dark · 393×852 touch neutral dark · 393×852 touch Almanac light, dial 10 · 375×812 touch Quarry light, Outset · 393×852 touch neutral dark, throttled 6× · 1440×900 Quarry light, text 312% · 375×812 touch Almanac light, text 312% |
| WebKit `align.js` | 1440×900 neutral dark · 1280×800 Quarry dark, Outset · 393×852 touch Quarry light · 393×852 touch neutral dark, dial 14 · 440×956 touch Almanac light, math · 375×812 touch neutral dark, Outset · 852×393 touch Almanac dark, math, Outset · 393×852 touch neutral dark, text 312% · 1280×800 Almanac dark, text 312% |
| WebKit `pixel.js` | 393×852 · 440×956 |
| Both | `layers.js` · `tailwind.js` · `layout.js` at 1440×900 and 393×852 touch · `math.js` · `hold.js` |
| `align.js` on the Tailwind spike | Chromium 1440×900 light, the statement · WebKit 393×852 touch dark, the production bundle |
| WebKit | `perf.js`, last and alone |
| Both | `root.js`, after it and alone |

## What a pass looked like

**2026-11-11, v0.8,** on a Windows PC: Chromium through Playwright 1.62, WebKit through Playwright 1.60. The same machine ran v0.7 the same day, before the rename and the move, and every count below matched it.

- `align.js`: 0 off in all 17 runs, with 267 or 303 text blocks, 263 or 275 boxes and 89 or 90 prose blocks each (90 or 91 from v0.9, which adds a heading to the sample post).
- `pixel.js`: 0 of 60 card edges off at both sizes. (The specimen has more cards; those in a rail or a board are skipped, since a scroller clips them.)
- `layout.js`, `layers.js`, `contract.js`: ok.
- `perf.js`: 0 of 5,000 blocks off their lines. Its timing budgets failed at the PC's scale that day, in v0.7 and v0.8 alike, with the machine under other load: see Performance.

**2026-11-07, v0.7,** same PC: `align.js` 0 off in all 17 runs, `pixel.js` 0 of 60, the rest ok, and `perf.js` inside its budgets.

## Performance

`perf.js`: a page of 2,000 list rows and 2,000 text blocks, with system fonts. Each number is the time until everything is on its line; in brackets, the longest single frame, which is what a reader feels. 5 runs on the same PC, 2026-11-07, v0.7; a phone will be slower. On 2026-11-11 the same PC, busy with other work, took 4,000 to 7,700ms for the first settle in WebKit and 1,040ms in Chromium (v0.7 and v0.8 alike, since the runtime did not change), which is over the PC budget: these timings depend on what else the machine is doing. Blocks off their lines stayed 0 of 5,000. Later that day, with the PC quiet, one WebKit run was back inside the budgets: first settle 1,219ms, one changed row 63ms, 1,000 rows 474ms.

| | WebKit (`settle.js` rounds) | Chromium (CSS rounds) |
|---|---|---|
| First settle, 4,000 blocks arriving at once | 1,100–1,340ms (580–750ms) | 395ms (385ms) |
| One row's text changes | 35–66ms (17–31ms) | 33ms (17ms) |
| 1,000 rows added at once | 455–600ms (240–320ms) | 152ms (146ms) |
| Blocks off their lines, after each of those | 0 of 5,000 | 0 of 5,000 |

Budgets in `perf.js`, scaled ×4 in CI because a shared runner is slower: first settle 1,500ms, one changed row 150ms and one 50ms frame, 1,000 added rows 1,000ms. Timings are budgets; being on the lines is not, and never scales.

### A change on the root

`root.js`: a page built for the purpose, 200 cards in a grid, each a heading, a line and two buttons (1,609 elements), with system fonts. It changes the theme, the unit (`--u-scale`) and a variable that nothing reads, on the root, and times the restyle and layout each one forces; in brackets, the time until the next frame is drawn and settled, which is what a reader feels after a click. One card's text changing is beside them, and the same page with no stylesheet is the floor. In Chromium it runs again with the processor slowed four times, as a mid-range phone. Median of 7, on the development PC, 2026-12-10, `main` at D140:

| | Chromium | Chromium, slowed four times | WebKit | No stylesheet (Chromium, WebKit) |
|---|---|---|---|---|
| The theme | 375–427ms (419–497ms) | 3,585–3,995ms (3,883–4,200ms) | 122–145ms (217–276ms) | |
| The unit | 191ms (233ms) | 1,822ms (1,935ms) | 170–221ms (399–509ms) | a font size: 9.5ms, 16–18ms |
| A variable nothing reads | 99ms | 1,322ms | 2,207–2,363ms | 2.6ms, 9ms |
| One card's text | 4.3ms (50ms) | 36ms (67ms) | 2ms (47ms) | 0.4ms, 1ms |

At 50 cards each root change is about a quarter of these: the cost follows the number of elements. A change inside one card is cheap everywhere. In WebKit a root variable given a value it has not had before costs over two seconds, where a value it has had (the theme and the unit alternate between two) costs a tenth of that; why is not yet known.

**Since D141** (type follows the screen), same PC, same day: Chromium theme 128–140ms, unit 29–31ms, a variable 22–25ms; slowed four times 1,253–1,344ms, 227–312ms, 118–168ms. WebKit does not move (theme 92–122ms, unit 128–189ms, a variable 1,165–1,323ms): its cost is the variables parts set on themselves (corrected below: it is the root's colors).

**Since D143** (the roles are colors, a control fades its state), 2026-12-14, alternating with the build before it in the same browser: Chromium theme 15ms where it was 101–189, unit 20–23ms, a variable 19–20ms; WebKit theme 78–94ms, unit 98–106ms, a variable 276–433ms where it was 919–1,021. A theme switch on the specimen starts 11 transitions in Chromium where it started 499, all of them the specimen's own art.

Its budgets are what it measures today with a margin (Chromium: theme 80ms, unit 80ms, a variable 60ms; WebKit: 180ms, 270ms, 1,000ms; one card 8ms in both), scaled by `PERF_SCALE` as `perf.js`'s are. They are there so the cost cannot grow unseen, and each fix lowers them. The goal it prints and does not yet fail on: a root change under 25ms, and felt in under 200ms slowed four times.

### Where that cost comes from

`bisect.js` is a measuring tool, not a test: it writes variants of `core.css`, each with one part taken out or changed, and times `root.js`'s page on each (`node tests/bisect.js <url> [chromium|webkit] [variant,…]`). A variant draws wrongly; only its time is read. Timings move by a fifth from run to run on a working PC, so read the large differences only. Forced restyle and layout in ms, 200 cards, 2026-12-10, `main` at D140:

| Variant | Chromium: theme, unit, a variable | WebKit: theme, unit, a variable |
|---|---|---|
| The whole file | 150–240, 91–112, 55–71 | 83–94, 115–138, 896–1,081 |
| Tokens and theme only | 3.5, 3.2, 4.6 | |
| Every `:has()` made to match nothing | 131–166, 87–132, 46–53 | 79, 104, 755 |
| Type sized by the screen (`100cqi` as `100vw`) | 140–147, 24–28, 20–21 | 85, 123, 879 |
| No type roles | 113–131, 19–23, 16–17 | 46, 57, 780 |
| No custom properties set outside `:root` | 16–18, 26, 17–19 | 34–38, 77–83, 71–76 |
| No custom properties set by a button | 57, 106, 60 | 63, 118, 932 |
| No `light-dark()` | 55–60, 96–106, 54–55 | 59, 135, 294 |
| No `round()` | 93–125, 53–56, 49–50 | 81, 524, 781 |

What it says:

- **In Chromium, the unit and any root variable cost what they do because type is sized in container units.** One declaration (`--t-fs`, with `100cqi`) is two thirds to three quarters of it. Reading `100cqi` once on a container's children and inheriting it as a registered length saved nothing: the cost is the unit, not how many elements use it.
- **Corrected 2026-12-14: the next two findings replace what stood here.** This page said that parts work their colors out on themselves. That was a misreading of two rows above: "No custom properties set outside `:root`" also takes out the rule that derives the palette (its selector is `:root, [data-product]`), so with it nothing changes color at all. The second table below is what was measured to find the real causes.
- **In Chromium, a theme switch costs what it does because every control starts a color transition.** With no `transition` declarations it is 13 to 17ms where it was 100 to 190. It is not the color math: with the root's colors stored as plain values and the transitions kept, it does not move.
- **In WebKit, any new value on the root costs about a second because the root's colors are unregistered custom properties.** Each is a formula kept as words, and every element that reads one works it out again. Registered as colors (`@property` with `<color>`), so each is computed once where it is set, the second falls to 216 to 395ms. Stored as plain `light-dark(day, night)` values and left unregistered, it does not move: the saving is in the registering, not in a shorter formula.
- **`:has()` is a small part.** Dropping every rule that holds a `:has()` looks like the largest saving (unit 11ms), but those rules share their selector lists with the type roles, so it drops the type roles too. With each `:has()` made to match nothing and the rules kept, the saving is under a third.
- A change inside one card is cheap in every variant.

The second table, 2026-12-13 and -14, `main` since D141. `drop:<pattern>` in the tool takes out custom properties by name; the three experiments keep the drawing and change how it is worked out:

| Variant | Chromium: theme, unit, a variable | WebKit: theme, unit, a variable |
|---|---|---|
| The whole file | 103–192, 16–30, 12–23 | 46–122, 74–136, 777–1,073 |
| No transitions | 13–16, 20–28, 16–21 | 28–56, 69–131, 934–1,093 |
| Experiment: the root's colors registered as colors | 81–141, 17–30, 12–22 | 62–123, 75–134, 216–395 |
| The same, and no transitions | 16, 23, 19 | 43, 69, 201 |
| Experiment: the root's colors stored as plain `light-dark()` values | 216, 31, 24 | 60, 105, 1,353 |
| The same, and no transitions | 17, 28, 20 | 55, 134, 1,182 |
| A button's color properties taken out (`drop:^--btn-(bg\|ink\|border\|color\|tint\|on-media)`) | 17, 35, 11 | not run |

The last row is why the first reading went wrong: without its colors a button has nothing to transition. Both fixes that follow are in core since D143: a control transitions its state's share (`--state-act` and `--state-on`), not its color, so a theme switch starts nothing; and the roles the palette rule derives are registered as colors, so each is worked out once. A part that changes `color-scheme` without being a scope now keeps the page's colors; a mood is a scope.

A third table, WebKit only, 2026-12-14, `main` at D143 with the design review merged (D126 to D139, D144). Read the large differences only; a run moves by up to a third:

| Variant | WebKit: theme, unit, a variable |
|---|---|
| The whole file | 105–132, 141–143, 427–491 |
| No custom properties set by parts (the root's and scopes' rules kept, so everything still recolors and resizes) | 33, 84, 152 |
| No custom properties set by a card | 78, 84, 166 |
| No custom properties set by a button | 140, 145, 353 |
| No custom properties set by a type role | 60, 121, 406 |
| `drop:^--hold-` (what a button, a tag or a menu row holds) | 47, 145, 320 |
| `drop:^--card-` | 71, 120, 334 |
| `drop:^--surface` | 105, 102, 344 |
| Any one smaller group (`--hold-h`, `--hold-in`, `--btn-draw`, `--text` on a card, …) | within the noise |
| No transitions | 97, 102, 344 |
| Every `:has()` blind | 90, 124, 443 |
| No `@property` | 78, 162, 2,329 |

What it says: what is left in WebKit is the custom properties parts set on themselves, all of them together and no one of them. On any change at the root, WebKit works out every element's custom properties again, so the cost follows how many each element declares, across the page. With none set by parts, a theme switch is 33ms and a change of the unit 84ms; that is about as low as this route goes, and the unit stays over the 25ms goal. "No reset layer" and "no `round()`" read as large savings and are not: the first takes out the line that orders the layers, the second the cell itself on the root, so the page is drawn some other way. Taking the registrations out (no `@property`) is five times slower: D143 holds.

### Measuring on a busy machine

One run is a sample, not a reading. `perf.js` judges the median of `PERF_RUNS` runs (3 by default), each on a fresh page, and prints every run's first settle beside the median. `matrix.js` runs it last and alone: until 2026-11-19 it ran beside three other browser tests, so it partly timed the suite itself.

The absolute budgets only mean something on a quiet machine. To ask whether a change made the runtime slower while other work is running, serve a reference build (the last release, from a worktree) on a second port and compare against it. The two run alternately in the same browser, so both feel the same load:

```bash
git worktree add --detach ../trellis-base v0.10.0
(cd ../trellis-base && python -m http.server 8792 --bind 127.0.0.1) &
PERF_RUNS=5 PERF_BASE=http://127.0.0.1:8792/ node tests/perf.js http://127.0.0.1:8794/ webkit
```

Then each median is judged against the base's: no more than `PERF_TOLERANCE` (0.15) slower, and a row change also gets a frame's grace. Being on the lines is still checked in every run.

On 2026-11-19 the development PC (20 cores, about 57% busy with 32 Claude processes and about 130 browser processes) measured, alone, five WebKit first settles of 1,725 to 1,872ms. Alternated with 0.10.0 it measured 1,347 to 2,204ms (median 1,582ms) against 0.10.0's 1,343 to 1,536ms (median 1,499ms): within the tolerance, so the runtime added since 0.10.0 costs no more than the noise. Run to run, the same build moved by up to a quarter on that machine.

On 2026-11-24, at `598efef`, the development PC measured, alone, five WebKit first settles of 1,198 to 1,248ms (median 1,238ms), one changed row 65ms and 1,000 rows 531ms: inside every budget. Alternated with 0.10.0, served from its own worktree on a port checked to be that worktree's, it measured 1,207 to 1,250ms (median 1,220ms) against 1,152 to 1,527ms (median 1,253ms). Blocks off their lines were 0 of 5,000 throughout. The PC was not quiet: 16 to 46% busy in samples taken before and after. Check what a port serves before trusting a base (`curl <url>/.git` names the worktree): a first comparison that day was thrown out because a leftover server already held the base's port.

A WebKit browser on Windows sometimes never answers `browser.close()` once a test has finished. Every test now gives it five seconds and then exits, so a finished test cannot sit with no output. Each run also has two minutes to settle, or `perf.js` fails and says which run stalled.

### What the numbers changed

- **The first plan was to settle rows lazily behind an IntersectionObserver. It can't work:** a visible block's position is the sum of every block above it, so an unsettled block above the fold would push what's visible off its lines.
- **Text used to be settled by padding a measured gap.** WebKit's trimmed heights jitter by 1/64px with position, so corrections moved neighbors, which needed correcting, and it never converged: at 5,000 blocks, up to 87 were off their lines, intermittently, and one changed row took 380ms of blocking work. Text now holds a *count of cells* as its least height, so a box is exactly whole cells and there is nothing to add up.
- **Slicing the work across frames made it 3× slower with the same longest frame.** Layout is the cost, not reading, so more slices mean more layouts. It settles everything queued in one pass. The longest frame during a first settle is the browser laying out the new blocks, and it's the same in every policy tried:

| Batch policy, first settle | Total | Longest frame | Passes |
|---|---|---|---|
| Adaptive, shrinking to 128 | 2,600–2,900ms | 600–730ms | 32–36 |
| Fixed 2,048 | 1,830–1,960ms | 590–630ms | 7–8 |
| All at once (what it does) | 790–840ms | 620–670ms | 2 |

**For a page with thousands of rows:** the first settle is the expensive one. Rendering fewer rows (virtualizing) helps more than anything here can, and the rhythm doesn't mind: a virtualized row is whole cells, so its spacer can be too.

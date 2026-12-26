<h3 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/logo-dark.svg">
    <img alt="css-gum" src="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/logo-light.svg" width="100%">
  </picture>
</h3>

<p align="center">
  <a href="https://www.npmjs.com/package/css-gum"><img src="https://img.shields.io/npm/v/css-gum?style=flat-square&labelColor=3d3d3d&color=DC6845" alt="npm version"/></a>
  <a href="https://github.com/jzovvo/css-gum/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/jzovvo/css-gum/test.yml?branch=master&label=test&style=flat-square&labelColor=3d3d3d&color=DC6845" alt="Test"/></a>
  <a href="https://codecov.io/gh/jzovvo/css-gum"><img src="https://img.shields.io/codecov/c/github/jzovvo/css-gum/master?style=flat-square&labelColor=3d3d3d&color=DC6845" alt="codecov"/></a>
</p>

<p align="center">English · <a href="./README.zh-TW.md">繁體中文</a></p>

**Measure 300 on the design, write 300.**

```html
<div class="w-[vw(300)]"></div>
```

Say the design draft is 1440 wide:

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/scale-dark.svg">
    <img alt="Actual width of w-[vw(300)] on a 1440 design: 266.67px on a 1280 screen, 300px on a 1440 screen, 400px on a 1920 screen." src="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/scale-light.svg" width="100%">
  </picture>
</p>

The whole layout stretches and shrinks with the screen, like a piece of gum.

Different number on the mobile design? Put a breakpoint in front (`p1` is the 768px breakpoint you set [during install](#how-do-i-install-it)):

```html
<div class="w-[vw(300)] max-p1:w-[vw(160)]"></div>
```

## Is it for me?

It is for sites built from a design draft, where the page should scale with the screen. The downsides first:

- **Text gets too small on small screens.** A 768px tablet showing a 1440 design renders text at 53%: 26px on the design is about 14px.
- **Text does not grow when you zoom the browser.** Zoom Chrome from 100% to 200% and text written with `vw` looks the same size. W3C lists this as an accessibility [failure, F94](https://www.w3.org/WAI/WCAG22/Techniques/failures/F94) (WCAG 1.4.4).

That comes with proportional scaling itself. If people need to zoom in to read your site, keep body text out of it.

## How do I install it?

Next.js + Tailwind, three steps (Node.js 22.18 or later).

**1. Install**

```bash
npm install css-gum
```

**2. Add the plugin to `postcss.config.mjs`**

Already have a PostCSS config (such as `postcss.config.js`)? Do not create a new file. Add css-gum to the one you have, as in "Already have a PostCSS config?" below.

```js
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
    'css-gum/postcss': {},
  },
}

export default config
```

**3. Tell it how wide the design is, in your global CSS (such as `app/globals.css`)**

```css
@import 'tailwindcss';

@theme {
  --breakpoint-p1: 768px; /* max-p1: means "narrower than 768px" */
}

:root {
  --gum-draft: 1440; /* desktop design width, no unit */

  @variant max-p1 {
    --gum-draft: 375; /* mobile design width */
  }
}
```

**Ran the dev server or a build before?** See [After changing the config](#after-changing-the-config), or you may still get the old result.

**On Vite (Vue too)?** Install the same way, then create `postcss.config.mjs` in the project root, next to `vite.config.js`, with the content from step 2. No `@tailwindcss/postcss` in your project (no Tailwind, or Tailwind through `@tailwindcss/vite`)? Delete that line. Vite reads the file by itself.

**Already have a PostCSS config?** Do not create a new file; add css-gum to the config you have. Next.js and Vite use only one, and skip the others without a warning. Yours may be `postcss.config.*`, `.postcssrc*`, or `postcss` in `package.json`; on Vite it may also be `css.postcss` in `vite.config.js` (if that is set, nothing else counts). Where `plugins` is an object, add `'css-gum/postcss': {}`. Where it is a list, on Next.js add the string `'css-gum/postcss'`; on Vite (`css.postcss` is always a list) add it the way the file loads its other plugins: `require('css-gum/postcss')`, or `import cssGum from 'css-gum/postcss'` and then `cssGum()`.

**Vite in Lightning CSS mode?** It does not use `postcss.config.mjs`. Put this in `vite.config.js` instead of step 2:

```js
import cssGum from 'css-gum/lightningcss'

export default {
  css: {
    transformer: 'lightningcss',
    lightningcss: { visitor: cssGum() },
  },
}
```

With Tailwind, step 3 is the same for both. Without it, set the design width [like this](#how-do-i).

### After changing the config

After you change the PostCSS config (adding css-gum for the first time counts), stop the dev server and start it again. On Next.js, delete the `.next` folder before you start it, or you may still get the old result. If `next build` still gives the old result, delete `.next` and build again. If your CI or a deployment still gives the old result, clear the `.next/cache` that the CI or hosting service keeps, then build again. Vercel keeps it automatically: when you redeploy, leave "Use existing Build Cache" unchecked.

## How do I…?

Every result below is measured with the settings from the install steps (desktop design 1440, mobile design 375), unless a change is shown. It works without Tailwind too. Only the settings are written differently (split later changes the same way: desktop outside, mobile inside `@media`):

```css
:root {
  --gum-draft: 1440;
}

@media (width < 768px) {
  :root {
    --gum-draft: 375;
  }
}
```

Then write straight in a CSS file:

```css
.card {
  width: vw(300);
}
```

### Use a different number on mobile

```html
<div class="w-[vw(300)] max-p1:w-[vw(160)]"></div>
```

160px on a 375 screen, 300px on a 1440 screen. A number without a breakpoint follows the mobile design on phones: with only `w-[vw(300)]`, a 375 screen gets 300px.

### Cap it, so big screens stop growing

```html
<div class="w-[vwc(300)]"></div>
```

266.67px at 1280; 300px from 1440 up.

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/cap-dark.svg">
    <img alt="Actual width of w-[vwc(300)]: 266.67px on a 1280 screen, 300px on a 1440 screen, 300px on a 1920 screen." src="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/cap-light.svg" width="100%">
  </picture>
</p>

### Grow past the design width, then stop

Say the design is 1440 and a 1920 screen should still be filled edge to edge. Add `--gum-max` to your global CSS:

```css
:root {
  --gum-draft: 1440;
  --gum-max: 1920; /* stop growing here */

  @variant max-p1 {
    --gum-draft: 375;
    --gum-max: initial; /* phones do not inherit 1920 */
  }
}
```

The same `w-[vwc(300)]`: 300px at 1440, 400px at both 1920 and 2560.

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/max-dark.svg">
    <img alt="Actual width of w-[vwc(300)] with --gum-max: 1920: 300px on a 1440 screen, 400px on a 1920 screen, 400px on a 2560 screen." src="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/max-light.svg" width="100%">
  </picture>
</p>

### Keep things with the layout after it stops growing

Once the layout is capped with `vwc` and centered, anything positioned from the window edge drifts away from it. Use `vwe`:

```html
<div class="relative">
  <div class="mx-auto w-[vwc(1440)] max-p1:w-[vwc(375)]">Layout</div>
  <div class="absolute top-0 left-[vwe(100)]">Sticker</div>
</div>
```

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/edge-dark.svg">
    <img alt="The sticker's left with left-[vwe(100)]: 88.89px on a 1280 screen, 100px on a 1440 screen, 340px on a 1920 screen, 660px on a 2560 screen." src="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/edge-light.svg" width="100%">
  </picture>
</p>

Layout not centered? `--gum-align` says how much of the spare room goes to the left: `0` for a left-aligned layout, `1` for right-aligned, and `0.5` (centered) if you leave it out. Set it on `:root` for the whole site, or on one block to change only that block:

```html
<div class="relative [--gum-align:1]">
  <div class="ml-auto w-[vwc(1440)] max-p1:w-[vwc(375)]">Right-aligned layout</div>
  <div class="absolute top-0 left-[vwe(100)]">Sticker</div>
</div>
```

At 1920, `left` is 580px.

When you position from the right (`right-[…]`), `--gum-align` still means the room on the _left_, so set 1 minus it on that element. With a layout at `0.8`:

```html
<div class="relative [--gum-align:0.8]">
  <div class="absolute top-0 right-[vwe(20)] [--gum-align:0.2]">Sticker</div>
</div>
```

At 1920, `right` is 116px.

### Get a real 1px

```html
<div class="border-[1px]"></div>
```

`px` is always a real px. css-gum leaves it alone.

### Percentages

```html
<div class="w-[percent(35.5,77)]"></div>
```

35.5 out of 77 on the design: in a 770px parent, it is 355px.

### This number comes from another design

Pass that design's width as the second argument:

```html
<div class="w-[vw(300,1920)]"></div>
```

225px at 1440, 300px at 1920.

## API

| Function                    | What it does                                                                     | Example (design 1440, screen 1920)                 |
| --------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------- |
| `vw(n, draft?)`             | Scales with the design                                                           | `vw(300)` → 400px                                  |
| `vwc(n, draft?)`            | Scales, and stops growing at the stop width                                      | `vwc(300)` → 300px                                 |
| `vwe(n, draft?)`            | A position: past the stop width it follows the layout                            | `vwe(100)` → 340px                                 |
| `vh`, `vhc`, `vhe`          | The same three for height, based on the design height                            | `vh(300)` → 360px (design height 900, screen 1080) |
| `dvw`, `lvw`, `svw` and co. | The `dvw`, `lvw`, `svw` units; height too (`dvh`…), and `c` and `e` can be added | `dvwc(300)` → 300px                                |
| `percent(a, b)`             | a as a percentage of b                                                           | `percent(35.5,77)` → 46.1%                         |
| `em(a, b)`                  | a ÷ b in `em`, for letter spacing and such                                       | `em(2,20)` → `0.1em`                               |
| `lh(a, b)`                  | a ÷ b, for line height                                                           | `lh(39,26)` → `1.5`                                |

With the second argument, `vwc` and `vwe` stop at that design width and ignore `--gum-max`.

Settings are CSS variables without units. Put them on `:root`, inside a breakpoint, or on one block:

| Variable        | Meaning                                                | If you leave it out    |
| --------------- | ------------------------------------------------------ | ---------------------- |
| `--gum-draft`   | Design width                                           | The style is invalid   |
| `--gum-max`     | Stop width                                             | Stops at design width  |
| `--gum-draft-h` | Design height, only for the `vh` family                | The style is invalid   |
| `--gum-max-h`   | Stop height                                            | Stops at design height |
| `--gum-align`   | Share of spare room left of the layout (0 to 1), `vwe` | `0.5`                  |
| `--gum-align-h` | Share of spare room above the layout, `vhe`            | `0.5`                  |

### In JavaScript

The same functions, returning CSS strings. The page still needs `--gum-draft`.

```js
import { vw } from 'css-gum'

vw(300) // 'calc(300 * 100vw / var(--gum-draft))'
vw(300, 1440) // 'calc(300 * 100vw / 1440)'
```

### Renaming

If a name clashes with something else, rename it in the plugin. With the settings below, you write `gw(300)` in CSS instead of `vw`.

Renaming a function css-gum does not have, or giving two functions the same name, prints `[css-gum warn]` in the terminal.

PostCSS (`postcss.config.mjs`):

```js
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
    'css-gum/postcss': { names: { vw: 'gw' } },
  },
}

export default config
```

Restart after the change, as in [After changing the config](#after-changing-the-config), or you will still see `gw(300)`.

Lightning CSS (`vite.config.js`):

```js
import cssGum from 'css-gum/lightningcss'

export default {
  css: {
    transformer: 'lightningcss',
    lightningcss: { visitor: cssGum({ names: { vw: 'gw' } }) },
  },
}
```

## Why is nothing happening?

Look at the terminal first: wrong arguments, a setting with a unit such as `px` or `%` (`--gum-draft: 1440px`), and a setting name that is slightly off (`--gum-drafts: 1440`) print `[css-gum warn]`, and the page still opens. Not every typo does: a misspelled function name in your CSS prints nothing, because css-gum cannot tell whether it is someone else's function, and some misspelled settings, such as `--gum-maxx`, print nothing either.

**DevTools still shows `vw(300)`, or `gw(300)` after renaming?** css-gum did not run, or it still uses the old config. If you just changed the config, follow [After changing the config](#after-changing-the-config) first. Still the same? Check whether your project uses another PostCSS config. If it does, [add css-gum there](#how-do-i-install-it) and do the same again.

**No style at all?** Check that your global CSS has `--gum-draft` (`--gum-draft-h` for `vh`). The build does not fail without it.

**Font size did not change?** You are probably missing `length:`. Tailwind cannot tell whether `text-[vw(26)]` is a size or a color, so tell it: `text-[length:vw(26)]`. The same goes for `border-t-[…]` and friends: `border-t-[length:vw(2)]`.

**The cap does nothing on phones?** If desktop sets `--gum-max`, clear it for mobile with `--gum-max: initial`.

**Fixed it, but the warning keeps coming?** Tailwind holds on to old classes during development. Restart the dev server.

**stylelint or Biome reports `vw(300)` as an unknown value or function?** Your CSS is fine. They read it before css-gum converts it, so tell them which functions are css-gum's.

For stylelint, add these rules to the config you already have. Keep your own `extends`. If you already set one of these two rules, don't replace your list: add css-gum's pattern to it. In `ignoreProperties`, that means inside every entry you have (`["yours", "css-gum's"]`), followed by css-gum's `/.+/` entry if you have no `/.+/` of your own:

```json
{
  "extends": "stylelint-config-standard",
  "rules": {
    "declaration-property-value-no-unknown": [
      true,
      { "ignoreProperties": { "/.+/": "/\\b([dls]?v[wh][ce]?|percent|em|lh)\\(/" } }
    ],
    "function-no-unknown": [true, { "ignoreFunctions": ["/^([dls]?v[wh][ce]?|percent|em|lh)$/"] }]
  }
}
```

After adding them, is a correctly spelled function that is not css-gum's, such as `v-bind()` or `theme()`, reported as unknown? That is not your mistake either: add its name to both patterns (`…|lh|v-bind`, and `spacing` for `--spacing()`). Same for a function renamed with `names` (`…|lh|gw`).

For Biome 2.4 or later, add this to your `biome.json`:

```json
{
  "linter": {
    "rules": {
      "correctness": {
        "noUnknownFunction": {
          "level": "error",
          "options": { "ignore": ["vw", "vwc", "vwe", "percent"] }
        }
      }
    }
  }
}
```

Biome takes names one by one, so only the four most used are listed. Add any other you use, such as `dvh` or `lh`, and swap in the new name for a function renamed with `names`.

## I am on 1.x

v2 is not compatible. Older projects can stay on 1.4.3 (`npm install css-gum@1.4.3`), documented in the [1.4.3 README](https://github.com/jzovvo/css-gum/blob/v1.4.3/README.md).

| 1.x                                                                                                  | v2                                             |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `postcss-functions` fed with functions from `Gen`                                                    | The `css-gum/postcss` plugin                   |
| `vw0(50)`, `vw1(50)`                                                                                 | `vw(50)`, with the mobile one behind `max-p1:` |
| `vwc0(50)`, `vwc1(50)`                                                                               | `vwc(50)`                                      |
| `vw1(20)` paired with `vwe1(20)`                                                                     | Just `vwe(20)`                                 |
| `vwe1(20, 0.8)`                                                                                      | Set `--gum-align: 0.8` and write `vwe(20)`     |
| `Core.vw(20, 1440)`                                                                                  | `import { vw } from 'css-gum'`, `vw(20, 1440)` |
| The `space` argument                                                                                 | Not needed                                     |
| `Util` functions returning numbers, the breakpoint config generator, VSCode snippets, `css-gum/node` | Gone                                           |

Watch out for one thing: a number without a breakpoint. On phones, 1.x `vw1(50)` shrank it by the desktop design; v2 `vw(50)` reads it from the mobile design.

## Feedback and support

- Problems: [Issues](https://github.com/jzovvo/css-gum/issues), [Mail](mailto:jzovvo@gmail.com), [Site](https://jzovvo.dev)
- If it helps you, buy me a coffee:

[![Ko-fi](https://img.shields.io/badge/Ko--fi-Buy_me_a_coffee-DC6845?style=flat-square&labelColor=3d3d3d)](https://ko-fi.com/jzovvo)
[![Portaly](https://img.shields.io/badge/Portaly-%E8%AB%8B%E6%88%91%E5%90%83%E4%B8%80%E9%A0%93%E6%84%9B%E7%8F%8D%E9%A3%9F-DC6845?style=flat-square&labelColor=3d3d3d)](https://portaly.cc/jzovvo/support)

## License

MIT © [jzovvo](https://github.com/jzovvo)

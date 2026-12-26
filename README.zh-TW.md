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

<p align="center"><a href="./README.md">English</a> · 繁體中文</p>

**稿上量到 300，就寫 300。**

```html
<div class="w-[vw(300)]"></div>
```

假設設計稿寬 1440：

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/scale-dark.svg">
    <img alt="1440 的稿寫 w-[vw(300)]，它的實際寬度：1280 寬的螢幕是 266.67px，1440 寬是 300px，1920 寬是 400px。" src="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/scale-light.svg" width="100%">
  </picture>
</p>

整個版面像口香糖一樣，跟著螢幕一起拉長縮短。

手機稿的數字不一樣？前面加上斷點就好（`p1` 是[安裝時](#怎麼裝)設的 768px 斷點）：

```html
<div class="w-[vw(300)] max-p1:w-[vw(160)]"></div>
```

## 適合我嗎？

適合「照著設計稿切版，畫面要跟著螢幕等比縮放」的網站。先把缺點講清楚：

- **小螢幕的字會太小。** 768px 寬的平板看 1440 的稿，字只剩 53%，稿上 26px 的字大約是 14px。
- **瀏覽器放大時，字不會變大。** Chrome 從 100% 放大到 200%，用 `vw` 寫的字看起來一樣大。W3C 把這種寫法列為無障礙的[失敗案例 F94](https://www.w3.org/WAI/WCAG22/Techniques/failures/F94)（WCAG 1.4.4）。

這是等比縮放本身的限制。你的網站得讓人放大閱讀的話，內文別用它。

## 怎麼裝？

Next.js + Tailwind，三步（Node.js 22.18 以上）。

**1. 安裝**

```bash
npm install css-gum
```

**2. 在 `postcss.config.mjs` 加上外掛**

已經有 PostCSS 設定（例如 `postcss.config.js`）？別新增檔案，加進原本那一份，做法看下面的「本來就有 PostCSS 設定？」。

```js
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
    'css-gum/postcss': {},
  },
}

export default config
```

**3. 在全域 CSS（例如 `app/globals.css`）告訴它稿有多寬**

```css
@import 'tailwindcss';

@theme {
  --breakpoint-p1: 768px; /* max-p1: 就是「比 768px 窄」 */
}

:root {
  --gum-draft: 1440; /* 桌機稿寬，不用寫單位 */

  @variant max-p1 {
    --gum-draft: 375; /* 手機稿寬 */
  }
}
```

**之前開過 dev server，或建置過？** 看[改過設定之後](#改過設定之後)，不然可能還是舊的結果。

**用 Vite（Vue 也算）？** 一樣先安裝，然後在專案根目錄（`vite.config.js` 旁邊）新增 `postcss.config.mjs`，內容就是第 2 步那一份。專案裡沒有 `@tailwindcss/postcss`（沒用 Tailwind，或 Tailwind 是用 `@tailwindcss/vite` 裝的）？把那一行拿掉。Vite 會自己讀這個檔。

**本來就有 PostCSS 設定？** 那就不要新增檔案，把 css-gum 加進原本那一份。Next.js 和 Vite 都只用一份，其他的直接跳過，不會警告。原本那一份可能是 `postcss.config.*`、`.postcssrc*` 或 `package.json` 的 `postcss`；Vite 還可能是 `vite.config.js` 的 `css.postcss`（有寫這個的話，只看它）。`plugins` 是物件的，加上 `'css-gum/postcss': {}`。是陣列的，Next.js 加字串 `'css-gum/postcss'`；Vite（`css.postcss` 一定是陣列）照那個檔載入其他外掛的方式加：`require('css-gum/postcss')`，或 `import cssGum from 'css-gum/postcss'` 再放 `cssGum()`。

**Vite 開了 Lightning CSS 模式？** 這個模式不看 `postcss.config.mjs`。第 2 步改成在 `vite.config.js` 寫這段：

```js
import cssGum from 'css-gum/lightningcss'

export default {
  css: {
    transformer: 'lightningcss',
    lightningcss: { visitor: cssGum() },
  },
}
```

有用 Tailwind 的，第 3 步兩種都一樣。沒用的，稿寬[這樣設](#我想做怎麼寫)。

### 改過設定之後

改了 PostCSS 設定（第一次加上 css-gum 也算），dev server 要關掉再開。用 Next.js 的，再開之前先刪掉 `.next` 資料夾，不然可能還是舊的結果。`next build` 建出來還是舊的，也是刪掉 `.next` 再建。CI 或部署出來還是舊的，清掉 CI 或部署平台留著的 `.next/cache`，再建一次。Vercel 會自動留，重新部署時取消勾選「Use existing Build Cache」。

## 我想做○○，怎麼寫？

下面的結果都是用上面安裝的設定量的（桌機稿 1440、手機稿 375），有改設定的會寫出來。不用 Tailwind 也一樣用，只是設定要寫成這樣（後面改設定時照同樣的分法：桌機的放外面，手機的放 `@media` 裡）：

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

然後 CSS 檔裡直接寫：

```css
.card {
  width: vw(300);
}
```

### 手機用不同的數字

```html
<div class="w-[vw(300)] max-p1:w-[vw(160)]"></div>
```

375 寬是 160px，1440 寬是 300px。沒寫斷點的數字在手機上照手機稿算：只寫 `w-[vw(300)]`，375 寬就是 300px。

### 封頂：大螢幕不要一直放大

```html
<div class="w-[vwc(300)]"></div>
```

1280 寬是 266.67px；1440 以上一直是 300px。

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/cap-dark.svg">
    <img alt="w-[vwc(300)] 的實際寬度：1280 寬的螢幕是 266.67px，1440 寬是 300px，1920 寬是 300px。" src="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/cap-light.svg" width="100%">
  </picture>
</p>

### 超過稿寬還要放大一點，再停

例如 1440 的稿，想讓 1920 的螢幕照樣滿版。在全域 CSS 加 `--gum-max`：

```css
:root {
  --gum-draft: 1440;
  --gum-max: 1920; /* 放大到這裡為止 */

  @variant max-p1 {
    --gum-draft: 375;
    --gum-max: initial; /* 手機不沿用 1920 */
  }
}
```

同一個 `w-[vwc(300)]`：1440 寬是 300px，1920 和 2560 寬都是 400px。

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/max-dark.svg">
    <img alt="加了 --gum-max: 1920，w-[vwc(300)] 的實際寬度：1440 寬的螢幕是 300px，1920 寬是 400px，2560 寬是 400px。" src="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/max-light.svg" width="100%">
  </picture>
</p>

### 封頂之後，東西要跟著版面走

版面用 `vwc` 封頂置中後，貼在視窗邊算位置的東西會跟版面分家。改用 `vwe`：

```html
<div class="relative">
  <div class="mx-auto w-[vwc(1440)] max-p1:w-[vwc(375)]">版面</div>
  <div class="absolute top-0 left-[vwe(100)]">貼紙</div>
</div>
```

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/edge-dark.svg">
    <img alt="寫 left-[vwe(100)] 的貼紙，它的 left：1280 寬的螢幕是 88.89px，1440 寬是 100px，1920 寬是 340px，2560 寬是 660px。" src="https://raw.githubusercontent.com/jzovvo/css-gum/HEAD/.github/assets/edge-light.svg" width="100%">
  </picture>
</p>

版面沒有置中？用 `--gum-align` 說左邊分到多少空白：靠左是 `0`，靠右是 `1`，不寫是置中的 `0.5`。整站寫在 `:root`，只改一塊就寫在那一塊上：

```html
<div class="relative [--gum-align:1]">
  <div class="ml-auto w-[vwc(1440)] max-p1:w-[vwc(375)]">靠右的版面</div>
  <div class="absolute top-0 left-[vwe(100)]">貼紙</div>
</div>
```

1920 寬時 `left` 是 580px。

如果位置是從右邊算（`right-[…]`），`--gum-align` 指的還是「左邊」的空白，所以要在那個元素上寫 1 減掉它。例如版面是 `0.8`：

```html
<div class="relative [--gum-align:0.8]">
  <div class="absolute top-0 right-[vwe(20)] [--gum-align:0.2]">貼紙</div>
</div>
```

1920 寬時 `right` 是 116px。

### 就是要 1px

```html
<div class="border-[1px]"></div>
```

`px` 永遠是真的 px，css-gum 不會動它。

### 百分比

```html
<div class="w-[percent(35.5,77)]"></div>
```

稿上 77 裡面佔 35.5：父層 770px 寬時，它是 355px。

### 這個數字是另一張稿量的

第二個參數寫稿寬：

```html
<div class="w-[vw(300,1920)]"></div>
```

1440 寬是 225px，1920 寬是 300px。

## API

| 函數                   | 做什麼                                                             | 例子（稿寬 1440，螢幕寬 1920）             |
| ---------------------- | ------------------------------------------------------------------ | ------------------------------------------ |
| `vw(n, 稿寬?)`         | 照稿等比縮放                                                       | `vw(300)` → 400px                          |
| `vwc(n, 稿寬?)`        | 縮放，到停止寬度就不再放大                                         | `vwc(300)` → 300px                         |
| `vwe(n, 稿寬?)`        | 位置：超過停止寬度後跟著版面走                                     | `vwe(100)` → 340px                         |
| `vh`、`vhc`、`vhe`     | 上面三個的高度版，照稿高算                                         | `vh(300)` → 360px（稿高 900、螢幕高 1080） |
| `dvw`、`lvw`、`svw` 等 | 換成 `dvw`、`lvw`、`svw` 單位，高度也一樣（`dvh`…），`c`、`e` 照加 | `dvwc(300)` → 300px                        |
| `percent(a, b)`        | a 佔 b 的百分之幾                                                  | `percent(35.5,77)` → 46.1%                 |
| `em(a, b)`             | a ÷ b 個 `em`，例如字距                                            | `em(2,20)` → `0.1em`                       |
| `lh(a, b)`             | a ÷ b，給行高                                                      | `lh(39,26)` → `1.5`                        |

寫了第二個參數的 `vwc`、`vwe`，停在那個稿寬，不看 `--gum-max`。

設定都是 CSS 變數，值不帶單位，可以放在 `:root`，也可以放在某個斷點或某一塊：

| 變數            | 意思                                       | 不寫的話 |
| --------------- | ------------------------------------------ | -------- |
| `--gum-draft`   | 稿寬                                       | 樣式失效 |
| `--gum-max`     | 停止寬度                                   | 停在稿寬 |
| `--gum-draft-h` | 稿高，用到 `vh` 一族才要                   | 樣式失效 |
| `--gum-max-h`   | 停止高度                                   | 停在稿高 |
| `--gum-align`   | 版面左邊分到的空白（0 到 1），`vwe` 一族用 | `0.5`    |
| `--gum-align-h` | 版面上面分到的空白，`vhe` 一族用           | `0.5`    |

### 在 JS 裡用

同一批函數，回傳 CSS 字串。頁面上一樣要有 `--gum-draft`。

```js
import { vw } from 'css-gum'

vw(300) // 'calc(300 * 100vw / var(--gum-draft))'
vw(300, 1440) // 'calc(300 * 100vw / 1440)'
```

### 改名字

怕和別的東西撞名，可以在外掛裡改。下面這樣設，CSS 裡的 `vw` 改寫成 `gw(300)`。

改到 css-gum 沒有的函數，或讓兩個函數同名，終端機會印 `[css-gum warn]`。

PostCSS（`postcss.config.mjs`）：

```js
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
    'css-gum/postcss': { names: { vw: 'gw' } },
  },
}

export default config
```

改完要重啟，做法看[改過設定之後](#改過設定之後)，不然看到的還是 `gw(300)`。

Lightning CSS（`vite.config.js`）：

```js
import cssGum from 'css-gum/lightningcss'

export default {
  css: {
    transformer: 'lightningcss',
    lightningcss: { visitor: cssGum({ names: { vw: 'gw' } }) },
  },
}
```

## 怎麼沒反應？

先看終端機：參數寫錯、設定帶了 `px`、`%` 這類單位（`--gum-draft: 1440px`）、設定名字差了一點（`--gum-drafts: 1440`），會印 `[css-gum warn]`，頁面照樣打得開。不是每一種打錯都會印：CSS 裡函數名字打錯不會，因為 css-gum 分不出那是不是別人的函數；有些設定名字打錯也不會，例如 `--gum-maxx`。

**瀏覽器的開發者工具裡還是 `vw(300)`，或改過名字的 `gw(300)`？** css-gum 沒有跑到，或用的還是舊的設定。剛改過設定的話，先照[改過設定之後](#改過設定之後)做。還是一樣，就檢查專案是不是用了另一份 PostCSS 設定，是的話[加進那一份](#怎麼裝)，再照同樣的方式做一次。

**完全沒樣式？** 看看全域 CSS 有沒有 `--gum-draft`（用 `vh` 的話是 `--gum-draft-h`）。忘了寫，建置也不會報錯。

**字的大小沒變？** 八成是少了 `length:`。Tailwind 分不出 `text-[vw(26)]` 是字級還是顏色，要跟它說一聲：`text-[length:vw(26)]`。`border-t-[…]` 這類也是：`border-t-[length:vw(2)]`。

**手機上封頂沒效？** 桌機設了 `--gum-max`，手機那一段要寫 `--gum-max: initial` 清掉。

**改對了，終端機還在提醒？** Tailwind 開發時會留著舊的 class，重啟 dev server 就好。

**stylelint 或 Biome 說 `vw(300)` 是 unknown value 或 unknown function？** 你沒寫錯。它們看的是 css-gum 換算之前的 CSS，要跟它們說哪些函數是 css-gum 的。

stylelint：把這些規則加進你原本的設定檔。`extends` 照你原本的。這兩條規則你原本就設過的話，別整條換掉，把 css-gum 的比對式加進你的清單。`ignoreProperties` 是加進你原本的每一項裡（寫成 `["你的", "css-gum 的"]`），你沒有 `/.+/` 這一項的話，再把 css-gum 的整項接在最後面：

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

貼完之後，不是 css-gum 的函數、名字也沒打錯（例如 `v-bind()`、`theme()`），卻被說 unknown？你一樣沒寫錯：把它的名字加進兩條比對式（`…|lh|v-bind`；`--spacing()` 寫 `spacing`）。用 `names` 改過名字的函數也一樣（`…|lh|gw`）。

Biome 要 2.4 以上，把這段加進 `biome.json`：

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

Biome 只能一個一個列名字，這裡只列最常用的四個，用到別的（例如 `dvh`、`lh`）自己加進去；用 `names` 改過名字的，換成新名字。

## 我在用 1.x

v2 的寫法不相容，舊專案可以留在 1.4.3（`npm install css-gum@1.4.3`），文件在 [1.4.3 的 README](https://github.com/jzovvo/css-gum/blob/v1.4.3/README.zh-TW.md)。

| 1.x                                                                       | v2                                             |
| ------------------------------------------------------------------------- | ---------------------------------------------- |
| `postcss-functions` 裡傳入 `Gen` 產生的函數                               | 外掛 `css-gum/postcss`                         |
| `vw0(50)`、`vw1(50)`                                                      | `vw(50)`，手機的寫在 `max-p1:` 後面            |
| `vwc0(50)`、`vwc1(50)`                                                    | `vwc(50)`                                      |
| `vw1(20)` 再配 `vwe1(20)`                                                 | 只要 `vwe(20)`                                 |
| `vwe1(20, 0.8)`                                                           | 設定 `--gum-align: 0.8`，寫 `vwe(20)`          |
| `Core.vw(20, 1440)`                                                       | `import { vw } from 'css-gum'`，`vw(20, 1440)` |
| `space` 參數                                                              | 不用了                                         |
| `Util` 回傳數字的函數、斷點設定檔的產生器、VSCode snippet、`css-gum/node` | 沒有了                                         |

有一個地方要特別看：沒寫斷點的數字，1.x 的 `vw1(50)` 在手機上是照桌機稿縮小，v2 的 `vw(50)` 是照手機稿算。

## 回報與支持

- 問題：[Issues](https://github.com/jzovvo/css-gum/issues)、[Mail](mailto:jzovvo@gmail.com)、[Site](https://jzovvo.dev)
- 覺得好用，請我喝杯咖啡：

[![Ko-fi](https://img.shields.io/badge/Ko--fi-Buy_me_a_coffee-DC6845?style=flat-square&labelColor=3d3d3d)](https://ko-fi.com/jzovvo)
[![Portaly](https://img.shields.io/badge/Portaly-%E8%AB%8B%E6%88%91%E5%90%83%E4%B8%80%E9%A0%93%E6%84%9B%E7%8F%8D%E9%A3%9F-DC6845?style=flat-square&labelColor=3d3d3d)](https://portaly.cc/jzovvo/support)

## License

MIT © [jzovvo](https://github.com/jzovvo)

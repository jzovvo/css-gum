# CSS Gum + Next.js 範例

這是一個使用 css-gum 搭配 Next.js 和 PostCSS Functions 的簡單示範。
詳細的使用說明和 API 文件，請參考 [example::postcss-functions](../postcss-functions/README.zh-TW.md)。

## 運行範例

```bash
npm install
npm run dev
```

## 產生的檔案

執行 `npm run dev` 或 `npm run build` 會寫出這些檔案，路徑相對於這個範例的資料夾：

- VS Code snippet：`.vscode/css-gum.code-snippets`
- Tailwind 斷點設定檔：`src/css/tailwind/_config.css`

`postcss.config.mjs` 用 `process.cwd()` 組出這些路徑：Next.js 會先打包設定檔再執行，`__dirname` 會指到 `.next` 裡面。

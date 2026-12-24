# CSS Gum + Next.js Example

This is a simple demonstration of using css-gum with Next.js and PostCSS Functions.
For detailed usage instructions and API documentation, please refer to [example::postcss-functions](../postcss-functions/README.md).

## Running the Example

```bash
npm install
npm run dev
```

## Generated Files

Running `npm run dev` or `npm run build` writes these files, relative to this example's folder:

- VS Code snippets: `.vscode/css-gum.code-snippets`
- Tailwind breakpoint config: `src/css/tailwind/_config.css`

`postcss.config.mjs` builds these paths from `process.cwd()`: Next.js bundles the config before running it, so `__dirname` would point into `.next`.

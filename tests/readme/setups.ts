export const setupsIn = (file: string, markdown: string) => {
  const blocks = [...markdown.matchAll(/^```.*\n([\s\S]*?)^```$/gm)]
    .map(([, code]) => code)
    .filter((code) => !code.includes('names:'))

  const block =
    (missing: string, ...marks: RegExp[]) =>
    () => {
      const found = blocks.find((code) => marks.every((mark) => mark.test(code)))
      if (!found) {
        throw new Error(`${file}: ${missing}`)
      }
      return found
    }

  return {
    postcssConfig: block('the PostCSS config is missing', /plugins:\s*\{/),
    lightningcssConfig: block('the Lightning CSS config is missing', /transformer:/),
    tailwindCss: block('the global CSS for Tailwind is missing', /@import\s+["']tailwindcss["']/),
    plainCss: block('the CSS settings without Tailwind are missing', /:root/, /@media/),
  }
}

export type Setups = ReturnType<typeof setupsIn>

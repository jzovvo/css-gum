const withoutComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')

const rootDraft = [/:root/, /--gum-draft\s*:/]

export const setupsIn = (file: string, markdown: string) => {
  const blocks = [...markdown.matchAll(/^```.*\n([\s\S]*?)^```$/gm)].map(([, code]) => code)

  const block =
    (missing: string, ...marks: RegExp[]) =>
    () => {
      const found = blocks.find((code) => marks.every((mark) => mark.test(withoutComments(code))))
      if (!found) {
        throw new Error(`${file}: ${missing}`)
      }
      return found
    }

  return {
    postcssConfig: block('the PostCSS config is missing', /["']css-gum\/postcss["']\s*:\s*\{\s*\}/),
    lightningcssConfig: block(
      'the Lightning CSS config is missing',
      /transformer\s*:/,
      /import\s+(\w+)\s+from\s+["']css-gum\/lightningcss["'][\s\S]*\b\1\(\s*\)/,
    ),
    tailwindCss: block(
      'the global CSS for Tailwind is missing',
      /@import\s+["']tailwindcss["']/,
      ...rootDraft,
    ),
    plainCss: block('the CSS settings without Tailwind are missing', /@media/, ...rootDraft),
  }
}

export type Setups = ReturnType<typeof setupsIn>

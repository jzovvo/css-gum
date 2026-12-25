import { describe, expect, it } from 'vitest'
import { valuesInHtmlAndCssBlocks } from './readme'
import { checkWritten } from './written'

const block = (language: string, code: string) => `\`\`\`${language}\n${code}\n\`\`\`\n`
const mistakesIn = (markdown: string) =>
  checkWritten(valuesInHtmlAndCssBlocks(markdown)).mistakes.join('\n')

describe('what the README check reads', () => {
  it.each([
    ['a theme variable', 'css', '@theme { --spacing-card: vq(300); }', 'vq(300)'],
    ['an applied class', 'css', '.card { @apply h-[vq(300)]; }', 'vq(300)'],
    ['a media query', 'css', '@media (width < vq(768)) { a { top: 0 } }', 'vq(768)'],
    ['a selector', 'css', '.w-vq(300) { top: 0 }', 'vq(300)'],
    ['a style attribute', 'html', '<div style="width: vq(300)"></div>', 'vq(300)'],
    ['an unclosed class', 'html', '<div class="w-[vwc(300]"></div>', 'vwc(300]'],
    ['a style element', 'html', '<style>a { width: vw (300) }</style>', 'vw (300)'],
    ['another attribute', 'html', '<img sizes="vq(300)" />', 'vq(300)'],
    ['the text of an element', 'html', '<code>vq(300)</code>', 'vq(300)'],
  ])('finds a wrong call in %s', (_, language, code, quoted) => {
    expect(mistakesIn(block(language, code))).toContain(quoted)
  })

  it.each([
    ['a theme variable', 'css', '@theme { --spacing-card: vwc(300]; }'],
    ['an applied class', 'css', '.card { @apply h-[vwc(300]; }'],
    ['a style attribute', 'html', '<div style="width: vwc(300]"></div>'],
  ])('quotes an unclosed call in %s', (_, language, code) => {
    expect(() => mistakesIn(block(language, code))).toThrow('vwc(300]')
  })

  it.each([
    ['underscores for spaces', 'html', '<div class="w-[calc(100%_-_vw(300))]"></div>'],
    ['a space after a comma', 'html', '<div style="width: vw(300, 1920)"></div>'],
    ['words in parentheses', 'html', '<div class="w-[vw(300)]">Layout (centered)</div>'],
    ['a media query', 'css', '@media (width < 768px) { a { width: vw(300) } }'],
  ])('accepts %s', (_, language, code) => {
    expect(mistakesIn(block(language, code))).toBe('')
  })

  it('reads the blocks before, between and after the headings', () => {
    const markdown = [
      block('html', '<div class="w-[vq(1)]"></div>'),
      '## How do I install it?',
      block('css', 'a { width: vq(2) }'),
      '## How do I…?',
      block('css', 'a { width: vq(3) }'),
      '## API',
      block('html', '<div class="w-[vq(4)]"></div>'),
    ].join('\n')

    for (const call of ['vq(1)', 'vq(2)', 'vq(3)', 'vq(4)']) {
      expect(mistakesIn(markdown)).toContain(call)
    }
  })
})

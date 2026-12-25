import { transform } from 'lightningcss'

const notComputed = (css: string, found: string) =>
  new Error(`${css} is not computed to a single value: ${found}`)

const concatTokens = (texts: string[]) =>
  texts
    .filter((text) => text !== '')
    .reduce((joined, text) => {
      if (/[-+\w.]$/.test(joined) && /^[-\w.%(]/.test(text)) {
        throw notComputed(joined + text, 'two tokens with no space between them')
      }
      return joined + text
    }, '')

const substituteVariables = (
  css: string,
  variables: Record<string, number | undefined>,
): string => {
  const start = css.indexOf('var(')
  if (start === -1) {
    return css
  }
  let end = start + 'var('.length
  for (let depth = 1; depth > 0 && end < css.length; end++) {
    depth += css[end] === '(' ? 1 : css[end] === ')' ? -1 : 0
  }
  const [name, ...fallback] = css.slice(start + 'var('.length, end - 1).split(',')
  const value =
    variables[name.trim()] ??
    (fallback.length > 0 ? substituteVariables(fallback.join(',').trim(), variables) : undefined)
  if (value === undefined) {
    throw notComputed(css, `${name.trim()} is not set`)
  }
  return concatTokens([
    css.slice(0, start),
    String(value),
    substituteVariables(css.slice(end), variables),
  ])
}

const otherUnitsScreen = 7

const computedText = (
  property: string,
  css: string,
  variables: Record<string, number | undefined>,
  viewport?: { unit: string; screen: number },
) => {
  const concrete = substituteVariables(css, variables).replace(
    /(\d*\.?\d+)([dls]?v[wh])\b/g,
    (_, amount: string, unit: string) =>
      `${(Number(amount) * (unit === viewport?.unit ? viewport.screen : otherUnitsScreen)) / 100}px`,
  )
  if (/\s[-+](?=[-a-z]*\()/i.test(concrete)) {
    throw notComputed(css, 'an operator with no space after it')
  }
  const rule = transform({
    filename: 'a.css',
    minify: true,
    code: Buffer.from(`a{${property}:${concrete}}`),
  }).code.toString()
  return rule.slice(`a{${property}:`.length, -'}'.length)
}

export const computedValue = (
  property: string,
  css: string,
  variables: Record<string, number | undefined> = {},
  viewport?: { unit: string; screen: number },
) => {
  const value = computedText(property, css, variables, viewport)
  const match = /^(-?\d*\.?\d+)(px|em|%)?$/.exec(value)
  if (!match) {
    throw notComputed(css, value)
  }
  const [, number, unit = ''] = match
  return { number: Number(number), unit }
}

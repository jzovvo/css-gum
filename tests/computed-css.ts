import { transform } from 'lightningcss'

const substituteVariables = (css: string, variables: Record<string, number | undefined>) => {
  let result = css
  let start = result.lastIndexOf('var(')
  while (start !== -1) {
    let end = start + 'var('.length
    for (let depth = 1; depth > 0 && end < result.length; end++) {
      depth += result[end] === '(' ? 1 : result[end] === ')' ? -1 : 0
    }
    const [, name, fallback] = /^var\(\s*(--[\w-]+)\s*(?:,(.*))?\)$/s.exec(
      result.slice(start, end),
    )!
    // The spaces keep the value from gluing to what follows, as in a browser: var(--a)px is not a length.
    result = `${result.slice(0, start)} ${variables[name] ?? fallback} ${result.slice(end)}`
    start = result.lastIndexOf('var(')
  }
  return result
}

const computedText = (
  property: string,
  css: string,
  variables: Record<string, number | undefined>,
  viewport?: { unit: string; screen: number },
) => {
  const concrete = substituteVariables(css, variables).replace(
    /(\d*\.?\d+)([dls]?v[wh])\b/g,
    (_, amount: string, unit: string) =>
      `${(Number(amount) * (unit === viewport?.unit ? viewport.screen : 7)) / 100}px`,
  )
  const rule = transform({
    filename: 'a.css',
    minify: true,
    code: Buffer.from(`a{${property}:${concrete}}`),
  }).code.toString()
  return rule.slice(`a{${property}:`.length, -'}'.length)
}

// What a browser computes for `property: css`, with lightningcss doing the arithmetic.
// Only the given viewport unit is `screen` big: a formula using another one gets a wrong value.
export const computedValue = (
  property: string,
  css: string,
  variables: Record<string, number | undefined> = {},
  viewport?: { unit: string; screen: number },
) => {
  const value = computedText(property, css, variables, viewport)
  // A formula with a wrong unit is left as it was, so the whole value must be one number.
  const match = /^(-?\d*\.?\d+)(px|em|%)?$/.exec(value)
  if (!match) {
    throw new Error(`${css} is not computed to a single value: ${value}`)
  }
  const [, number, unit = ''] = match
  return { number: Number(number), unit }
}

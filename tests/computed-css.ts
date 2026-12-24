import { transform } from 'lightningcss'

const substituteVariables = (css: string, variables: Record<string, number | undefined>) => {
  let result = css
  let start = result.lastIndexOf('var(')
  while (start !== -1) {
    let end = start + 'var('.length
    for (let depth = 1; depth > 0 && end < result.length; end++) {
      depth += result[end] === '(' ? 1 : result[end] === ')' ? -1 : 0
    }
    const [name, ...rest] = result.slice(start + 'var('.length, end - 1).split(',')
    const value = variables[name.trim()] ?? (rest.length > 0 ? rest.join(',') : undefined)
    result = [result.slice(0, start), value, result.slice(end)].join(' ')
    start = result.lastIndexOf('var(')
  }
  return result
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
    throw new Error(`${css} is not computed to a single value: ${value}`)
  }
  const [, number, unit = ''] = match
  return { number: Number(number), unit }
}

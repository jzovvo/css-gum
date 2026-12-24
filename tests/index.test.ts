import { runInNewContext } from 'node:vm'
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { formulaOf, gumNames } from '../src/formulas'
import * as gum from '../src/index'

const viewportCases = ['', 'd', 'l', 's'].flatMap((prefix) =>
  ['w', 'h'].flatMap((side) =>
    ['', 'c', 'e'].map((mode) => ({
      name: `${prefix}v${side}${mode}`,
      unit: `${prefix}v${side}`,
      side,
      mode,
    })),
  ),
)

const call = (name: string, ...args: unknown[]): string =>
  Reflect.apply(Reflect.get(gum, name), undefined, args)

const computeIgnoringUnits = (
  css: string,
  variables: Record<string, number>,
  units: Record<string, number>,
) => {
  let expression = css
  const innermostVar = /var\((--[\w-]+)(?:, ([^()]*))?\)/
  while (innermostVar.test(expression)) {
    expression = expression.replace(innermostVar, (_, name: string, fallback?: string) =>
      String(variables[name] ?? fallback),
    )
  }
  for (const [unit, size] of Object.entries(units)) {
    expression = expression.replace(new RegExp(`\\b${unit}(?!\\w)`, 'g'), `(${size})`)
  }
  expression = expression
    .replace(/(\d)(px|em)\b/g, '$1')
    .replace(/100%/g, '100')
    .replace(/calc\(/g, '(')
    .replace(/\b(min|max)\(/g, 'Math.$1(')
  return runInNewContext(expression)
}

const width = { draft: '--gum-draft', max: '--gum-max', align: '--gum-align' }
const height = { draft: '--gum-draft-h', max: '--gum-max-h', align: '--gum-align-h' }

const settings = [
  { title: 'only the draft size', max: undefined, align: undefined },
  { title: 'a stopping size', max: 1920, align: undefined },
  { title: 'an alignment', max: undefined, align: 0.8 },
  { title: 'a stopping size and left alignment', max: 1920, align: 0 },
]

describe.each(viewportCases)('$name', ({ name, unit, side, mode }) => {
  const [own, other] = side === 'w' ? [width, height] : [height, width]

  it.each(settings)('follows the CSS variables: $title', ({ max, align }) => {
    for (const viewport of [375, 1440, 1700, 2560]) {
      for (const value of [-9.22, 0, 20, 300]) {
        for (const draft of [undefined, 1000.5]) {
          const variables: Record<string, number> = {
            [own.draft]: 1440,
            [other.draft]: 111,
            [other.max]: 222,
            [other.align]: 3,
          }
          if (max !== undefined) {
            variables[own.max] = max
          }
          if (align !== undefined) {
            variables[own.align] = align
          }

          const size = draft ?? 1440
          const stop = draft ?? max ?? 1440
          const capped = (value * Math.min(viewport, stop)) / size
          const offset = Math.max(0, viewport - stop) * (align ?? 0.5)
          const expected =
            mode === '' ? (value * viewport) / size : mode === 'c' ? capped : offset + capped

          const css = call(name, value, draft)
          expect(
            computeIgnoringUnits(css, variables, { [`100${unit}`]: viewport }),
            css,
          ).toBeCloseTo(expected, 6)
        }
      }
    }
  })
})

describe('percent, em and lh', () => {
  it('do not type-check with only one number', () => {
    expectTypeOf<Parameters<typeof gum.percent>['length']>().toEqualTypeOf<2>()
    expectTypeOf<Parameters<typeof gum.em>['length']>().toEqualTypeOf<2>()
    expectTypeOf<Parameters<typeof gum.lh>['length']>().toEqualTypeOf<2>()
  })

  it.each([
    [25, 100],
    [-1.5, 16],
    [35.5, -77],
    [0, 424],
  ])('compute %s of %s', (dividend, divisor) => {
    const quotient = dividend / divisor
    expect(computeIgnoringUnits(gum.percent(dividend, divisor), {}, {})).toBeCloseTo(
      quotient * 100,
      6,
    )
    expect(computeIgnoringUnits(gum.em(dividend, divisor), {}, {})).toBeCloseTo(quotient, 6)
    expect(computeIgnoringUnits(gum.lh(dividend, divisor), {}, {})).toBeCloseTo(quotient, 6)
  })
})

it.each([
  [gum.vw(300), 'calc(300 * 100vw / var(--gum-draft))'],
  [
    gum.vwc(300),
    'calc(300 * min(100vw, var(--gum-max, var(--gum-draft)) * 1px) / var(--gum-draft))',
  ],
  [
    gum.dvhe(100),
    'calc(max(0px, 100dvh - var(--gum-max-h, var(--gum-draft-h)) * 1px) * var(--gum-align-h, 0.5) + 100 * min(100dvh, var(--gum-max-h, var(--gum-draft-h)) * 1px) / var(--gum-draft-h))',
  ],
  [gum.vwc(20, 1440), 'calc(20 * min(100vw, 1440 * 1px) / 1440)'],
  [gum.percent(25, 100), 'calc(25 / 100 * 100%)'],
  [gum.em(24, 16), 'calc(24 / 16 * 1em)'],
  [gum.lh(24, 16), 'calc(24 / 16)'],
])('returns valid CSS with its units: %s', (css, expected) => {
  expect(css).toBe(expected)
})

it('counts numeric strings as numbers', () => {
  expect(gum.vw('20', '1440')).toBe(gum.vw(20, 1440))
  expect(gum.percent(' 25 ', '100')).toBe(gum.percent(25, 100))
})

it('exports the 27 functions and nothing else', () => {
  expect(Object.keys(gum).sort()).toEqual(
    [...viewportCases.map(({ name }) => name), 'percent', 'em', 'lh'].sort(),
  )
})

it('exports every name the plugins replace', () => {
  expect(Object.keys(gum).sort()).toEqual([...gumNames].sort())
})

describe('wrong arguments', () => {
  const warn = vi.fn()

  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(warn)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    warn.mockClear()
  })

  it.each([
    ['vw', ['abc'], 'vw("abc"): "abc" is not a finite number'],
    ['vw', [''], 'vw(""): "" is not a finite number'],
    ['vw', [' '], 'vw(" "): " " is not a finite number'],
    ['vw', [null], 'vw(null): null is not a finite number'],
    ['vw', [true], 'vw(true): true is not a finite number'],
    ['vw', [NaN], 'vw(NaN): NaN is not a finite number'],
    ['vw', [Infinity], 'vw(Infinity): Infinity is not a finite number'],
    ['vw', [Object.create(null)], 'vw(an object): an object is not a finite number'],
    ['vw', [Symbol('x')], 'vw(Symbol(x)): Symbol(x) is not a finite number'],
    ['vw', [20, null], 'vw(20, null): null is not a finite number'],
    ['vwc', [20, '20px'], 'vwc(20, "20px"): "20px" is not a finite number'],
    ['vw', [], 'vw(): needs a number'],
    ['vhe', [undefined, 1440], 'vhe(undefined, 1440): needs a number'],
    ['percent', [1], 'percent(1): needs 2 numbers'],
    ['em', [], 'em(): needs 2 numbers'],
    ['lh', [1, undefined], 'lh(1, undefined): needs 2 numbers'],
    ['vw', [20, 1440, 1], 'vw(20, 1440, 1): takes at most 2 arguments'],
    ['percent', [1, 2, 0], 'percent(1, 2, 0): takes at most 2 arguments'],
    ['vw', [20, 0], 'vw(20, 0): the draft size must be greater than 0'],
    ['svhc', [20, -1440], 'svhc(20, -1440): the draft size must be greater than 0'],
    ['percent', [1, 0], 'percent(1, 0): cannot divide by 0'],
    ['em', [0, 0], 'em(0, 0): cannot divide by 0'],
    ['lh', [1, '0'], 'lh(1, "0"): cannot divide by 0'],
  ])('%s: returns an empty string and warns once (case %#)', (name, args, message) => {
    expect(call(name, ...args)).toBe('')
    expect(warn.mock.calls).toEqual([[expect.stringContaining(message)]])
  })

  it('leaves the reporting to whoever asks for a formula', () => {
    expect(formulaOf('vw')(['abc'])).toEqual({ reason: '"abc" is not a finite number' })
    expect(formulaOf('percent')(['1', '0'])).toEqual({ reason: 'cannot divide by 0' })
    expect(warn).not.toHaveBeenCalled()
  })
})

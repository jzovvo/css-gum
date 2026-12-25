import { describe, expect, expectTypeOf, it } from 'vitest'
import { gumNames } from '../../src/formulas'
import * as gum from '../../src/index'
import { computedValue } from './computed-css'

const units = ['', 'd', 'l', 's'].flatMap((prefix) =>
  ['w', 'h'].map((side) => ({ unit: `${prefix}v${side}`, side })),
)
const modes = [
  ['plain', ''],
  ['capped', 'c'],
  ['positioned', 'e'],
] as const
const viewportNames = units.flatMap(({ unit }) => modes.map(([, suffix]) => `${unit}${suffix}`))

const call = (name: string, ...args: unknown[]): string =>
  Reflect.apply(Reflect.get(gum, name), undefined, args)

const width = { draft: '--gum-draft', max: '--gum-max', align: '--gum-align' }
const height = { draft: '--gum-draft-h', max: '--gum-max-h', align: '--gum-align-h' }

const expectValue = (
  css: string,
  computed: ReturnType<typeof computedValue>,
  expected: number,
  unit: string,
  digits: number,
) => {
  const printedUnit = expected === 0 && unit !== '%' ? '' : unit

  expect(computed.number, css).toBeCloseTo(expected, digits)
  expect(computed.unit, css).toBe(printedUnit)
}

interface Settings {
  draft?: number
  max?: number
  align?: number
}
type ValuePerMode = Record<(typeof modes)[number][0], number>
type Row = [args: number[], screen: number, settings: Settings, expected: ValuePerMode]

const casesBySource: Record<string, Row[]> = {
  'README setup: screen widths, on the 1440 design': [
    [[300], 1280, {}, { plain: 266.667, capped: 266.667, positioned: 266.667 }],
    [[300], 1440, {}, { plain: 300, capped: 300, positioned: 300 }],
    [[300], 1920, {}, { plain: 400, capped: 300, positioned: 540 }],
  ],
  'README setup: the sticker, vwe(100)': [
    [[100], 1280, {}, { plain: 88.889, capped: 88.889, positioned: 88.889 }],
    [[100], 1440, {}, { plain: 100, capped: 100, positioned: 100 }],
    [[100], 1920, {}, { plain: 133.333, capped: 100, positioned: 340 }],
    [[100], 2560, {}, { plain: 177.778, capped: 100, positioned: 660 }],
  ],
  'README setup: --gum-max 1920': [
    [[300], 1440, { max: 1920 }, { plain: 300, capped: 300, positioned: 300 }],
    [[300], 1920, { max: 1920 }, { plain: 400, capped: 400, positioned: 400 }],
    [[300], 2560, { max: 1920 }, { plain: 533.333, capped: 400, positioned: 720 }],
  ],
  'README setup: right-aligned, and positioned from the right': [
    [[100], 1920, { align: 1 }, { plain: 133.333, capped: 100, positioned: 580 }],
    [[20], 1920, { align: 0.2 }, { plain: 26.667, capped: 20, positioned: 116 }],
  ],
  'README setup: a number from another design': [
    [[300, 1920], 1440, {}, { plain: 225, capped: 225, positioned: 225 }],
    [[300, 1920], 1920, {}, { plain: 300, capped: 300, positioned: 300 }],
  ],
  'README setup: the 900 high and the 375 wide designs': [
    [[300], 1080, { draft: 900 }, { plain: 360, capped: 300, positioned: 390 }],
    [[300], 375, { draft: 375 }, { plain: 300, capped: 300, positioned: 300 }],
  ],
  'beyond the README: screens around --gum-max': [
    [[300], 1280, { max: 1920 }, { plain: 266.667, capped: 266.667, positioned: 266.667 }],
    [[300], 1700, { max: 1920 }, { plain: 354.167, capped: 354.167, positioned: 354.167 }],
    [[100], 2560, { max: 1920 }, { plain: 177.778, capped: 133.333, positioned: 453.333 }],
    [[100], 1300, { draft: 900, max: 1080 }, { plain: 144.444, capped: 120, positioned: 230 }],
    [[300], 1920, { max: 1280 }, { plain: 400, capped: 266.667, positioned: 586.667 }],
  ],
  'beyond the README: --gum-align': [
    [[100], 1280, { align: 1 }, { plain: 88.889, capped: 88.889, positioned: 88.889 }],
    [[100], 1920, { align: 0 }, { plain: 133.333, capped: 100, positioned: 100 }],
    [
      [100],
      2560,
      { max: 1920, align: 0 },
      { plain: 177.778, capped: 133.333, positioned: 133.333 },
    ],
    [
      [100],
      2560,
      { max: 1920, align: 1 },
      { plain: 177.778, capped: 133.333, positioned: 773.333 },
    ],
  ],
  'beyond the README: a second argument is also the stop': [
    [[300, 1920], 1920, { max: 1440 }, { plain: 300, capped: 300, positioned: 300 }],
    [[300, 1920], 2560, { max: 2560 }, { plain: 400, capped: 300, positioned: 620 }],
    [[100, 1920], 2560, { align: 0 }, { plain: 133.333, capped: 100, positioned: 100 }],
    [[300, 1000.5], 1440, {}, { plain: 431.784, capped: 300, positioned: 519.75 }],
  ],
  'beyond the README: negative, zero, decimal and small screens': [
    [[-9.22], 1920, {}, { plain: -12.293, capped: -9.22, positioned: 230.78 }],
    [[0], 1280, {}, { plain: 0, capped: 0, positioned: 0 }],
    [[0], 1920, {}, { plain: 0, capped: 0, positioned: 240 }],
    [[35.5], 720, {}, { plain: 17.75, capped: 17.75, positioned: 17.75 }],
    [[300], 375, {}, { plain: 78.125, capped: 78.125, positioned: 78.125 }],
    [[300], 767, { draft: 375 }, { plain: 613.6, capped: 300, positioned: 496 }],
    [[100], 767, { draft: 375 }, { plain: 204.533, capped: 100, positioned: 296 }],
  ],
  'beyond the README: negative, zero and decimal numbers with each setting': [
    [[-9.22, 1000.5], 2560, {}, { plain: -23.592, capped: -9.22, positioned: 770.53 }],
    [[-20, 1920], 1280, {}, { plain: -13.333, capped: -13.333, positioned: -13.333 }],
    [[-20, 1920], 2560, {}, { plain: -26.667, capped: -20, positioned: 300 }],
    [[-20], 1280, { max: 1920 }, { plain: -17.778, capped: -17.778, positioned: -17.778 }],
    [[-20], 2560, { max: 1920 }, { plain: -35.556, capped: -26.667, positioned: 293.333 }],
    [[-20], 1280, { align: 0.2 }, { plain: -17.778, capped: -17.778, positioned: -17.778 }],
    [[-20], 1920, { align: 0.2 }, { plain: -26.667, capped: -20, positioned: 76 }],
    [
      [-20],
      2560,
      { max: 1920, align: 0.2 },
      { plain: -35.556, capped: -26.667, positioned: 101.333 },
    ],
    [
      [-20, 1920],
      2560,
      { max: 2560, align: 0.2 },
      { plain: -26.667, capped: -20, positioned: 108 },
    ],
    [[0, 1920], 2560, {}, { plain: 0, capped: 0, positioned: 320 }],
    [[0], 2560, { max: 1920 }, { plain: 0, capped: 0, positioned: 320 }],
    [[0], 1920, { align: 0.2 }, { plain: 0, capped: 0, positioned: 96 }],
    [[35.5, 1920], 2560, {}, { plain: 47.333, capped: 35.5, positioned: 355.5 }],
    [[35.5], 2560, { max: 1920 }, { plain: 63.111, capped: 47.333, positioned: 367.333 }],
    [[35.5], 1920, { align: 0.2 }, { plain: 47.333, capped: 35.5, positioned: 131.5 }],
  ],
}

describe.each(units)(`$unit: ${modes.map(([mode]) => mode).join(', ')}`, ({ unit, side }) => {
  const [own, other] = side === 'w' ? [width, height] : [height, width]
  const otherSide = { [other.draft]: 111, [other.max]: 222, [other.align]: 3 }

  const expectEachMode = (
    args: number[],
    screen: number,
    variables: Record<string, number | undefined>,
    expected: ValuePerMode,
  ) => {
    for (const [mode, suffix] of modes) {
      const css = call(`${unit}${suffix}`, ...args)
      const computed = computedValue('left', css, variables, { unit, screen })

      expectValue(css, computed, expected[mode], 'px', 2)
    }
  }

  it('are invalid with no draft size in CSS or in the call', () => {
    const variables = { ...otherSide, [own.max]: 1920, [own.align]: 1 }

    for (const [, suffix] of modes) {
      const css = call(`${unit}${suffix}`, 300)

      expect(() => computedValue('left', css, variables, { unit, screen: 2560 }), css).toThrow(
        'not computed',
      )
    }
  })

  it('need no CSS variable when the call gives the draft size', () => {
    expectEachMode([300, 1920], 2560, {}, { plain: 400, capped: 300, positioned: 620 })
  })

  describe.each(Object.entries(casesBySource))('%s', (_, rows) => {
    it.each(rows)(
      '%j on a %d screen with %j',
      (args, screen, { draft = 1440, max, align }, expected) => {
        const variables = {
          [own.draft]: draft,
          [own.max]: max,
          [own.align]: align,
          ...otherSide,
        }

        expectEachMode(args, screen, variables, expected)
      },
    )
  })
})

describe('percent, em and lh', () => {
  it('do not type-check with only one number', () => {
    expectTypeOf<Parameters<typeof gum.percent>['length']>().toEqualTypeOf<2>()
    expectTypeOf<Parameters<typeof gum.em>['length']>().toEqualTypeOf<2>()
    expectTypeOf<Parameters<typeof gum.lh>['length']>().toEqualTypeOf<2>()
  })

  it.each([
    [35.5, 77, 46.1039, 0.461039],
    [2, 20, 10, 0.1],
    [39, 26, 150, 1.5],
    [-1.5, 16, -9.375, -0.09375],
    [35.5, -77, -46.1039, -0.461039],
    [0, 424, 0, 0],
  ])('compute %d of %d', (dividend, divisor, percentage, quotient) => {
    for (const [name, property, expected, unit] of [
      ['percent', 'width', percentage, '%'],
      ['em', 'letter-spacing', quotient, 'em'],
      ['lh', 'line-height', quotient, ''],
    ] as const) {
      const css = call(name, dividend, divisor)
      const computed = computedValue(property, css)

      expectValue(css, computed, expected, unit, 4)
    }
  })
})

it('counts numeric strings as numbers', () => {
  expect(gum.vw('20', '1440')).toBe(gum.vw(20, 1440))
  expect(gum.percent(' 25 ', '100')).toBe(gum.percent(25, 100))
})

it('exports the 27 functions and nothing else', () => {
  expect(Object.keys(gum).sort()).toEqual([...viewportNames, 'percent', 'em', 'lh'].sort())
})

it('exports every name the plugins replace', () => {
  expect(Object.keys(gum).sort()).toEqual([...gumNames].sort())
})

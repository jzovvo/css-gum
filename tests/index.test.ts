import { describe, expect, expectTypeOf, it } from 'vitest'
import { gumNames } from '../src/formulas'
import * as gum from '../src/index'
import { computedValue } from './computed-css'

const units = ['', 'd', 'l', 's'].flatMap((prefix) =>
  ['w', 'h'].map((side) => ({ unit: `${prefix}v${side}`, side })),
)
const viewportNames = units.flatMap(({ unit }) => ['', 'c', 'e'].map((mode) => `${unit}${mode}`))

const call = (name: string, ...args: unknown[]): string =>
  Reflect.apply(Reflect.get(gum, name), undefined, args)

const width = { draft: '--gum-draft', max: '--gum-max', align: '--gum-align' }
const height = { draft: '--gum-draft-h', max: '--gum-max-h', align: '--gum-align-h' }

const inReadme = (value: number) => value

const printedUnit = (value: number, unit: string) => (value === 0 && unit !== '%' ? '' : unit)

interface Settings {
  draft?: number
  max?: number
  align?: number
}
type Row = [
  args: number[],
  screen: number,
  settings: Settings,
  plain: number,
  capped: number,
  positioned: number,
]

const casesBySource: Record<string, Row[]> = {
  'README setup: screen widths, on the 1440 design': [
    [[300], 1280, {}, inReadme(266.667), inReadme(266.667), 266.667],
    [[300], 1440, {}, inReadme(300), inReadme(300), 300],
    [[300], 1920, {}, inReadme(400), inReadme(300), 540],
  ],
  'README setup: the sticker, vwe(100)': [
    [[100], 1280, {}, 88.889, 88.889, inReadme(88.889)],
    [[100], 1440, {}, 100, 100, inReadme(100)],
    [[100], 1920, {}, 133.333, 100, inReadme(340)],
    [[100], 2560, {}, 177.778, 100, inReadme(660)],
  ],
  'README setup: --gum-max 1920': [
    [[300], 1440, { max: 1920 }, 300, inReadme(300), 300],
    [[300], 1920, { max: 1920 }, 400, inReadme(400), 400],
    [[300], 2560, { max: 1920 }, 533.333, inReadme(400), 720],
  ],
  'README setup: right-aligned, and positioned from the right': [
    [[100], 1920, { align: 1 }, 133.333, 100, inReadme(580)],
    [[20], 1920, { align: 0.2 }, 26.667, 20, inReadme(116)],
  ],
  'README setup: a number from another design': [
    [[300, 1920], 1440, {}, inReadme(225), 225, 225],
    [[300, 1920], 1920, {}, inReadme(300), 300, 300],
  ],
  'README setup: the 900 high and the 375 wide designs': [
    [[300], 1080, { draft: 900 }, inReadme(360), 300, 390],
    [[300], 375, { draft: 375 }, inReadme(300), 300, 300],
  ],
  'beyond the README: screens around --gum-max': [
    [[300], 1280, { max: 1920 }, 266.667, 266.667, 266.667],
    [[300], 1700, { max: 1920 }, 354.167, 354.167, 354.167],
    [[100], 2560, { max: 1920 }, 177.778, 133.333, 453.333],
    [[100], 1300, { draft: 900, max: 1080 }, 144.444, 120, 230],
    [[300], 1920, { max: 1280 }, 400, 266.667, 586.667],
  ],
  'beyond the README: --gum-align': [
    [[100], 1280, { align: 1 }, 88.889, 88.889, 88.889],
    [[100], 1920, { align: 0 }, 133.333, 100, 100],
    [[100], 2560, { max: 1920, align: 0 }, 177.778, 133.333, 133.333],
    [[100], 2560, { max: 1920, align: 1 }, 177.778, 133.333, 773.333],
  ],
  'beyond the README: a second argument is also the stop': [
    [[300, 1920], 1920, { max: 1440 }, 300, 300, 300],
    [[300, 1920], 2560, { max: 2560 }, 400, 300, 620],
    [[100, 1920], 2560, { align: 0 }, 133.333, 100, 100],
    [[300, 1000.5], 1440, {}, 431.784, 300, 519.75],
  ],
  'beyond the README: negative, zero, decimal and small screens': [
    [[-9.22], 1920, {}, -12.293, -9.22, 230.78],
    [[0], 1280, {}, 0, 0, 0],
    [[0], 1920, {}, 0, 0, 240],
    [[35.5], 720, {}, 17.75, 17.75, 17.75],
    [[300], 375, {}, 78.125, 78.125, 78.125],
    [[300], 767, { draft: 375 }, 613.6, 300, 496],
    [[100], 767, { draft: 375 }, 204.533, 100, 296],
  ],
  'beyond the README: negative, zero and decimal numbers with each setting': [
    [[-9.22, 1000.5], 2560, {}, -23.592, -9.22, 770.53],
    [[-20, 1920], 1280, {}, -13.333, -13.333, -13.333],
    [[-20, 1920], 2560, {}, -26.667, -20, 300],
    [[-20], 1280, { max: 1920 }, -17.778, -17.778, -17.778],
    [[-20], 2560, { max: 1920 }, -35.556, -26.667, 293.333],
    [[-20], 1280, { align: 0.2 }, -17.778, -17.778, -17.778],
    [[-20], 1920, { align: 0.2 }, -26.667, -20, 76],
    [[-20], 2560, { max: 1920, align: 0.2 }, -35.556, -26.667, 101.333],
    [[-20, 1920], 2560, { max: 2560, align: 0.2 }, -26.667, -20, 108],
    [[0, 1920], 2560, {}, 0, 0, 320],
    [[0], 2560, { max: 1920 }, 0, 0, 320],
    [[0], 1920, { align: 0.2 }, 0, 0, 96],
    [[35.5, 1920], 2560, {}, 47.333, 35.5, 355.5],
    [[35.5], 2560, { max: 1920 }, 63.111, 47.333, 367.333],
    [[35.5], 1920, { align: 0.2 }, 47.333, 35.5, 131.5],
  ],
}

describe.each(units)('$unit: plain, capped and positioned', ({ unit, side }) => {
  const [own, other] = side === 'w' ? [width, height] : [height, width]
  const otherSide = { [other.draft]: 111, [other.max]: 222, [other.align]: 3 }

  it('are invalid with no draft size in CSS or in the call', () => {
    const variables = { ...otherSide, [own.max]: 1920, [own.align]: 1 }

    for (const mode of ['', 'c', 'e']) {
      const css = call(`${unit}${mode}`, 300)

      expect(() => computedValue('left', css, variables, { unit, screen: 2560 }), css).toThrow(
        'not computed',
      )
    }
  })

  it('need no CSS variable when the call gives the draft size', () => {
    for (const [mode, expected] of [
      ['', 400],
      ['c', 300],
      ['e', 620],
    ] as const) {
      const css = call(`${unit}${mode}`, 300, 1920)

      const computed = computedValue('left', css, {}, { unit, screen: 2560 })

      expect(computed.number, css).toBeCloseTo(expected, 2)
      expect(computed.unit, css).toBe('px')
    }
  })

  describe.each(Object.entries(casesBySource))('%s', (_, rows) => {
    it.each(rows)(
      '%j on a %d screen with %j',
      (args, screen, { draft = 1440, max, align }, plain, capped, positioned) => {
        const variables = {
          [own.draft]: draft,
          [own.max]: max,
          [own.align]: align,
          ...otherSide,
        }

        for (const [mode, expected] of [
          ['', plain],
          ['c', capped],
          ['e', positioned],
        ] as const) {
          const css = call(`${unit}${mode}`, ...args)
          const computed = computedValue('left', css, variables, { unit, screen })

          expect(computed.number, css).toBeCloseTo(expected, 2)
          expect(computed.unit, css).toBe(printedUnit(expected, 'px'))
        }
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
    [35.5, 77, inReadme(46.1039), 0.461039],
    [2, 20, 10, inReadme(0.1)],
    [39, 26, 150, inReadme(1.5)],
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

      expect(computed.number, css).toBeCloseTo(expected, 4)
      expect(computed.unit, css).toBe(printedUnit(expected, unit))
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

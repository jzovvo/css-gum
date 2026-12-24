import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formulaOf, gumNames } from '../src/formulas'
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

// lightningcss prints a zero length without its unit, as CSS allows.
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

// The px a browser shows for vw(…args), vwc(…args) and vwe(…args), and the same for every other unit.
// The design is 1440 wide unless the row says otherwise. Rows marked README are its examples;
// the others are the same sums for cases it does not show.
const rows: Row[] = [
  // no --gum-max or --gum-align
  [[300], 375, {}, 78.125, 78.125, 78.125],
  [[300], 1280, {}, 266.667, 266.667, 266.667], // README: vw, vwc
  [[300], 1440, {}, 300, 300, 300],
  [[300], 1920, {}, 400, 300, 540], // README: vw, vwc; vwe is 480 spare / 2 + 300
  [[100], 1280, {}, 88.889, 88.889, 88.889], // README: the sticker, vwe(100)
  [[100], 1440, {}, 100, 100, 100], // README: the sticker
  [[100], 1920, {}, 133.333, 100, 340], // README: the sticker
  [[100], 2560, {}, 177.778, 100, 660], // README: the sticker
  // --gum-max: narrower than the design, between the two, at it and wider
  [[300], 1280, { max: 1920 }, 266.667, 266.667, 266.667],
  [[300], 1440, { max: 1920 }, 300, 300, 300],
  [[300], 1700, { max: 1920 }, 354.167, 354.167, 354.167],
  [[300], 1920, { max: 1920 }, 400, 400, 400], // README: vwc with --gum-max
  [[300], 2560, { max: 1920 }, 533.333, 400, 720], // README: vwc with --gum-max
  [[100], 2560, { max: 1920 }, 177.778, 133.333, 453.333],
  // --gum-align
  [[100], 1280, { align: 1 }, 88.889, 88.889, 88.889],
  [[100], 1920, { align: 0 }, 133.333, 100, 100],
  [[100], 1920, { align: 1 }, 133.333, 100, 580], // README: right-aligned
  [[20], 1920, { align: 0.2 }, 26.667, 20, 116], // README: from the right
  [[100], 2560, { max: 1920, align: 0 }, 177.778, 133.333, 133.333],
  [[100], 2560, { max: 1920, align: 1 }, 177.778, 133.333, 773.333],
  // a second argument is the design and the stop, whatever --gum-draft and --gum-max say
  [[300, 1920], 1440, {}, 225, 225, 225], // README: another design
  [[300, 1920], 1920, {}, 300, 300, 300], // README: another design
  [[300, 1920], 1920, { max: 1440 }, 300, 300, 300],
  [[300, 1920], 2560, { max: 2560 }, 400, 300, 620],
  [[100, 1920], 2560, { align: 0 }, 133.333, 100, 100],
  [[300, 1000.5], 1440, {}, 431.784, 300, 519.75],
  // negative numbers, zero and decimals
  [[-9.22], 1920, {}, -12.293, -9.22, 230.78],
  [[0], 1280, {}, 0, 0, 0],
  [[0], 1920, {}, 0, 0, 240],
  [[35.5], 720, {}, 17.75, 17.75, 17.75],
  // a 375 wide mobile design
  [[300], 375, { draft: 375 }, 300, 300, 300],
  [[300], 767, { draft: 375 }, 613.6, 300, 496],
  [[100], 767, { draft: 375 }, 204.533, 100, 296],
  // a 900 high design
  [[300], 1080, { draft: 900 }, 360, 300, 390], // README: vh(300)
  [[100], 1300, { draft: 900, max: 1080 }, 144.444, 120, 230],
]

describe.each(units)('$unit: plain, capped and positioned', ({ unit, side }) => {
  const [own, other] = side === 'w' ? [width, height] : [height, width]

  it.each(rows)(
    '%j on a %d screen with %j',
    (args, screen, { draft = 1440, max, align }, plain, capped, positioned) => {
      const variables = {
        [own.draft]: draft,
        [own.max]: max,
        [own.align]: align,
        [other.draft]: 111,
        [other.max]: 222,
        [other.align]: 3,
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

describe('percent, em and lh', () => {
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

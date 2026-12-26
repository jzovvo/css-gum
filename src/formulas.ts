type Conversion = { css: string } | { reason: string }
export type Formula = (args: readonly unknown[]) => Conversion

export const describeArgument = (arg: unknown) => {
  if (typeof arg === 'string') {
    return JSON.stringify(arg)
  }
  return Object(arg) === arg ? 'an object' : String(arg)
}

const toNumber = (arg: unknown) =>
  typeof arg === 'number' || (typeof arg === 'string' && arg.trim() !== '') ? Number(arg) : NaN

const fromNumbers =
  (required: 1 | 2, convert: (first: number, second?: number) => Conversion): Formula =>
  (args) => {
    if (args.length > 2) {
      return { reason: 'takes at most 2 arguments' }
    }

    const [first, second] = args.map((arg) => (arg === undefined ? undefined : toNumber(arg)))
    if (first === undefined || (required === 2 && second === undefined)) {
      return { reason: required === 1 ? 'needs a number' : 'needs 2 numbers' }
    }

    const wrong = args.findIndex((arg) => arg !== undefined && !Number.isFinite(toNumber(arg)))
    if (wrong !== -1) {
      return { reason: `${describeArgument(args[wrong])} is not a finite number` }
    }

    return convert(first, second)
  }

type Axis = '' | '-h'

interface ViewportTerms {
  value: number
  unit: string
  size: number | string
  stop: string
  axis: Axis
}
type ViewportCss = (terms: ViewportTerms) => string

export const settingName = (setting: 'draft' | 'max' | 'align', axis: Axis) =>
  `--gum-${setting}${axis}`

const cappedTerm = ({ value, unit, size, stop }: ViewportTerms) =>
  `${value} * min(100${unit}, ${stop}) / ${size}`

const scaled: ViewportCss = ({ value, unit, size }) => `calc(${value} * 100${unit} / ${size})`
const capped: ViewportCss = (terms) => `calc(${cappedTerm(terms)})`
const offsetAndCapped: ViewportCss = (terms) => {
  const { unit, stop, axis } = terms
  const offset = `max(0px, 100${unit} - ${stop}) * var(${settingName('align', axis)}, 0.5)`
  return `calc(${offset} + ${cappedTerm(terms)})`
}

const prefixes = ['', 'd', 'l', 's'] as const
const axes = [
  ['w', ''],
  ['h', '-h'],
] as const
const modes = [
  ['', scaled],
  ['c', capped],
  ['e', offsetAndCapped],
] as const
const ratios = [
  ['percent', ' * 100%'],
  ['em', ' * 1em'],
  ['lh', ''],
] as const

export type ViewportName =
  `${(typeof prefixes)[number]}v${(typeof axes)[number][0]}${(typeof modes)[number][0]}`
export type RatioName = (typeof ratios)[number][0]
export type GumName = ViewportName | RatioName

const viewportFormula = (unit: string, axis: Axis, toCss: ViewportCss) =>
  fromNumbers(1, (value, draft) => {
    if (draft !== undefined && draft <= 0) {
      return { reason: 'the draft size must be greater than 0' }
    }

    const size = draft ?? `var(${settingName('draft', axis)})`
    const stop = `${draft ?? `var(${settingName('max', axis)}, ${size})`} * 1px`
    return { css: toCss({ value, unit, size, stop, axis }) }
  })

const ratioFormula = (scale: string) =>
  fromNumbers(2, (dividend, divisor) =>
    divisor === 0
      ? { reason: 'cannot divide by 0' }
      : { css: `calc(${dividend} / ${divisor}${scale})` },
  )

const namedFormulas: (readonly [GumName, Formula])[] = [
  ...prefixes.flatMap((prefix) =>
    axes.flatMap(([letter, axis]) =>
      modes.map(([mode, toCss]) => {
        const name: ViewportName = `${prefix}v${letter}${mode}`
        return [name, viewportFormula(`${prefix}v${letter}`, axis, toCss)] as const
      }),
    ),
  ),
  ...ratios.map(([name, scale]) => [name, ratioFormula(scale)] as const),
]

const formulas = Object.fromEntries<Formula>(namedFormulas)

export const gumNames: readonly GumName[] = namedFormulas.map(([name]) => name)
export const formulaOf = (name: GumName): Formula => formulas[name]

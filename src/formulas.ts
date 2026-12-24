type Mode = '' | 'c' | 'e'
type Prefix = '' | 'd' | 'l' | 's'
type Axis = 'w' | 'h'
export type ViewportName = `${Prefix}v${Axis}${Mode}`
export type RatioName = 'percent' | 'em' | 'lh'
export type GumName = ViewportName | RatioName

const prefixes: Prefix[] = ['', 'd', 'l', 's']
const axes: Axis[] = ['w', 'h']
const modes: Mode[] = ['', 'c', 'e']
const ratioNames: RatioName[] = ['percent', 'em', 'lh']

export const gumNames: readonly GumName[] = [
  ...prefixes.flatMap((prefix) =>
    axes.flatMap((axis) => modes.map((mode): ViewportName => `${prefix}v${axis}${mode}`)),
  ),
  ...ratioNames,
]

export type Conversion = { css: string } | { reason: string }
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

const viewportFormula = (unit: string, mode: Mode) => {
  const axis = unit.endsWith('h') ? '-h' : ''

  return fromNumbers(1, (value, draft) => {
    if (draft !== undefined && draft <= 0) {
      return { reason: 'the draft size must be greater than 0' }
    }

    const size = draft ?? `var(--gum-draft${axis})`
    if (mode === '') {
      return { css: `calc(${value} * 100${unit} / ${size})` }
    }

    const stop = `${draft ?? `var(--gum-max${axis}, ${size})`} * 1px`
    const capped = `${value} * min(100${unit}, ${stop}) / ${size}`
    if (mode === 'c') {
      return { css: `calc(${capped})` }
    }

    const offset = `max(0px, 100${unit} - ${stop}) * var(--gum-align${axis}, 0.5)`
    return { css: `calc(${offset} + ${capped})` }
  })
}

const ratioFormula = (scale: '' | ' * 100%' | ' * 1em') =>
  fromNumbers(2, (dividend, divisor) =>
    divisor === 0
      ? { reason: 'cannot divide by 0' }
      : { css: `calc(${dividend} / ${divisor}${scale})` },
  )

export const formulaOf = (name: GumName): Formula => {
  if (name === 'percent') {
    return ratioFormula(' * 100%')
  }
  if (name === 'em') {
    return ratioFormula(' * 1em')
  }
  if (name === 'lh') {
    return ratioFormula('')
  }

  const mode = name.endsWith('c') ? 'c' : name.endsWith('e') ? 'e' : ''
  return viewportFormula(name.slice(0, name.length - mode.length), mode)
}

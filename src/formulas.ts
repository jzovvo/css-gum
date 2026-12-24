const prefixes = ['', 'd', 'l', 's'] as const
const sides = ['w', 'h'] as const
const modes = ['', 'c', 'e'] as const

type Mode = (typeof modes)[number]
export type ViewportName = `${(typeof prefixes)[number]}v${(typeof sides)[number]}${Mode}`
export type RatioName = 'percent' | 'em' | 'lh'
export type GumName = ViewportName | RatioName

export type Conversion = { css: string } | { reason: string }
export type Formula = (args: readonly unknown[]) => Conversion

export const describeArgument = (arg: unknown) => {
  if (typeof arg === 'string') {
    return JSON.stringify(arg)
  }
  // String() throws on an object without a prototype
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
    if (args.slice(0, required).filter((arg) => arg !== undefined).length < required) {
      return { reason: required === 1 ? 'needs a number' : 'needs 2 numbers' }
    }

    const wrong = args.findIndex((arg) => arg !== undefined && !Number.isFinite(toNumber(arg)))
    if (wrong !== -1) {
      return { reason: `${describeArgument(args[wrong])} is not a finite number` }
    }

    const [first, second] = args.map((arg) => (arg === undefined ? undefined : toNumber(arg)))
    return convert(first!, second)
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

    // --gum-max belongs to the draft of the current breakpoint, not to one given in the call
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

const viewportFormulas = prefixes.flatMap((prefix) =>
  sides.flatMap((side) =>
    modes.map(
      (mode) => [`${prefix}v${side}${mode}`, viewportFormula(`${prefix}v${side}`, mode)] as const,
    ),
  ),
)

export const formulas = Object.fromEntries([
  ...viewportFormulas,
  ['percent', ratioFormula(' * 100%')],
  ['em', ratioFormula(' * 1em')],
  ['lh', ratioFormula('')],
]) as Record<GumName, Formula>

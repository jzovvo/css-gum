import { describeArgument, formulaOf } from './formulas'
import type { GumName, RatioName, ViewportName } from './formulas'
import { consoleWarn } from './utils/console'

type Numeric = number | string

const toCss = (name: GumName) => {
  const formula = formulaOf(name)

  return (...args: unknown[]) => {
    const conversion = formula(args)
    if ('css' in conversion) {
      return conversion.css
    }

    consoleWarn(`${name}(${args.map(describeArgument).join(', ')}): ${conversion.reason}`)
    return ''
  }
}

const viewport = (name: ViewportName): ((value: Numeric, draft?: Numeric) => string) => toCss(name)
const ratio = (name: RatioName): ((dividend: Numeric, divisor: Numeric) => string) => toCss(name)

export const vw = viewport('vw')
export const dvw = viewport('dvw')
export const lvw = viewport('lvw')
export const svw = viewport('svw')

export const vwc = viewport('vwc')
export const dvwc = viewport('dvwc')
export const lvwc = viewport('lvwc')
export const svwc = viewport('svwc')

export const vwe = viewport('vwe')
export const dvwe = viewport('dvwe')
export const lvwe = viewport('lvwe')
export const svwe = viewport('svwe')

export const vh = viewport('vh')
export const dvh = viewport('dvh')
export const lvh = viewport('lvh')
export const svh = viewport('svh')

export const vhc = viewport('vhc')
export const dvhc = viewport('dvhc')
export const lvhc = viewport('lvhc')
export const svhc = viewport('svhc')

export const vhe = viewport('vhe')
export const dvhe = viewport('dvhe')
export const lvhe = viewport('lvhe')
export const svhe = viewport('svhe')

export const percent = ratio('percent')
export const em = ratio('em')
export const lh = ratio('lh')

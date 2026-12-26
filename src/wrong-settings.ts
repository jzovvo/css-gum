import { settingName } from './formulas'
import { consoleWarn } from './utils/console'

type Advice = (amount: number, unit: string) => string

const sizeAdvice =
  (meaning: string, example: number): Advice =>
  (amount, unit) =>
    unit === 'px' && amount > 0
      ? `write ${amount}, without a unit`
      : `write the ${meaning} as a number without a unit, such as ${example}`

const shareAdvice: Advice = (amount, unit) =>
  unit === '%' && amount >= 0 && amount <= 100
    ? `write ${Number((amount / 100).toPrecision(12))}, without a unit`
    : 'write a number from 0 to 1 without a unit, such as 0.5'

const axes = [
  { axis: '', side: 'width', draft: 1440, max: 1920 },
  { axis: '-h', side: 'height', draft: 900, max: 1080 },
] as const

const guessable = new Map(
  axes.flatMap(({ axis, side, draft }) => [
    [settingName('draft', axis), sizeAdvice(`design ${side}`, draft)],
    [settingName('align', axis), shareAdvice],
  ]),
)

const settings = new Map([
  ...guessable,
  ...axes.map(
    ({ axis, side, max }) => [settingName('max', axis), sizeAdvice(`stop ${side}`, max)] as const,
  ),
])

const lengthUnit =
  'px|cm|mm|q|in|pt|pc|r?(?:em|ex|ch|ic|lh|cap)|[dls]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max)'
const numberWithOptionalUnit = new RegExp(
  `^([+-]?(?:\\d*\\.)?\\d+(?:e[+-]?\\d+)?)(%|${lengthUnit})?$`,
  'i',
)

const without = (text: string, index: number) => text.slice(0, index) + text.slice(index + 1)

const hasExtraLetter = (longer: string, shorter: string) =>
  [...longer.matchAll(/[a-z]/gi)].some(({ index }) => without(longer, index) === shorter)

const hasSwappedLetters = (written: string, real: string) =>
  [...written.matchAll(/(?=([a-z])([a-z]))/gi)].some(
    ({ index, 1: first, 2: second }) =>
      written.slice(0, index) + second + first + written.slice(index + 2) === real,
  )

const isOneLetterOff = (written: string, real: string) =>
  hasExtraLetter(written, real) || hasExtraLetter(real, written) || hasSwappedLetters(written, real)

const meantBy = (name: string) => {
  const hyphenated = name.replace(/h$/i, '-h')
  return guessable.has(hyphenated)
    ? hyphenated
    : [...guessable.keys()].find((real) => isOneLetterOff(name, real))
}

const mistakeIn = (name: string, written: string) => {
  if (!name.startsWith('--gum-')) {
    return undefined
  }

  const value = written.replace(/\/\*.*?\*\//gs, ' ').trim()
  const [, amount, unit] = numberWithOptionalUnit.exec(value) ?? []
  if (amount === undefined) {
    return undefined
  }

  const advice = settings.get(name)
  if (advice) {
    return unit && `${name}: ${value}: ${advice(Number(amount), unit.toLowerCase())}`
  }

  const meant = meantBy(name)
  return meant && `${name}: ${value}: css-gum does not read this name, did you mean ${meant}?`
}

export const warnWrongSetting = (name: string, value: string) => {
  const mistake = mistakeIn(name, value)
  if (mistake) {
    consoleWarn(mistake)
  }
}

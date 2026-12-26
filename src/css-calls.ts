import { formulaOf, gumNames } from './formulas'
import type { GumName } from './formulas'
import { consoleWarn } from './utils/console'

export interface GumOptions {
  names?: Partial<Record<GumName, string>>
}

export type CssCall = (source: string, argumentWords: readonly string[][]) => string | undefined

const groupByWrittenName = (names: NonNullable<GumOptions['names']>) => {
  const byWrittenName = new Map<string, GumName[]>()
  for (const name of gumNames) {
    const written = names[name] ?? name
    byWrittenName.set(written, [...(byWrittenName.get(written) ?? []), name])
  }
  return byWrittenName
}

const namesMistakes = (
  names: NonNullable<GumOptions['names']>,
  byWrittenName: Map<string, GumName[]>,
) => [
  ...Object.keys(names)
    .filter((key) => !(gumNames as readonly string[]).includes(key))
    .map((key) => `css-gum has no function called ${JSON.stringify(key)}`),
  ...[...byWrittenName]
    .filter(([, functions]) => functions.length > 1)
    .map(
      ([written, functions]) =>
        `${functions.join(' and ')} share the name ${JSON.stringify(written)}`,
    ),
]

export const cssCalls = ({ names = {} }: GumOptions = {}) => {
  const byWrittenName = groupByWrittenName(names)
  for (const mistake of namesMistakes(names, byWrittenName)) {
    consoleWarn(`names option: ${mistake}`)
  }

  return (written: string): CssCall | undefined => {
    const name = byWrittenName.get(written)?.at(-1)
    if (name === undefined) {
      return undefined
    }

    return (source, argumentWords) => {
      const texts = argumentWords.map((words) => words.join(' '))
      const conversion = argumentWords.some((words) => words.length > 1)
        ? { reason: 'separate the arguments with commas' }
        : formulaOf(name)(texts.join(',') === '' ? [] : texts)

      if ('reason' in conversion) {
        consoleWarn(`${source}: ${conversion.reason}`)
        return undefined
      }
      return conversion.css
    }
  }
}

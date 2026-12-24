import { formulaOf, gumNames } from './formulas'
import type { GumName } from './formulas'
import { consoleWarn } from './utils/console'

export interface GumOptions {
  names?: Partial<Record<GumName, string>>
}

export type CssCall = (source: string, argumentWords: readonly string[][]) => string | undefined

export const cssCalls = ({ names = {} }: GumOptions = {}) => {
  const byWrittenName = new Map(gumNames.map((name) => [names[name] ?? name, name]))

  return (written: string): CssCall | undefined => {
    const name = byWrittenName.get(written)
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

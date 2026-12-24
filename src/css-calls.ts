import { formulaOf, gumNames } from './formulas'
import type { GumName } from './formulas'
import { consoleWarn } from './utils/console'

export interface GumOptions {
  names?: Partial<Record<GumName, string>>
}

/** Takes the words of each comma-separated argument and the property that holds the call. */
export type CssCall = (args: readonly string[][], property: string) => string | undefined

const colorProperty =
  /color$|^(stroke|fill|--tw-gradient-(from|via|to)|--tw-scrollbar-(thumb|track))$/i

export const cssCalls = ({ names = {} }: GumOptions = {}) => {
  const byWrittenName = new Map(gumNames.map((name) => [names[name] ?? name, name]))

  return (written: string): CssCall | undefined => {
    const name = byWrittenName.get(written)
    if (name === undefined) {
      return undefined
    }

    return (args, property) => {
      const texts = args.map((words) => words.join(' '))
      const call = `${written}(${texts.join(', ')})`
      const conversion = args.some((words) => words.length > 1)
        ? { reason: 'separate the arguments with commas' }
        : // An empty call splits into one empty argument, and it has none
          formulaOf(name)(texts.join(',') === '' ? [] : texts)

      if ('reason' in conversion) {
        consoleWarn(`${call}: ${conversion.reason}`)
        return undefined
      }

      if (colorProperty.test(property)) {
        consoleWarn(`${call}: "${property}" takes a color, is "length:" missing?`)
      }
      return conversion.css
    }
  }
}

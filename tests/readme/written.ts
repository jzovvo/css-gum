import { cssCalls } from '../../src/css-calls'
import { replaceCalls } from '../../src/replace-calls'
import type { Written } from './readme'

const gumCall = cssCalls()
export const converted = (text: string) => replaceCalls(text, gumCall)

const cssFunctions = new Set(['calc', 'clamp', 'max', 'min', 'var'])
const isName = (token: string) => /\p{L}/u.test(token)

export const callsIn = (value: string) => {
  const calls: { name: string; call: string }[] = []
  replaceCalls(value, (name) => {
    if (!isName(name) || cssFunctions.has(name)) {
      return undefined
    }
    return (call) => {
      calls.push({ name, call })
      return undefined
    }
  })
  return calls
}

const hasStrayParenthesis = (value: string) => {
  const outsideCalls = replaceCalls(value, (name) => (isName(name) ? () => '' : undefined))
  return /[()]/.test(outsideCalls.replace(/url\([^()]*\)/g, ''))
}

export interface Conversion {
  selector: string
  call: string
  expected: string
}

export const checkWritten = (written: Written[]) => {
  const mistakes = new Set<string>()
  const conversions: Conversion[] = []

  for (const { selector, value, source } of written) {
    if (hasStrayParenthesis(value)) {
      mistakes.add(`a parenthesis in "${value}" belongs to no call, in ${source}`)
    }
    for (const { name, call } of callsIn(value)) {
      if (!gumCall(name)) {
        mistakes.add(
          `${call} in ${source} is neither a css-gum function nor a CSS function this check knows`,
        )
        continue
      }

      const expected = converted(call)
      if (expected === call) {
        mistakes.add(`css-gum does not accept ${call} in ${source}`)
        continue
      }
      conversions.push({ selector, call, expected })
    }
  }

  if (mistakes.size === 0 && conversions.length === 0) {
    mistakes.add('the README examples contain no calls')
  }
  return { mistakes: [...mistakes], conversions }
}

import type { CssCall } from './css-calls'

// An unquoted url(), a comment or a string is one token, so nothing inside it looks like a call
const tokenPattern =
  /url\(\s*(?!["'\s])(?:\\[\s\S]|[^\\)])*\)|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|(?:\\[\s\S]|[-_\p{L}\p{N}])+|\s+|[\s\S]/giu

const depthChange = (token: string) => (token === '(' ? 1 : token === ')' ? -1 : 0)

const closingParen = (tokens: string[], open: number) => {
  let depth = 0
  for (let index = open; index < tokens.length; index++) {
    depth += depthChange(tokens[index])
    if (depth === 0) {
      return index
    }
  }
  return -1
}

const splitArguments = (tokens: string[]) => {
  const args: string[][] = [[]]
  let word = ''
  let depth = 0

  const endWord = () => {
    if (word !== '') {
      args[args.length - 1].push(word)
      word = ''
    }
  }

  for (const token of tokens) {
    if (depth === 0 && (token === ',' || /^(\s|\/\*)/.test(token))) {
      endWord()
      if (token === ',') {
        args.push([])
      }
    } else {
      depth += depthChange(token)
      word += token
    }
  }
  endWord()
  return args
}

export const replaceCalls = (
  value: string,
  property: string,
  find: (name: string) => CssCall | undefined,
) => {
  const tokens: string[] = value.match(tokenPattern) ?? []
  let result = ''

  for (let index = 0; index < tokens.length; index++) {
    const call = tokens[index + 1] === '(' ? find(tokens[index]) : undefined
    const close = call ? closingParen(tokens, index + 1) : -1
    if (!call || close === -1) {
      result += tokens[index]
      continue
    }

    const css = call(splitArguments(tokens.slice(index + 2, close)), property)
    result += css ?? tokens.slice(index, close + 1).join('')
    // Old Lightning CSS drops the space after a call, and a later minifier can turn
    // calc() into values that the browser cannot tell apart, such as 1.5em2em
    if (css !== undefined && /^[^\s,)]/.test(tokens[close + 1] ?? '')) {
      result += ' '
    }
    index = close
  }

  return result
}

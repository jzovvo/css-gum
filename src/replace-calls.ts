import type { CssCall } from './css-calls'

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

    const source = tokens.slice(index, close + 1).join('')
    const css = call(source, splitArguments(tokens.slice(index + 2, close)), property)
    result += css ?? source
    if (css !== undefined && /^[^\s,)]/.test(tokens[close + 1] ?? '')) {
      result += ' '
    }
    index = close
  }

  return result
}

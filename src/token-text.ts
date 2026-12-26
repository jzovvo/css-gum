import type { Token, TokenOrValue } from 'lightningcss'

const shortestFloat32 = (value: number, precision = 1): number => {
  const rounded = Number(value.toPrecision(precision))
  return Number.isNaN(value) || Math.fround(rounded) === Math.fround(value)
    ? rounded
    : shortestFloat32(value, precision + 1)
}

const simpleTokenText = (token: Token) => {
  switch (token.type) {
    case 'number':
      return `${shortestFloat32(token.value)}`
    case 'percentage':
      return `${shortestFloat32(token.value * 100)}%`
    case 'dimension':
      return `${shortestFloat32(token.value)}${token.unit}`
    case 'ident':
    case 'delim':
    case 'white-space':
      return `${token.value}`
    case 'string':
      return JSON.stringify(token.value)
    case 'hash':
    case 'id-hash':
      return `#${token.value}`
    case 'at-keyword':
      return `@${token.value}`
    case 'comment':
      return `/*${token.value}*/`
    case 'comma':
      return ','
    case 'colon':
      return ':'
    case 'semicolon':
      return ';'
    case 'parenthesis-block':
      return '('
    case 'close-parenthesis':
      return ')'
    case 'square-bracket-block':
      return '['
    case 'close-square-bracket':
      return ']'
    case 'curly-bracket-block':
      return '{'
    case 'close-curly-bracket':
      return '}'
    default:
      return '…'
  }
}

const isNumeric = (part: TokenOrValue) =>
  part.type === 'length' ||
  (part.type === 'token' && ['number', 'percentage', 'dimension'].includes(part.value.type))

const partText = (part: TokenOrValue): string => {
  switch (part.type) {
    case 'token':
      return simpleTokenText(part.value)
    case 'length':
      return `${shortestFloat32(part.value.value)}${part.value.unit}`
    case 'function':
      return `${part.value.name}(${tokenText(part.value.arguments)})`
    case 'var': {
      const { name, fallback } = part.value
      return `var(${name.ident}${fallback ? `, ${tokenText(fallback)}` : ''})`
    }
    case 'dashed-ident':
      return `${part.value}`
    default:
      return '…'
  }
}

export const tokenText = (parts: TokenOrValue[]): string =>
  parts
    .map((part, index) => {
      const text = partText(part)
      const lostPlus =
        index > 0 && isNumeric(parts[index - 1]) && isNumeric(part) && !text.startsWith('-')
      return lostPlus ? `+${text}` : text
    })
    .join('')

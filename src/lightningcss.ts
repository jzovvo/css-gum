import type { Declaration, Function as LightningFunction } from 'lightningcss'
import { cssCalls } from './css-calls'
import type { GumOptions } from './css-calls'
import { replaceCalls } from './replace-calls'
import { tokenText } from './token-text'

interface GumVisitor {
  Declaration(declaration: object): void
  DeclarationExit(): void
  Function(call: object): { raw: string } | undefined
}

const propertyOfTokens = (declaration: Declaration) => {
  if (declaration.property === 'unparsed') {
    return declaration.value.propertyId.property
  }
  return declaration.property === 'custom' ? declaration.value.name : ''
}

const cssGum = (options?: GumOptions): GumVisitor => {
  const find = cssCalls(options)
  let property = ''

  return {
    Declaration(declaration: Declaration) {
      property = propertyOfTokens(declaration)
    },
    DeclarationExit() {
      property = ''
    },
    Function(call: LightningFunction) {
      if (!find(call.name)) {
        return undefined
      }

      const written = tokenText([{ type: 'function', value: call }])
      const css = replaceCalls(written, property, find)
      return css === written ? undefined : { raw: css }
    },
  }
}

export default cssGum
export { cssGum as 'module.exports' }

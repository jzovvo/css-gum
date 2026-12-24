import type { Function as LightningFunction } from 'lightningcss'
import { cssCalls } from './css-calls'
import type { GumOptions } from './css-calls'
import { replaceCalls } from './replace-calls'
import { tokenText } from './token-text'

interface GumVisitor {
  Function(call: object): { raw: string } | undefined
}

const cssGum = (options?: GumOptions): GumVisitor => {
  const find = cssCalls(options)

  return {
    Function(call: LightningFunction) {
      if (!find(call.name)) {
        return undefined
      }

      const written = tokenText([{ type: 'function', value: call }])
      const css = replaceCalls(written, find)
      return css === written ? undefined : { raw: css }
    },
  }
}

export default cssGum
export { cssGum as 'module.exports' }

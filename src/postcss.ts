import type { PluginCreator } from 'postcss'
import { cssCalls } from './css-calls'
import type { GumOptions } from './css-calls'
import { replaceCalls } from './replace-calls'

const cssGum: PluginCreator<GumOptions> = (options) => {
  const find = cssCalls(options)

  return {
    postcssPlugin: 'css-gum',
    OnceExit(root) {
      root.walkDecls((decl) => {
        const { raws } = decl
        const source = raws.value?.value === decl.value ? raws.value.raw : decl.value
        const value = replaceCalls(source, decl.prop, find)
        if (value !== source) {
          decl.value = value
        }
      })
    },
  }
}
cssGum.postcss = true

export default cssGum
export { cssGum as 'module.exports' }

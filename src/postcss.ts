import type { PluginCreator } from 'postcss'
import { cssCalls } from './css-calls'
import type { GumOptions } from './css-calls'
import { replaceCalls } from './replace-calls'
import { warnWrongSetting } from './wrong-settings'

const cssGum: PluginCreator<GumOptions> = (options) => {
  const find = cssCalls(options)

  return {
    postcssPlugin: 'css-gum',
    OnceExit(root) {
      root.walkDecls((decl) => {
        warnWrongSetting(decl.prop, decl.value)
        const value = replaceCalls(decl.value, find)
        if (value !== decl.value) {
          decl.value = value
        }
      })
    },
  }
}
cssGum.postcss = true

export default cssGum
export { cssGum as 'module.exports' }

import { expect, it } from 'vitest'
import { computedValue } from './computed-css'

it('does not glue the value of a variable to the unit after it, as a browser does not', () => {
  expect(() => computedValue('left', 'var(--a)px', { '--a': 5 })).toThrow('not computed')
})

it.each([
  'calc(var(--unset, 1px)+ 1px)',
  'calc(1px +var(--unset, 1px))',
  'calc(var(--unset,1px )+ 1px)',
  'calc(-var(--a) * 1px)',
  'calc(1var(--a) * 1px)',
  'calc(var(--a)var(--a) * 1px)',
  'calc(1var(--unset,)px)',
  'calc(1px var(--unset))',
  'calc(1px +(1px))',
  'calc(1px -min(1px, 2px))',
  'calc(100vw- 1px)',
  'calc(1px +100vw)',
])('does not compute %s, as a browser does not', (css) => {
  const viewport = { unit: 'vw', screen: 1000 }

  expect(() => computedValue('left', css, { '--a': 5 }, viewport)).toThrow('not computed')
})

it('does not need a variable that is only named in an unused fallback', () => {
  const css = 'calc(var(--a, var(--unset)) * 1px)'

  expect(computedValue('left', css, { '--a': 5 }).number).toBe(5)
})

it('gives the screen size to the asked viewport unit only', () => {
  const viewport = { unit: 'vw', screen: 1000 }

  expect(computedValue('left', '100vw', {}, viewport).number).toBe(1000)
  expect(computedValue('left', '100lvw', {}, viewport).number).not.toBe(1000)
})

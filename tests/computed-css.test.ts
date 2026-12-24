import { expect, it } from 'vitest'
import { computedValue } from './computed-css'

it('does not glue the value of a variable to the unit after it, as a browser does not', () => {
  expect(() => computedValue('left', 'var(--a)px', { '--a': 5 })).toThrow('not computed')
})

it('gives the screen size to the asked viewport unit only', () => {
  const viewport = { unit: 'vw', screen: 1000 }

  expect(computedValue('left', '100vw', {}, viewport).number).toBe(1000)
  expect(computedValue('left', '100lvw', {}, viewport).number).not.toBe(1000)
})

import { createRequire } from 'node:module'
import type * as cssGum from 'css-gum'
import { expect, expectTypeOf, it } from 'vitest'
import manifest from '../package.json'
import * as source from '../src/index'

const namesAndKinds = (value: object): object =>
  Object.fromEntries(
    Object.entries(value).map(([key, child]) => [
      key,
      typeof child === 'object' && child !== null ? namesAndKinds(child) : typeof child,
    ]),
  )

const entries = [{ specifier: 'css-gum', source }]

it('checks every public entry', () => {
  const checked = entries.map(({ specifier }) => specifier.replace(manifest.name, '.'))
  expect(new Set(Object.keys(manifest.exports))).toEqual(new Set([...checked, './package.json']))
})

it.each(entries)('$specifier require() loads what its source exports', ({ specifier, source }) => {
  const loaded = createRequire(import.meta.url)(specifier)
  expect(namesAndKinds(loaded)).toEqual(namesAndKinds(source))
})

it.each(entries)(
  '$specifier import() loads what its source exports',
  async ({ specifier, source }) => {
    expect(namesAndKinds(await import(specifier))).toEqual(namesAndKinds(source))
  },
)

it('declares the types of its sources', () => {
  expectTypeOf<typeof cssGum>().toExtend<typeof source>()
  expectTypeOf<typeof source>().toExtend<typeof cssGum>()
})

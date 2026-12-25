import { createRequire } from 'node:module'
import type * as cssGum from 'css-gum'
import type * as cssGumLightningcss from 'css-gum/lightningcss'
import type * as cssGumPostcss from 'css-gum/postcss'
import { expect, expectTypeOf, it } from 'vitest'
import manifest from '../../package.json'
import * as source from '../../src/index'
import * as lightningcssSource from '../../src/lightningcss'
import * as postcssSource from '../../src/postcss'

const namesAndKinds = (value: object): object =>
  Object.fromEntries(
    Object.entries(value).map(([key, child]) => [
      key,
      typeof child === 'object' && child !== null ? namesAndKinds(child) : typeof child,
    ]),
  )

const entries = [
  { specifier: 'css-gum', source, required: source },
  { specifier: 'css-gum/postcss', source: postcssSource, required: postcssSource.default },
  {
    specifier: 'css-gum/lightningcss',
    source: lightningcssSource,
    required: lightningcssSource.default,
  },
]

it('checks every public entry', () => {
  const checked = entries.map(({ specifier }) => specifier.replace(manifest.name, '.'))
  expect(new Set(Object.keys(manifest.exports))).toEqual(new Set([...checked, './package.json']))
})

it.each(entries)('$specifier require() loads what it should', ({ specifier, required }) => {
  const loaded = createRequire(import.meta.url)(specifier)
  expect(typeof loaded).toBe(typeof required)
  expect(namesAndKinds(loaded)).toEqual(namesAndKinds(required))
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
  expectTypeOf<typeof cssGumPostcss>().toExtend<typeof postcssSource>()
  expectTypeOf<typeof postcssSource>().toExtend<typeof cssGumPostcss>()
  expectTypeOf<typeof cssGumLightningcss>().toExtend<typeof lightningcssSource>()
  expectTypeOf<typeof lightningcssSource>().toExtend<typeof cssGumLightningcss>()
})

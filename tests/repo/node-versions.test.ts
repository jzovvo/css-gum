import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import pkg from '../../package.json'

describe('supported Node.js versions', () => {
  it('CI tests the oldest version that engines.node promises', () => {
    const workflow = readFileSync(
      new URL('../../.github/workflows/test.yml', import.meta.url),
      'utf8',
    )
    const matrix = /node-version: \[(.*)\]/.exec(workflow)?.[1] ?? ''
    const latestIfMajorOnly = (version: string) =>
      version.includes('.') ? version : `${version}.999`
    const [oldest] = (matrix.match(/[\d.]+/g) ?? []).sort((a, b) =>
      latestIfMajorOnly(a).localeCompare(latestIfMajorOnly(b), 'en', { numeric: true }),
    )

    expect(
      oldest,
      'The oldest node-version in .github/workflows/test.yml differs from engines.node in package.json',
    ).toBe(pkg.engines.node.replace('>=', ''))
  })
})

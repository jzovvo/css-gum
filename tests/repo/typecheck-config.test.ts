import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, it } from 'vitest'

it('type-checks any config file at the root, so options the tool does not know fail the check', () => {
  const root = mkdtempSync(join(tmpdir(), 'css-gum-'))

  try {
    copyFileSync(resolve('tsconfig.json'), join(root, 'tsconfig.json'))
    writeFileSync(join(root, 'new.config.ts'), '')

    const output = execFileSync(
      process.execPath,
      [resolve('node_modules/typescript/bin/tsc'), '--showConfig', '--project', root],
      { encoding: 'utf8' },
    )

    expect(JSON.parse(output).files).toContain('./new.config.ts')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

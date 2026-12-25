import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, it } from 'vitest'
import pkg from '../../package.json'

const typeChecked = (root: string, args: string[]) =>
  spawnSync(
    process.execPath,
    [resolve('node_modules/typescript/bin/tsc'), ...args, '--listFilesOnly'],
    { cwd: root, encoding: 'utf8' },
  )
    .stdout.split('\n')
    .filter((line) => line && !line.includes('node_modules'))
    .map((line) => line.replace(`${root}/`, ''))

it('type-checks any config file at the root, so options the tool does not know fail the check', () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'css-gum-')))

  try {
    copyFileSync(resolve('tsconfig.json'), join(root, 'tsconfig.json'))
    writeFileSync(join(root, 'new.config.ts'), '')

    expect(
      typeChecked(root, []),
      'tsconfig.json does not type-check the config files at the root',
    ).toContain('new.config.ts')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

it('type-checks the entries test in npm run build, as its type assertions do nothing when it runs', () => {
  const files = pkg.scripts.build
    .split('&&')
    .map((command) => command.trim().split(' '))
    .filter(([tool]) => tool === 'tsc')
    .flatMap(([, ...args]) => typeChecked(resolve(), args))

  expect(files, 'npm run build does not type-check tests/package/entries.e2e.ts').toContain(
    'tests/package/entries.e2e.ts',
  )
})

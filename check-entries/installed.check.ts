import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, it } from 'vitest'
import manifest from '../package.json'

const project = mkdtempSync(join(tmpdir(), 'css-gum-'))

const run = (command: string, args: string[], cwd?: string) =>
  execFileSync(command, args, { cwd, stdio: 'pipe' })

beforeAll(() => {
  // `prepare` would write to the git config of this repo, and `npm publish --dry-run`
  // would otherwise pass its dry run on to this pack and leave no tarball
  run('npm', ['pack', '--ignore-scripts', '--no-dry-run', `--pack-destination=${project}`])
  writeFileSync(join(project, 'package.json'), '{}')
  // Offline, so that nothing but the tarball can get into the project
  run(
    'npm',
    ['install', `./${manifest.name}-${manifest.version}.tgz`, '--offline', '--no-dry-run'],
    project,
  )
}, 60_000)

afterAll(() => rmSync(project, { recursive: true, force: true }))

const specifiers = Object.keys(manifest.exports)
  .filter((path) => path !== './package.json')
  .map((path) => manifest.name + path.slice(1))

describe.each(specifiers)('%s, installed without postcss and lightningcss', (specifier) => {
  it('loads with import()', () => {
    run(
      process.execPath,
      ['--input-type=module', '--eval', `await import('${specifier}')`],
      project,
    )
  })

  it('loads with require()', () => {
    run(process.execPath, ['--eval', `require('${specifier}')`], project)
  })
})

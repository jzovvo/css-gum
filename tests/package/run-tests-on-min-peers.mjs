import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))

const minimums = Object.entries(readJson('package.json').peerDependencies).map(([name, range]) => {
  const version = /^\^(\d+\.\d+\.\d+)$/.exec(range)?.[1]
  if (!version) {
    throw new Error(`Cannot tell the minimum of ${name} "${range}": write it as ^x.y.z`)
  }
  return { name, version }
})

const throwawayCopy = mkdtempSync(join(tmpdir(), 'css-gum-min-peers-'))
const inCopy = (command, args) =>
  execFileSync(command, args, { cwd: throwawayCopy, stdio: 'inherit' })

try {
  const notIgnoredByGit = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { encoding: 'utf8' },
  )
  for (const path of notIgnoredByGit.split('\0').filter((path) => existsSync(path))) {
    cpSync(path, join(throwawayCopy, path), { recursive: true })
  }
  inCopy('npm', [
    'install',
    '--no-save',
    ...minimums.map(({ name, version }) => `${name}@${version}`),
  ])
  for (const { name } of minimums) {
    const installed = readJson(join(throwawayCopy, 'node_modules', name, 'package.json')).version
    process.stdout.write(`Testing with ${name} ${installed}\n`)
  }
  inCopy('npm', ['run', 'test:run'])
} finally {
  rmSync(throwawayCopy, { recursive: true, force: true })
}

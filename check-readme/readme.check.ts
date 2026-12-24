import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { problemsIn } from './output'
import { projects } from './projects'
import { readmes, readReadme } from './readme'
import type { Readme } from './readme'

const temp = mkdtempSync(join(tmpdir(), 'css-gum-readme-'))

const run = (cwd: string, command: string, args: string[]) => {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1' },
  })
  if (result.status !== 0) {
    throw new Error(`${[command, ...args].join(' ')} failed\n${result.stdout}${result.stderr}`, {
      cause: result.error,
    })
  }
  return result.stdout
}

const write = (directory: string, files: Record<string, string>) => {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(directory, path)), { recursive: true })
    writeFileSync(join(directory, path), content)
  }
}

const stylesheetsIn = (directory: string) =>
  readdirSync(directory, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.css'))
    .map((path) => readFileSync(join(directory, path), 'utf8'))

const htmlThatJsxAndViteReject = '<!-- a comment -->\n<script type="module" src="x.js"></script>\n'

const withMoreHtml = (readme: Readme): Readme => ({
  ...readme,
  htmlExamples: () => readme.htmlExamples() + htmlThatJsxAndViteReject,
})

let tarball: string

beforeAll(() => {
  const packed = run(process.cwd(), 'npm', [
    'pack',
    '--ignore-scripts',
    '--json',
    `--pack-destination=${temp}`,
  ])
  tarball = join(temp, JSON.parse(packed)[0].filename)
})

afterAll(() => {
  rmSync(temp, { recursive: true, force: true })
})

describe.each(projects)('$name', ({ name, packages, build, output, setUp }) => {
  const directory = join(temp, name.replace(/\W+/g, '-'))

  beforeAll(() => {
    write(directory, { 'package.json': '{ "type": "module" }\n' })
    run(directory, 'npm', [
      'install',
      '--no-audit',
      '--no-fund',
      tarball,
      ...packages.map((dependency) => `${dependency}@latest`),
    ])
  })

  it.each(readmes)('works when set up as $file says', (readme) => {
    const { files, written } = setUp(withMoreHtml(readReadme(readme)))
    rmSync(join(directory, output), { recursive: true, force: true })
    write(directory, files)
    run(directory, join('node_modules/.bin', build[0]), build.slice(1))

    expect(problemsIn(stylesheetsIn(join(directory, output)), written)).toEqual([])
  })
})

import { execSync, spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = join(import.meta.dirname, '..')
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const { name, exports } = manifest
const sources = {
  '.': 'src/index.browser.ts',
  './node': 'src/index.node.ts',
}

function pathsOf(value, prefix = '') {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix + key
    if (typeof child === 'function') {
      return [`${path}: function`]
    }
    if (typeof child === 'object' && child !== null && !Array.isArray(child)) {
      return [`${path}: object`, ...pathsOf(child, `${path}.`)]
    }
    return [`${path}: value`]
  })
}

const typeHelpers = `
type Paths<T, P extends string = ''> = {
  [K in keyof T & string]-?: 0 extends 1 & T[K]
    ? \`\${P}\${K}: any\`
    : T[K] extends Function
      ? \`\${P}\${K}: function\`
      : T[K] extends readonly unknown[]
        ? \`\${P}\${K}: value\`
        : T[K] extends object
          ? \`\${P}\${K}: object\` | Paths<T[K], \`\${P}\${K}.\`>
          : \`\${P}\${K}: value\`
}[keyof T & string]
type None<Problem, Names> = [Names] extends [never] ? true : [Problem, Names]
`

function assertSame({ specifier, loader, paths }, against, moduleName, index) {
  const loaded = paths.map((path) => JSON.stringify(path)).join(' | ') || 'never'
  const expected = `Paths<typeof ${moduleName}>`
  const prefix = `${specifier} loaded by ${loader}`
  return `
export const missing${index}: None<'${prefix} lacks what ${against} has', Exclude<${expected}, ${loaded}>> = true
export const extra${index}: None<'${prefix} has what ${against} lacks', Exclude<${loaded}, ${expected}>> = true
`
}

function typeCheck(dir, config, files) {
  for (const [file, content] of Object.entries(files)) {
    writeFileSync(join(dir, file), content)
  }
  const project = join(dir, 'tsconfig.json')
  writeFileSync(project, JSON.stringify({ ...config, files: Object.keys(files) }))
  const tsc = join(root, 'node_modules/typescript/bin/tsc')
  const { status } = spawnSync(
    process.execPath,
    [tsc, '--project', project, '--noErrorTruncation', '--pretty', 'false'],
    { stdio: 'inherit' },
  )
  return status === 0
}

function installPublishedFiles(dir) {
  const stage = join(dir, 'stage')
  cpSync(join(root, 'dist'), join(stage, 'dist'), { recursive: true })
  writeFileSync(join(stage, 'package.json'), JSON.stringify({ ...manifest, scripts: {} }))
  const report = JSON.parse(execSync('npm pack --dry-run --json', { cwd: stage, encoding: 'utf8' }))
  const [{ files }] = Object.values(report)
  for (const { path } of files) {
    cpSync(join(stage, path), join(dir, 'node_modules', name, path))
  }
}

async function loadEntries(dir, fail) {
  const require = createRequire(join(dir, 'require.cjs'))
  writeFileSync(join(dir, 'import.mjs'), 'export default (specifier) => import(specifier)\n')
  const { default: importFromDir } = await import(pathToFileURL(join(dir, 'import.mjs')))
  const loaders = { 'require()': require, 'import()': importFromDir }

  const entries = Object.keys({ ...exports, ...sources }).filter((key) => key !== './package.json')
  const loaded = []
  for (const entry of entries) {
    const specifier = name + entry.slice(1)
    if (!sources[entry]) {
      fail(`${specifier} is in package.json exports but has no source in this script`)
      continue
    }
    for (const [loader, load] of Object.entries(loaders)) {
      try {
        const paths = pathsOf(await load(specifier))
        loaded.push({ specifier, loader, paths, source: join(root, sources[entry]) })
      } catch (error) {
        fail(`${specifier} cannot be loaded by ${loader}: ${error.message}`)
      }
    }
  }
  return loaded
}

function matchesSources(dir, loaded) {
  const code = loaded.map(
    (entry, index) =>
      `import * as source${index} from ${JSON.stringify(entry.source.replace(/\.ts$/, ''))}` +
      assertSame(entry, 'its source', `source${index}`, index),
  )
  const config = {
    extends: join(root, 'tsconfig.json'),
    compilerOptions: {
      noEmit: true,
      rootDir: '/',
      typeRoots: [join(root, 'node_modules/@types')],
    },
    include: [],
  }
  return typeCheck(dir, config, { 'source.ts': typeHelpers + code.join('') })
}

function matchesDeclarations(dir, loaded) {
  const fileFor = (loader, extension, importLine) => {
    const code = loaded
      .filter((entry) => entry.loader === loader)
      .map(
        (entry, index) =>
          importLine(`declared${index}`, entry.specifier) +
          assertSame(entry, 'its type declarations', `declared${index}`, index),
      )
    return { [`declared.${extension}`]: typeHelpers + code.join('') }
  }
  const config = {
    compilerOptions: {
      module: 'nodenext',
      strict: true,
      noEmit: true,
      lib: ['ESNext', 'DOM'],
      types: ['node'],
      typeRoots: [join(root, 'node_modules/@types')],
    },
  }
  return typeCheck(dir, config, {
    ...fileFor('import()', 'mts', (as, from) => `import * as ${as} from '${from}'`),
    ...fileFor('require()', 'cts', (as, from) => `import ${as} = require('${from}')`),
  })
}

const dir = mkdtempSync(join(tmpdir(), `${name}-entries-`))
try {
  let failed = false
  const fail = (message) => {
    console.error(`✘ ${message}`)
    failed = true
  }
  installPublishedFiles(dir)
  const loaded = await loadEntries(dir, fail)
  if (!matchesSources(dir, loaded)) {
    fail('type check of loaded exports against the sources failed, see errors above')
  }
  if (!matchesDeclarations(dir, loaded)) {
    fail('type check of loaded exports against the type declarations failed, see errors above')
  }
  if (failed) {
    process.exitCode = 1
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}

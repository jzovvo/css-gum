import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { expect, it } from 'vitest'

it('collects its own tests but not those of copies under .claude, even when it is such a copy', () => {
  const temp = realpathSync(mkdtempSync(join(tmpdir(), 'css-gum-')))
  const root = join(temp, '.claude/worktrees/own')
  for (const file of ['tests/own.test.ts', '.claude/worktrees/other/tests/other.test.ts']) {
    mkdirSync(dirname(join(root, file)), { recursive: true })
    writeFileSync(join(root, file), '')
  }

  try {
    const output = execFileSync(
      process.execPath,
      [
        resolve('node_modules/vitest/vitest.mjs'),
        'list',
        '--filesOnly',
        `--config=${resolve('vitest.config.ts')}`,
        `--root=${root}`,
      ],
      { encoding: 'utf8' },
    )

    expect(output.trim().split('\n')).toEqual(['tests/own.test.ts'])
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

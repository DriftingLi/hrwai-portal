// 跨平台运行 Astro 命令（fixture 模式）：例如 node scripts/astro-fixture.mjs build
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'

const require = createRequire(import.meta.url)
const pkgPath = require.resolve('astro/package.json')
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
const binEntry = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin?.astro
if (!binEntry) throw new Error('Unable to locate astro CLI entry')

const env = { ...process.env, PORTAL_SNAPSHOT_MODE: 'fixture' }
if (!env.PORTAL_SITE_URL) env.PORTAL_SITE_URL = 'https://www.hrwai.cn'
const args = process.argv.slice(2)
if (args.length === 0) args.push('build')

const result = spawnSync(process.execPath, [resolve(dirname(pkgPath), binEntry), ...args], {
  stdio: 'inherit',
  env,
  cwd: process.cwd()
})
if (result.error) throw result.error
process.exit(result.status ?? 1)

// 生成中文正文 MiSans 按需字体样式表（Regular/Demibold）：
// 从 misans 包复制对应 woff2 切片到 public/fonts/body/ 并合并 CSS；由 prebuild/predev 钩子生成，
// 不进入首屏阻塞样式表，由 src/site/body-fonts.ts 在 zh-CN 页面首屏后注入 /fonts/body/misans.css。
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = join(root, 'node_modules', 'misans', 'lib', 'Normal')
const outDir = join(root, 'public', 'fonts', 'body')
const files = ['MiSans-Regular.min.css', 'MiSans-Demibold.min.css']

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
let css = '/* 自动生成：scripts/gen-body-fonts.mjs —— 中文正文 MiSans Regular/Demibold（首屏后按需加载）。 */\n'
const copied = new Set()
for (const file of files) {
  const raw = readFileSync(join(srcDir, file), 'utf8')
  css += '/* ' + file + ' */\n' + raw.trim() + '\n'
  for (const match of raw.matchAll(/url\(['"]?([^'")]+\.woff2)['"]?\)/g)) {
    const asset = basename(match[1])
    if (!copied.has(asset)) {
      copyFileSync(join(srcDir, asset), join(outDir, asset))
      copied.add(asset)
    }
  }
}
writeFileSync(join(outDir, 'misans.css'), css)
console.log(`[body-fonts] ${copied.size} woff2 slices → public/fonts/body/misans.css`)

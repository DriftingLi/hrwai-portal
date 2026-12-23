import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = join(root, 'public')
const outputDir = join(publicDir, 'images/home')

// All variants are committed WebP files. Rerun this script only when the
// source art or recipe changes; pages never invoke it at request time.
const quality = 80
const recipes = [
  {
    source: 'images/about.webp',
    outputs: [
      { name: 'about', width: 480, height: 320 },
      { name: 'about', width: 800, height: 533 },
      { name: 'about', width: 960, height: 640 },
      { name: 'about', width: 1120, height: 746 },
      { name: 'about', width: 1440, height: 960 }
    ]
  },
  {
    source: 'images/hero-b-1672.webp',
    outputs: [
      { name: 'footer-bg', width: 720, height: 1162 },
      { name: 'footer-bg', width: 960, height: 1550 },
      { name: 'footer-bg', width: 1352, height: 2183 }
    ]
  },
  {
    source: 'images/hero-a-1280.webp',
    outputs: [
      { name: 'inquiry-bg', width: 600, height: 600 },
      { name: 'inquiry-bg', width: 960, height: 960 },
      { name: 'inquiry-bg', width: 1120, height: 1120 }
    ]
  }
]

await mkdir(outputDir, { recursive: true })
for (const recipe of recipes) {
  const input = join(publicDir, recipe.source)
  const { width: sourceWidth, height: sourceHeight } = await sharp(input).metadata()
  for (const { name, width, height } of recipe.outputs) {
    // Keep the rendered center-cover window, but encode it as a tall/square
    // image for narrow containers. This preserves the crop and avoids sending
    // a wide desktop photo whose visible middle is much smaller than the slot.
    const { data, info } = await sharp(input)
      .resize(width, height, { fit: 'cover', position: 'center', kernel: 'lanczos3' })
      .webp({ quality, effort: 6 })
      .toBuffer({ resolveWithObject: true })
    const output = `${name}-${width}.webp`
    await writeFile(join(outputDir, output), data)
    console.log(`${output} ${info.width}×${info.height} ${(info.size / 1024).toFixed(1)} KB (source ${sourceWidth}×${sourceHeight})`)
  }
}

/* Puts draft renders side by side for a quick look: node tools/render/sheet.mjs out.jpg width a.webp b.webp … */
import sharp from 'sharp'
const [out, width, ...files] = process.argv.slice(2), cols = Number(process.env.COLS ?? 2), w = Number(width)
const tiles = await Promise.all(files.map((f) => sharp(f).resize({ width: w }).toBuffer({ resolveWithObject: true })))
let y = 0
const layers = []
for (let i = 0; i < tiles.length; i += cols) {
  const row = tiles.slice(i, i + cols)
  row.forEach((t, n) => layers.push({ input: t.data, left: n * (w + 8), top: y }))
  y += Math.max(...row.map((t) => t.info.height)) + 8
}
await sharp({ create: { width: cols * (w + 8), height: y, channels: 3, background: '#888' } }).composite(layers).jpeg({ quality: 88 }).toFile(out)

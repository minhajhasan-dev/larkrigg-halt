import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three'
import { random } from './noise'
import { takeTurns } from './turns'

/*
 * Every texture is drawn here in code, in greys, and tinted by the colour of the part it covers.
 * One tile covers four metres.
 */
type Draw = (c: CanvasRenderingContext2D, size: number, r: () => number) => void

function tile(seed: number, size: number, draw: Draw): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d')!, size, random(seed))
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
const grey = (v: number, warm = 0) => `rgb(${v + warm},${v},${v - warm})`

/** Coursed rubble: rows of uneven blocks with recessed joints. */
const stone: Draw = (c, size, r) => {
  c.fillStyle = grey(138, 4)
  c.fillRect(0, 0, size, size)
  const rows = [0.09, 0.07, 0.11, 0.08, 0.1, 0.06, 0.09, 0.11, 0.08, 0.1, 0.11]
  let y = 0
  for (const share of rows) {
    const h = share * size
    const cuts = [0]
    while (cuts.at(-1)! < 1) cuts.push(Math.min(1, cuts.at(-1)! + 0.09 + r() * 0.15))
    if (cuts.at(-1)! - cuts.at(-2)! < 0.05) cuts.splice(-2, 1)
    for (let i = 1; i < cuts.length; i++) {
      const x = cuts[i - 1] * size, w = (cuts[i] - cuts[i - 1]) * size, tone = 188 + r() * 58
      c.fillStyle = grey(tone, r() * 12)
      c.beginPath()
      c.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, 4)
      c.fill()
      c.fillStyle = 'rgba(255,255,255,.14)'
      c.fillRect(x + 3, y + 2, w - 6, 2)
      c.fillStyle = 'rgba(0,0,0,.12)'
      c.fillRect(x + 3, y + h - 4, w - 6, 2)
    }
    y += h
  }
}
const slate: Draw = (c, size, r) => {
  c.fillStyle = grey(120)
  c.fillRect(0, 0, size, size)
  const rows = 14, across = 12, h = size / rows, w = size / across
  for (let row = 0; row < rows; row++)
    for (let i = -1; i < across; i++) {
      c.fillStyle = grey(196 + r() * 50, -r() * 5)
      const x = (i + (row % 2) / 2) * w
      // The last half slate wraps round to the other side, so the tile repeats cleanly.
      for (const shift of i < 0 ? [0, size] : [0]) c.fillRect(x + shift + 0.8, row * h + 1, w - 1.6, h - 2.4)
    }
}
const boards: Draw = (c, size, r) => {
  const n = 24, w = size / n
  for (let i = 0; i < n; i++) {
    c.fillStyle = grey(222 + r() * 30)
    c.fillRect(i * w, 0, w, size)
    c.fillStyle = 'rgba(0,0,0,.28)'
    c.fillRect(i * w, 0, 1.6, size)
  }
}
const slabs: Draw = (c, size, r) => {
  c.fillStyle = grey(150)
  c.fillRect(0, 0, size, size)
  const n = 4, h = size / n
  for (let row = 0; row < n; row++)
    for (let i = 0; i < n; i++) {
      c.fillStyle = grey(208 + r() * 38, r() * 6)
      const x = ((i + (row % 2) / 2) * h) % size
      for (const shift of x + h > size ? [0, -size] : [0]) c.fillRect(x + shift + 1, row * h + 1, h - 2, h - 2)
    }
}

/** A ragged cluster of leaves on a clear ground. */
const leaves: Draw = (c, size, r) => {
  for (let i = 0; i < 95; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * size * 0.4, w = size * (0.045 + r() * 0.045)
    c.fillStyle = grey(196 + r() * 59)
    c.beginPath()
    c.ellipse(size / 2 + Math.cos(a) * d, size / 2 + Math.sin(a) * d, w, w * 0.55, r() * 6.3, 0, 7)
    c.fill()
  }
}
const grass: Draw = (c, size, r) => {
  for (let i = 0; i < 46; i++) {
    const x = size * (0.08 + r() * 0.84), h = size * (0.35 + r() * 0.6), lean = (r() - 0.5) * size * 0.3, w = size * 0.016
    c.fillStyle = grey(190 + r() * 65)
    c.beginPath()
    c.moveTo(x - w, size)
    c.quadraticCurveTo(x, size - h * 0.6, x + lean, size - h)
    c.quadraticCurveTo(x + w * 1.4, size - h * 0.5, x + w, size)
    c.fill()
  }
}

/** Close-cropped hill grass: light and dark flecks. */
const turf: Draw = (c, size, r) => {
  c.fillStyle = grey(226)
  c.fillRect(0, 0, size, size)
  for (let i = 0; i < 5200; i++) {
    const x = r() * size, y = r() * size, h = 3 + r() * 7
    c.fillStyle = grey(168 + r() * 87)
    for (const dy of y + h > size ? [0, -size] : [0]) c.fillRect(x, y + dy, 1.6, h)
  }
}

export type Textures = Awaited<ReturnType<typeof makeTextures>>
export async function makeTextures(size = 512) {
  const next = async (...a: Parameters<typeof tile>) => { await takeTurns(); return tile(...a) }
  return {
    turf: await next(15, 256, turf), leaves: await next(11, 128, leaves), grass: await next(13, 256, grass),
    stone: await next(3, size, stone), slate: await next(5, size, slate), boards: await next(7, size, boards), slabs: await next(9, size, slabs),
  }
}

/** A soft round blob, for mist, smoke, clouds and lamp glow. */
export function softSpot() {
  return tile(1, 128, (c, size) => {
    const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    for (const [at, a] of [[0, 1], [0.25, 0.72], [0.5, 0.32], [0.75, 0.08], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`)
    c.fillStyle = g
    c.fillRect(0, 0, size, size)
  })
}

/** White lettering on an enamel sign. */
export function sign(text: string, ground: string, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = Math.round(1024 * height / width)
  const c = canvas.getContext('2d')!, h = canvas.height
  c.fillStyle = '#eef1ec'
  c.fillRect(0, 0, 1024, h)
  c.fillStyle = ground
  c.fillRect(12, 12, 1000, h - 24)
  c.fillStyle = '#f6f8f4'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  let px = h * 0.6
  do c.font = `700 ${px--}px "Cabin Variable", sans-serif`
  while (c.measureText(text).width > 900)
  c.fillText(text, 512, h * 0.53)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

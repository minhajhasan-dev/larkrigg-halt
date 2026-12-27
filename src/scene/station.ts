import { ExtrudeGeometry, Path, Shape } from 'three'
import type { Builder, Surface } from './builder'

/*
 * The station, in metres. The track runs along x at z = 4.6, the platform is in front of the building,
 * and the building faces the viewer. Left to right: signal box, stationmaster's house, booking office, carriage.
 */
export const livery = {
  moss: '#4a6450', deep: '#33493c', pale: '#e8ebe2', stone: '#c9bfa9', dressed: '#ddd3bd', slate: '#6c7884', plum: '#64384c', iron: '#2b3331', red: '#c8321f',
}
const { moss, deep, pale, stone, dressed, slate, plum, iron, red } = livery
export const PLATFORM = 0.95

type Glow = Extract<Surface, 'hall' | 'rooms'>
/** A sash window in a dressed stone surround, on a wall that faces the viewer. */
function sash(b: Builder, glow: Glow, x: number, y: number, z: number, w = 1.05, h = 1.75) {
  b.box('plain', dressed, [w + 0.5, 0.26, 0.2], x, y + h + 0.08, z)
  b.box('plain', dressed, [w + 0.5, 0.15, 0.3], x, y - 0.15, z)
  for (const side of [-1, 1]) b.box('plain', dressed, [0.17, h + 0.1, 0.14], x + side * (w / 2 + 0.12), y, z)
  b.box(glow, '#ffffff', [w, h, 0.05], x, y, z)
  for (const side of [-1, 1]) b.box(glow, '#8a6f62', [w * 0.2, h, 0.03], x + side * w * 0.38, y, z + 0.03)
  b.box(glow, '#8a6f62', [w, h * 0.1, 0.03], x, y + h * 0.9, z + 0.035)
  for (const side of [-1, 1]) b.box('plain', pale, [0.07, h, 0.09], x + side * (w / 2 - 0.03), y, z + 0.02)
  for (const at of [0, h / 2 - 0.03, h - 0.06]) b.box('plain', pale, [w, 0.07, 0.1], x, y + at, z + 0.02)
  b.box('plain', pale, [0.045, h, 0.08], x, y, z + 0.02)
}
function door(b: Builder, x: number, y: number, z: number, w = 1.15) {
  b.box('plain', dressed, [w + 0.5, 0.28, 0.2], x, y + 2.75, z)
  for (const side of [-1, 1]) b.box('plain', dressed, [0.2, 2.75, 0.16], x + side * (w / 2 + 0.14), y, z)
  b.box('boards', moss, [w, 2.1, 0.1], x, y, z)
  b.box('hall', '#ffffff', [w, 0.55, 0.06], x, y + 2.17, z)
  b.box('plain', pale, [w, 0.08, 0.12], x, y + 2.1, z)
  b.ball('#d9b45b', 0.05, x + w / 2 - 0.16, y + 1.05, z + 0.08)
}
/** Decorated boards along a gable, with a finial at the point. */
function bargeboards(b: Builder, x: number, y: number, z: number, half: number, rise: number) {
  const angle = Math.atan2(rise, half), length = Math.hypot(half, rise) + 0.5
  for (const side of [-1, 1]) {
    b.box('plain', pale, [length, 0.24, 0.09], x + side * (half / 2 + 0.12), y + rise / 2 - 0.22, z, [0, 0, -side * angle])
    for (let i = 1; i < 6; i++) {
      const t = i / 6
      b.ball(pale, 0.11, x + side * half * (1 - t) * 1.04, y + rise * t - 0.22, z)
    }
  }
  b.post(pale, 0.05, 1.1, x, y + rise - 0.1, z, 0.03)
  b.ball(pale, 0.1, x, y + rise + 1, z)
}
function chimney(b: Builder, x: number, y: number, z: number, h: number, pots = 2) {
  b.box('stone', stone, [0.62 + pots * 0.38, h, 0.8], x, y, z)
  b.box('plain', dressed, [0.84 + pots * 0.38, 0.18, 1], x, y + h, z)
  for (let i = 0; i < pots; i++) b.post('#b06b4a', 0.17, 0.62, x + (i - (pots - 1) / 2) * 0.46, y + h + 0.18, z, 0.13)
}
export const chimneyTop: [number, number, number] = [-5.4, 10.95, -4.2]

function building(b: Builder) {
  const y = PLATFORM
  // The stationmaster's house: two storeys, with a cross gable facing the platform.
  b.box('stone', stone, [8.4, 7.1, 6.4], -3.4, y - 1.4, -4.2)
  b.box('plain', dressed, [8.6, 0.35, 6.6], -3.4, y, -4.2)
  b.box('plain', dressed, [8.55, 0.16, 6.55], -3.4, y + 2.95, -4.2)
  b.roof('slate', slate, 8.4, 6.4, 2.9, -3.4, y + 5.7, -4.2)
  for (const x of [-7.6, 0.8]) b.slab('stone', stone, [[-3.2, 0], [3.2, 0], [0, 2.9]], 0.4, x, y + 5.7, -4.2, [0, Math.PI / 2, 0])
  b.box('stone', stone, [3.7, 7.1, 1.4], -5, y - 1.4, -0.9)
  b.slab('stone', stone, [[-1.85, 0], [1.85, 0], [0, 2.5]], 0.4, -5, y + 5.7, -0.4)
  for (const side of [-1, 1]) { // the cross gable's own roof
    const angle = Math.atan2(2.5, 1.85), length = 2.2 / Math.cos(angle)
    b.box('slate', slate, [length, 0.16, 4.3], -5 + side * 1.1, y + 6.72 - 0.08 + 0.1, -1.85, [0, 0, -side * angle])
  }
  bargeboards(b, -5, y + 5.78, 0.36, 2.1, 2.72)
  sash(b, 'rooms', -5, y + 3.45, -0.18, 1.5, 1.8)
  sash(b, 'hall', -5, y + 0.85, -0.18, 1.5, 1.8)
  sash(b, 'rooms', -1.1, y + 3.45, -0.98)
  door(b, -1.9, y, -0.98)
  sash(b, 'hall', -0.1, y + 0.85, -0.98)
  b.add('plain', pale, circle(0.42), -5, y + 6.65, -0.17)
  b.add('rooms', '#ffffff', circle(0.32), -5, y + 6.65, -0.13)
  chimney(b, -5.4, y + 7.3, -4.2, 1.95)
  chimney(b, 0.1, y + 7.3, -4.2, 1.95)

  // The booking office: one long storey behind the canopy.
  b.box('stone', stone, [11.4, 4.8, 5.4], 6.5, y - 1.4, -3.9)
  b.box('plain', dressed, [11.5, 0.35, 5.6], 6.5, y, -3.9)
  b.roof('slate', slate, 11.4, 5.4, 2.3, 6.5, y + 3.4, -3.9)
  b.slab('stone', stone, [[-2.7, 0], [2.7, 0], [0, 2.3]], 0.4, 12, y + 3.4, -3.9, [0, Math.PI / 2, 0])
  chimney(b, 9.4, y + 4.6, -3.9, 1.7, 3)
  for (const x of [2.3, 7.4, 11]) sash(b, 'hall', x, y + 0.8, -1.18, 1.25, 1.75)
  for (const x of [4.6, 9.2]) door(b, x, y, -1.18, 1.3)
}
const circle = (r: number) => {
  const p = new Path().absarc(0, 0, r, 0, Math.PI * 2, false).getPoints(24)
  return disc(p.map((v) => [v.x, v.y]))
}

function canopy(b: Builder) {
  const y = PLATFORM + 3.25, x0 = 0.9, x1 = 13.1, mid = (x0 + x1) / 2, w = x1 - x0
  b.box('slate', '#8d989f', [w, 0.1, 3.4], mid, y + 0.18, 0.4, [0.09, 0, 0])
  b.box('plain', moss, [w, 0.2, 0.14], mid, y - 0.02, 2.05)
  for (const x of [x0 + 0.05, x1 - 0.05]) b.box('plain', moss, [0.12, 0.2, 3.2], x, y + 0.1, 0.45, [0.09, 0, 0])
  // The valance: pointed boards in alternate colours.
  const n = 61, step = w / n
  for (let i = 0; i < n; i++)
    b.slab('plain', i % 2 ? moss : pale, [[-step / 2, 0], [step / 2, 0], [step / 2, -0.34], [0, -0.5], [-step / 2, -0.34]], 0.05, x0 + step * (i + 0.5), y, 2.08)
  for (const x of [2.1, 5.4, 8.7, 12]) {
    b.post(moss, 0.075, 3.2, x, PLATFORM, 1.75)
    b.post(deep, 0.16, 0.5, x, PLATFORM, 1.75, 0.12)
    b.post(pale, 0.11, 0.1, x, PLATFORM + 2.35, 1.75)
    for (const side of [-1, 1]) for (let k = 0; k < 5; k++) { // curved iron brackets
      const t0 = (k / 5) * Math.PI / 2, t1 = ((k + 1) / 5) * Math.PI / 2
      const p = [Math.sin(t0) * 0.75, -Math.cos(t0) * 0.75], q = [Math.sin(t1) * 0.75, -Math.cos(t1) * 0.75]
      b.box('plain', moss, [Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.02, 0.06, 0.06], x + side * (p[0] + q[0]) / 2, y + (p[1] + q[1]) / 2 - 0.03, 1.75, [0, 0, side * Math.atan2(q[1] - p[1], q[0] - p[0])])
    }
  }
}

function platform(b: Builder) {
  b.box('stone', '#a89f8c', [47, PLATFORM - 0.1, 5.4], 9.5, 0, 0.55)
  b.box('slabs', '#cfc8b8', [47, 0.1, 5.2], 9.5, PLATFORM - 0.1, 0.45)
  b.box('plain', '#ece9dd', [47, 0.11, 0.34], 9.5, PLATFORM - 0.1, 3.08)
  b.slab('stone', '#a89f8c', [[0, 0], [5.5, 0], [0, PLATFORM]], 5.4, 33, 0, 0.55)
  b.slab('stone', '#a89f8c', [[0, 0], [-5.5, 0], [0, PLATFORM]], 5.4, -14, 0, 0.55)
}

function track(b: Builder) {
  b.box('plain', '#9a9384', [70, 0.12, 3.6], 4, -0.02, 4.75)
  for (let x = -30; x < 39; x += 0.8) b.box('plain', '#6a5848', [0.26, 0.13, 2.5], x, 0.07, 4.75)
  for (const z of [4.03, 5.47]) b.box('plain', '#8a6f5c', [70, 0.16, 0.08], 4, 0.2, z)
}

export function lamp(b: Builder, x: number, y: number, z: number, h = 3.1) {
  b.post(deep, 0.15, 0.45, x, y, z, 0.1)
  b.post(moss, 0.05, h, x, y, z, 0.04)
  b.box('plain', moss, [0.6, 0.04, 0.04], x, y + h - 0.35, z)
  b.post('#ffffff', 0.13, 0.42, x, y + h, z, 0.21, 6, 'lamps')
  b.cone(deep, 0.29, 0.24, x, y + h + 0.42, z, 6)
  b.ball(deep, 0.05, x, y + h + 0.7, z)
}
export const lampSpots: [number, number, number][] = [[-7.9, 4.3, 1.9], [-3.4, 4.3, 1.9], [15.6, 4.3, 1.9], [24, 4.3, 1.9]]

function bench(b: Builder, x: number, z: number) {
  const y = PLATFORM
  for (const s of [-0.8, 0.8]) { b.box('plain', deep, [0.08, 0.45, 0.5], x + s, y, z); b.box('plain', deep, [0.08, 0.6, 0.07], x + s, y + 0.42, z - 0.24) }
  for (let i = 0; i < 3; i++) b.box('plain', '#a9794e', [2, 0.05, 0.13], x, y + 0.45, z - 0.14 + i * 0.16)
  for (let i = 0; i < 3; i++) b.box('plain', '#a9794e', [2, 0.12, 0.05], x, y + 0.6 + i * 0.16, z - 0.27)
}
/** A breakfast table with a cloth, cups and two chairs. */
function table(b: Builder, x: number, z: number, turn: number) {
  b.at(x, PLATFORM, z, turn, () => {
    b.post(deep, 0.26, 0.05, 0, 0, 0); b.post(deep, 0.04, 0.72, 0, 0, 0)
    b.post('#f3f1ea', 0.5, 0.05, 0, 0.72, 0, 0.5, 20); b.post('#f3f1ea', 0.54, 0.2, 0, 0.55, 0, 0.5, 20)
    for (const s of [-1, 1]) {
      b.post('#ffffff', 0.12, 0.02, s * 0.27, 0.77, 0.05, 0.13, 14)
      b.ball('#c98a45', 0.07, s * 0.27, 0.81, 0.05, 'plain', 0.6)
      b.post(moss, 0.04, 0.08, s * 0.2, 0.77, -0.2, 0.05, 10)
      for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) b.post(moss, 0.02, 0.45, s * 0.82 + dx, 0, dz, 0.02, 6)
      b.box('plain', moss, [0.42, 0.05, 0.42], s * 0.82, 0.45, 0)
      b.box('plain', moss, [0.04, 0.3, 0.4], s * 1.02, 0.68, 0)
      for (const dz of [-0.17, 0.17]) b.post(moss, 0.02, 0.5, s * 1.02, 0.45, dz, 0.02, 6)
    }
    b.post(pale, 0.07, 0.17, 0, 0.77, -0.04, 0.05, 12)
    b.post('#e8b84a', 0.035, 0.13, 0.05, 0.77, 0.18, 0.035, 10)
  })
}
function tub(b: Builder, x: number, z: number, flower: string) {
  const y = PLATFORM
  b.post('#7a5a3e', 0.34, 0.48, x, y, z, 0.42, 12)
  b.ball('#4f7044', 0.44, x, y + 0.58, z, 'plain', 0.7)
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, r = 0.12 + (i % 4) * 0.09
    b.ball(flower, 0.075, x + Math.cos(a) * r, y + 0.86 - r * r * 1.1, z + Math.sin(a) * r)
  }
}
function luggage(b: Builder, x: number, z: number) {
  const y = PLATFORM
  b.box('plain', '#7b4a2f', [0.95, 0.42, 0.55], x, y + 0.24, z); b.box('plain', plum, [0.75, 0.3, 0.48], x - 0.05, y + 0.66, z)
  b.box('plain', '#b98a55', [0.5, 0.22, 0.36], x + 0.04, y + 0.96, z)
  b.box('plain', '#8a6a48', [1.5, 0.07, 0.75], x, y + 0.17, z)
  for (const s of [-0.5, 0.5]) for (const t of [-0.34, 0.34]) b.add('plain', iron, disc(ring(0.14)), x + s, y + 0.14, z + t)
}
const ring = (r: number): [number, number][] => Array.from({ length: 14 }, (_, i) => [Math.cos(i / 7 * Math.PI) * r, Math.sin(i / 7 * Math.PI) * r])

function signalBox(b: Builder) {
  b.at(-22, 0, 0.3, 0, () => {
    b.box('stone', stone, [5, 2.7, 3.6], 0, 0, 0)
    b.box('plain', dressed, [5.15, 0.16, 3.75], 0, 2.7, 0)
    for (const x of [-1.3, 1.3]) sash(b, 'rooms', x, 0.9, 1.8, 0.8, 1.05)
    b.box('boards', moss, [5, 0.95, 3.6], 0, 2.86, 0)
    b.box('rooms', '#ffffff', [4.86, 1.35, 3.46], 0, 3.81, 0)
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) b.box('plain', pale, [i % 4 ? 0.05 : 0.13, 1.35, 0.08], -2.44 + i * 0.61, 3.81, s * 1.76)
    for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) b.box('plain', pale, [0.08, 1.35, i % 6 ? 0.05 : 0.13], s * 2.46, 3.81, -1.74 + i * 0.58)
    for (const h of [3.78, 4.45, 5.1]) { for (const s of [-1, 1]) b.box('plain', pale, [5, 0.07, 0.1], 0, h, s * 1.76); for (const s of [-1, 1]) b.box('plain', pale, [0.1, 0.07, 3.6], s * 2.46, h, 0) }
    b.box('boards', moss, [5.04, 0.3, 3.64], 0, 5.16, 0)
    b.roof('slate', slate, 5, 3.6, 1.5, 0, 5.44, 0, 0.5)
    for (const x of [-2.5, 2.5]) b.slab('boards', moss, [[-1.8, 0], [1.8, 0], [0, 1.5]], 0.1, x, 5.44, 0, [0, Math.PI / 2, 0])
    chimney(b, 1.3, 6, -0.9, 1.5, 1)
    // Stairs up the side.
    for (let i = 0; i < 10; i++) b.box('plain', '#8a7356', [0.3, 0.06, 1], 5.55 - i * 0.3, 0.27 * (i + 1), 0.9)
    for (const z of [0.4, 1.4]) {
      b.box('plain', pale, [4.2, 0.07, 0.07], 4.12, 2.55, z, [0, 0, -0.735])
      for (const i of [0, 3, 6, 9]) b.box('plain', pale, [0.07, 1.05, 0.07], 5.55 - i * 0.3, 0.27 * (i + 1), z)
    }
  })
}

function carriage(b: Builder) {
  // An old saloon on the last piece of track, now a bedroom. Bigger than life by a little, so it reads.
  b.at(24.5, 0.28, 4.75, 0, () => {
    const L = 14.5
    b.box('plain', iron, [L - 0.4, 0.22, 2.2], 0, 0.75, 0)
    for (const x of [-4.9, 4.9]) {
      b.box('plain', iron, [2.9, 0.32, 1.9], x, 0.42, 0)
      for (const dx of [-0.95, 0.95]) for (const z of [-0.78, 0.78]) b.add('plain', '#4a4f4c', wheel(0.45), x + dx, 0.45, z)
    }
    b.box('plain', plum, [L, 1.15, 2.75], 0, 0.95, 0)
    b.box('rooms', '#ffffff', [L - 0.1, 0.85, 2.68], 0, 2.1, 0)
    b.box('plain', '#ece3cd', [L, 0.32, 2.75], 0, 2.93, 0)
    for (let i = 0; i <= 10; i++) for (const s of [-1, 1]) b.box('plain', '#ece3cd', [i % 5 ? 0.24 : 0.42, 0.85, 0.05], -L / 2 + 0.15 + i * (L - 0.3) / 10, 2.1, s * 1.35)
    for (const s of [-1, 1]) { b.box('plain', '#ece3cd', [0.04, 0.85, 2.75], s * L / 2, 2.1, 0); for (const y of [2.06, 1.02]) b.box('plain', '#d9b45b', [L, 0.05, 0.03], 0, y, s * 1.385) }
    // A roof with a raised lantern along the middle.
    const arc = (w: number, h: number): [number, number][] => Array.from({ length: 13 }, (_, i) => { const t = Math.PI * i / 12; return [Math.cos(t) * w, Math.sin(t) * h] })
    b.slab('plain', '#9aa3a5', arc(1.48, 0.42), L + 0.3, 0, 3.25, 0, [0, Math.PI / 2, 0])
    b.box('plain', plum, [L - 2, 0.3, 1.15], 0, 3.55, 0)
    b.slab('plain', '#8b9597', arc(0.68, 0.17), L - 1.7, 0, 3.85, 0, [0, Math.PI / 2, 0])
    for (const x of [-7.4, 7.4]) for (const z of [-0.8, 0.8]) b.bar(iron, 0.17, 0.35, x, 0.95, z)
    for (const x of [-6.4, 6.4]) { b.box('plain', '#4a2035', [0.78, 1.9, 0.05], x, 1, 1.38); b.box('rooms', '#ffffff', [0.5, 0.7, 0.05], x, 2.05, 1.4); b.ball('#d9b45b', 0.05, x + 0.28, 1.9, 1.43) }
  })
  for (let i = 0; i < 3; i++) b.box('plain', '#8a7356', [1.4, 0.09, 0.3], 18.1, PLATFORM + i * 0.09, 3.02 + i * 0.03)
}
function wheel(r: number) { return disc(ring(r), 0.12) }

function furniture(b: Builder) {
  const y = PLATFORM
  for (const [x, , z] of lampSpots) lamp(b, x, y, z)
  table(b, 3.7, 0.75, 0.15); table(b, 7, 0.55, -0.1); table(b, 10.4, 0.8, 0.2)
  bench(b, -8.9, -0.6); bench(b, 14.6, -0.6)
  tub(b, 1.1, -0.55, '#d8573f'); tub(b, -3.2, -0.45, '#f0d9e3'); tub(b, 13.4, 0.9, '#e7b23f'); tub(b, -6.9, 0.2, '#a94f7a')
  luggage(b, 16.9, 0.1)
  // Fence behind the platform.
  for (let x = -13.6; x < 32.5; x += 0.42) if (x < -8 || x > 12.6) b.slab('plain', pale, [[-0.06, 0], [0.06, 0], [0.06, 1], [0, 1.12], [-0.06, 1]], 0.04, x, y, -1.7)
  for (const h of [0.28, 0.78]) { b.box('plain', pale, [5.8, 0.08, 0.05], -10.8, y + h, -1.74); b.box('plain', pale, [20, 0.08, 0.05], 22.6, y + h, -1.74) }
  // Posts for the station sign, and the signal.
  for (const x of [-12.9, -8.7]) { b.post(moss, 0.08, 3.05, x, y, 0.6); b.ball(moss, 0.14, x, y + 3.1, 0.6) }
  b.box('plain', pale, [4.4, 1.1, 0.1], -10.8, y + 1.72, 0.6)
  b.post(pale, 0.13, 8.2, -16.4, 0, 6.9, 0.09); b.cone(iron, 0.16, 0.5, -16.4, 8.2, 6.9)
  b.box('plain', red, [1.7, 0.32, 0.06], -17.3, 7.2, 7, [0, 0, -0.5]); b.box('plain', '#ffffff', [0.18, 0.33, 0.07], -17.72, 7.43, 7, [0, 0, -0.5])
  b.box('plain', iron, [0.4, 0.4, 0.3], -16.4, 6.6, 6.98)
}

export function buildStation(b: Builder) {
  platform(b); track(b); building(b); canopy(b); signalBox(b); carriage(b); furniture(b)
}

function disc(points: [number, number][], depth = 0.05) {
  const s = new Shape()
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: false })
  g.translate(0, 0, -depth / 2)
  return g
}

import { Color } from 'three'
import { clamp, mix, smooth } from './noise'

/*
 * One day in late September. The camera looks north, so the sun rises on the right,
 * crosses behind the viewer and sets on the left.
 */
export type Stop = {
  /** Where the camera stands and what it looks at, in metres. `span` is the width that has to fit in the picture. */
  from: [number, number, number]; to: [number, number, number]; span: number
}
const hours = [
  { // 06:40, first light
    top: '#8fa9b8', mid: '#c3d1d3', low: '#f1dfca', sun: '#ffd2a3', power: 2.1, east: 58, height: 9, above: '#d3dde2', below: '#7c836c', fill: 1.75,
    near: 28, far: 235, mist: 1, windows: 0.8, lamps: 0.55, stars: 0, smoke: 0.35, cloud: '#fff1e2', clouds: 0.55, glow: 0.8,
  },
  { // 08:30, breakfast
    top: '#6fa1c0', mid: '#b4d0da', low: '#eef0e4', sun: '#ffe7c2', power: 3.3, east: 48, height: 25, above: '#dbe8ee', below: '#8b8f6e', fill: 1.7,
    near: 60, far: 330, mist: 0.22, windows: 0.16, lamps: 0, stars: 0, smoke: 0.5, cloud: '#ffffff', clouds: 0.7, glow: 0.5,
  },
  { // 14:00, out walking
    top: '#4a89b8', mid: '#93bfd6', low: '#dce8e4', sun: '#fff3da', power: 3.7, east: -28, height: 40, above: '#d5e6f0', below: '#8f9468', fill: 1.6,
    near: 90, far: 420, mist: 0, windows: 0, lamps: 0, stars: 0, smoke: 0, cloud: '#ffffff', clouds: 0.9, glow: 0.3,
  },
  { // 18:30, the fire is lit
    top: '#4a4470', mid: '#a96f8c', low: '#f7bb86', sun: '#ffa263', power: 2.7, east: -66, height: 9, above: '#b9a6c4', below: '#6a5f58', fill: 1.4,
    near: 45, far: 300, mist: 0.12, windows: 1, lamps: 1, stars: 0.06, smoke: 1, cloud: '#f7a98a', clouds: 0.85, glow: 1,
  },
  { // 22:00, stars
    top: '#0b1430', mid: '#182747', low: '#33466a', sun: '#a9c2f0', power: 0.85, east: 36, height: 38, above: '#5d74a4', below: '#232a3c', fill: 0.75,
    near: 45, far: 300, mist: 0.16, windows: 1.15, lamps: 1.2, stars: 1, smoke: 0.7, cloud: '#33466a', clouds: 0.35, glow: 0.12,
  },
] as const
type Hour = (typeof hours)[number]
type Words = { [K in keyof Hour]: Hour[K] extends string ? K : never }[keyof Hour]
export type Light = { [K in keyof Hour]: K extends Words ? Color : number }

export const stops: Stop[] = [
  { from: [-15, 4.6, 40], to: [4, 5.2, -1], span: 42 },
  { from: [17.5, 3.5, 11.5], to: [6, 2.5, -0.6], span: 13 },
  { from: [6, 13, 33], to: [-30, 4.6, -16], span: 56 },
  { from: [14.5, 3, 15], to: [-1.5, 4.4, -2], span: 19 },
  { from: [-27, 3.4, 31], to: [6, 8.2, -3], span: 50 },
]

const a = new Color(), b = new Color()
/** The light part-way between two hours. `at` runs from 0 (first) to 4 (last). */
export function lightAt(at: number, into?: Light): Light {
  const i = Math.min(hours.length - 2, Math.floor(clamp(at, 0, hours.length - 1))), t = smooth(0, 1, at - i)
  const out = (into ?? {}) as Record<string, Color | number>
  for (const key of Object.keys(hours[0]) as (keyof Hour)[]) {
    const from = hours[i][key], to = hours[i + 1][key]
    if (typeof from === 'number') out[key] = mix(from, to as number, t)
    else ((out[key] ??= new Color()) as Color).copy(a.set(from)).lerp(b.set(to as string), t)
  }
  return out as Light
}
export function stopAt(at: number): Stop {
  const i = Math.min(stops.length - 2, Math.floor(clamp(at, 0, stops.length - 1))), t = smooth(0.08, 0.92, at - i)
  const [p, q] = [stops[i], stops[i + 1]]
  const blend = (k: 'from' | 'to') => p[k].map((v, n) => mix(v, q[k][n], t)) as [number, number, number]
  return { from: blend('from'), to: blend('to'), span: mix(p.span, q.span, t) }
}

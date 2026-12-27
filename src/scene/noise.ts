/** Repeatable randomness, so the station looks the same on every visit and in every rendered still. */
export function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** 0 at `from`, 1 at `to`, smooth in between. Works in either direction. */
export const smooth = (from: number, to: number, v: number) => {
  const t = clamp((v - from) / (to - from))
  return t * t * (3 - 2 * t)
}

const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}
function value(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y)
  const u = smooth(0, 1, x - xi), v = smooth(0, 1, y - yi)
  return mix(mix(hash(xi, yi), hash(xi + 1, yi), u), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v)
}
/** Layered noise from 0 to 1. */
export function noise(x: number, y: number, layers = 4) {
  let sum = 0, size = 0.5, total = 0
  for (let i = 0; i < layers; i++) {
    sum += value(x, y) * size
    total += size
    x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; size *= 0.5
  }
  return sum / total
}

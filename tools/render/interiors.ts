import {
  CylinderGeometry, DoubleSide, Group, Mesh, MeshLambertMaterial, Path, PerspectiveCamera, PlaneGeometry, PointLight, SphereGeometry, SpotLight,
  Vector3, type WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Builder } from '../../src/scene/builder'
import { noise, random } from '../../src/scene/noise'
import type { makeWorld } from '../../src/scene/world'

/*
 * The four bedrooms. Each is built where it really is in the station, with the station itself hidden,
 * so the valley outside the windows is the same one as on the home page.
 * These are only used to make still pictures and are never sent to visitors.
 */
type World = Awaited<ReturnType<typeof makeWorld>>
type V3 = [number, number, number]
const C = { moss: '#4a6450', pale: '#eeeee4', oak: '#a67c52', dark: '#5b4332', plum: '#6d3b52', linen: '#f4f1e8', rust: '#b8654a', mustard: '#cf9f45', iron: '#2c3130', brass: '#d0a552', mist: '#b9c7c6' }

const soft = (b: Builder, colour: string, [w, h, d]: V3, x: number, y: number, z: number, r = 0.06, turn?: V3) =>
  b.add('plain', colour, new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2) * 0.98), x, y + h / 2, z, turn)
/** Bedding: a rounded block with gentle creases. */
function cloth(b: Builder, colour: string, [w, h, d]: V3, x: number, y: number, z: number, rough = 0.03, r = 0.09, turn?: V3) {
  const g = new RoundedBoxGeometry(w, h, d, 14, Math.min(r, h / 2) * 0.98), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), pz = p.getZ(i), n = noise(px * 2.6 + x * 9, pz * 2.6 + z * 7, 3) - 0.5
    p.setY(i, p.getY(i) + (p.getY(i) > 0 ? n * rough * 2 : 0))
    p.setX(i, px + n * rough * 0.5)
  }
  g.computeVertexNormals()
  b.add('plain', colour, g, x, y + h / 2, z, turn)
}
function bed(b: Builder, x: number, z: number, turn: number, w: number, { head = C.oak, blanket = C.moss, stripe = C.mustard } = {}) {
  b.at(x, 0, z, turn, () => { // the head is at -z
    soft(b, head, [w + 0.16, 1.15, 0.08], 0, 0, -1.04, 0.04)
    soft(b, head, [w + 0.24, 0.07, 0.13], 0, 1.13, -1.04, 0.03)
    soft(b, head, [w + 0.1, 0.3, 2.1], 0, 0.12, 0, 0.04)
    cloth(b, '#fbfaf5', [w, 0.24, 2.02], 0, 0.4, 0.01, 0.005)
    cloth(b, C.linen, [w + 0.14, 0.2, 1.62], 0, 0.55, 0.26, 0.03)
    cloth(b, '#fdfcf8', [w + 0.12, 0.1, 0.36], 0, 0.71, -0.42, 0.02, 0.05)
    cloth(b, blanket, [w + 0.19, 0.17, 0.78], 0, 0.61, 0.7, 0.03)
    for (const dz of [0.42, 0.98]) cloth(b, stripe, [w + 0.2, 0.172, 0.05], 0, 0.613, dz, 0.03, 0.02)
    const n = w > 1.3 ? [-w / 4, w / 4] : [0]
    for (const px of n) {
      cloth(b, '#fdfcf8', [Math.min(0.74, w * 0.8), 0.19, 0.48], px, 0.66, -0.74, 0.03, 0.12, [0.32, 0, 0])
      cloth(b, '#f7f3ea', [Math.min(0.66, w * 0.75), 0.17, 0.42], px, 0.76, -0.62, 0.03, 0.12, [0.62, 0, 0])
    }
    cloth(b, stripe, [0.46, 0.16, 0.34], 0, 0.8, -0.45, 0.02, 0.09, [0.78, 0, 0])
  })
}
function sideTable(b: Builder, x: number, z: number, lit: V3[], h = 0.55) {
  b.post(C.oak, 0.24, 0.04, x, h, z, 0.24, 24); b.post(C.dark, 0.035, h, x, 0, z, 0.03, 10); b.post(C.dark, 0.17, 0.03, x, 0, z, 0.15, 20)
  b.post(C.brass, 0.075, 0.03, x, h + 0.04, z, 0.06, 18); b.post(C.brass, 0.014, 0.26, x, h + 0.05, z, 0.014, 8)
  b.add('lamps', '#fff0cf', new CylinderGeometry(0.1, 0.17, 0.2, 24, 1, true), x, h + 0.36, z)
  soft(b, C.plum, [0.17, 0.035, 0.12], x + 0.12, h + 0.04, z + 0.12, 0.01, [0, 0.4, 0])
  lit.push([x, h + 0.4, z])
}
function armchair(b: Builder, x: number, z: number, turn: number, colour: string) {
  b.at(x, 0, z, turn, () => {
    for (const [dx, dz] of [[-0.3, -0.28], [0.3, -0.28], [-0.3, 0.3], [0.3, 0.3]]) b.post(C.dark, 0.022, 0.18, dx, 0, dz, 0.03, 8)
    soft(b, colour, [0.78, 0.2, 0.74], 0, 0.16, 0, 0.07); cloth(b, colour, [0.56, 0.17, 0.62], 0, 0.33, 0.06, 0.01)
    soft(b, colour, [0.72, 0.72, 0.2], 0, 0.3, -0.32, 0.09, [-0.16, 0, 0])
    for (const s of [-1, 1]) soft(b, colour, [0.15, 0.42, 0.72], s * 0.36, 0.2, 0.01, 0.07)
    cloth(b, C.linen, [0.38, 0.32, 0.13], 0.05, 0.5, -0.13, 0.01, 0.06, [-0.3, 0, 0.12])
  })
}
function rug(b: Builder, x: number, z: number, w: number, d: number, colours: string[], turn = 0) {
  b.at(x, 0, z, turn, () => {
    soft(b, colours[0], [w, 0.022, d], 0, 0, 0, 0.01)
    for (let i = 1; i < 8; i++) b.box('plain', colours[1 + (i % (colours.length - 1))], [w - 0.02, 0.026, d * (i % 2 ? 0.05 : 0.025)], 0, 0, -d / 2 + (d * i) / 8)
  })
}
function stove(b: Builder, x: number, z: number, top: number, lit: V3[]) {
  soft(b, '#8d8779', [0.95, 0.05, 0.85], x, 0, z, 0.01)
  for (const [dx, dz] of [[-0.17, -0.13], [0.17, -0.13], [-0.17, 0.13], [0.17, 0.13]]) b.post(C.iron, 0.025, 0.17, x + dx, 0.05, z + dz, 0.035)
  soft(b, C.iron, [0.52, 0.56, 0.4], x, 0.2, z, 0.03); soft(b, C.iron, [0.6, 0.05, 0.47], x, 0.75, z, 0.02)
  b.box('fire', '#ffb070', [0.32, 0.27, 0.02], x, 0.34, z + 0.2)
  for (const s of [-1, 1]) b.box('plain', '#3b4140', [0.03, 0.34, 0.03], x + s * 0.18, 0.31, z + 0.21)
  for (const y of [0.31, 0.62]) b.box('plain', '#3b4140', [0.38, 0.03, 0.03], x, y, z + 0.21)
  b.post(C.iron, 0.075, top - 0.78, x, 0.78, z - 0.05, 0.075, 16); b.ball(C.brass, 0.022, x + 0.21, 0.46, z + 0.23)
  b.post(C.moss, 0.1, 0.12, x - 0.13, 0.8, z + 0.05, 0.085, 18); b.post(C.moss, 0.012, 0.1, x - 0.24, 0.86, z + 0.05, 0.02)
  lit.push([x, 0.5, z + 0.5])
}
function picture(b: Builder, x: number, y: number, z: number, w: number, h: number, turn = 0, draw: 'line' | 'hills' = 'hills') {
  b.at(x, y, z, turn, () => {
    soft(b, C.dark, [w, h, 0.035], 0, 0, 0, 0.01); b.box('plain', '#f3efe2', [w - 0.06, h - 0.06, 0.01], 0, 0.03, 0.02)
    if (draw === 'hills') {
      b.box('plain', '#c7d6d6', [w - 0.16, h - 0.18, 0.004], 0, 0.09, 0.026)
      for (const [k, c] of [[0.55, '#8ba07d'], [0.36, '#5f7a5c'], [0.18, '#b98a52']] as const) b.box('plain', c, [w - 0.16, (h - 0.18) * k, 0.004], 0, 0.09, 0.028 + (0.6 - k) * 0.01)
    } else {
      b.box('plain', C.plum, [w - 0.22, 0.012, 0.004], 0, h / 2, 0.026)
      for (let i = 0; i < 6; i++) b.post(i === 3 ? '#c8321f' : C.iron, 0.014, 0.05, -w / 2 + 0.14 + (i * (w - 0.28)) / 5, h / 2 - 0.02, 0.028)
    }
  })
}
/** Hanging fabric with folds. */
function curtain(b: Builder, colour: string, x: number, y: number, z: number, w: number, h: number, turn = 0) {
  const g = new PlaneGeometry(w, h, 46, 1), p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w) * 38) * 0.035)
  g.computeVertexNormals()
  b.at(x, y, z, turn, () => b.add('plain', colour, g, 0, h / 2, 0))
}
function plant(b: Builder, x: number, y: number, z: number, s = 1) {
  b.post(C.rust, 0.085 * s, 0.16 * s, x, y, z, 0.11 * s, 16)
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, r = (0.08 + (i % 5) * 0.03) * s, g = new SphereGeometry(0.075 * s, 8, 6)
    g.scale(1, 0.22, 0.5)
    b.add('plain', i % 3 ? '#5b7a4c' : '#7d9760', g, x + Math.cos(a) * r, y + (0.2 + (i % 6) * 0.035) * s, z + Math.sin(a) * r, [0.3, -a, 0.5])
  }
}
function suitcase(b: Builder, colour: string, size: V3, x: number, y: number, z: number) {
  soft(b, colour, size, x, y, z, 0.03)
  for (const s of [-0.28, 0.28]) b.box('plain', C.dark, [0.045, size[1] + 0.006, size[2] + 0.012], x + s * size[0], y, z)
  b.box('plain', C.brass, [0.07, 0.05, 0.012], x, y + size[1] * 0.45, z + size[2] / 2 + 0.004)
}
/** A wall with window openings, drawn facing +z. Openings are [x, y, w, h]. */
type Opening = [number, number, number, number]
function wall(b: Builder, colour: string, w: number, h: number, x: number, z: number, turn: number, openings: Opening[] = [], { bars = [2, 2], trim = C.pale, panel = 0.95, panelColour = C.moss, gable = 0 } = {}) {
  b.at(x, 0, z, turn, () => {
    const holes = openings.map(([ox, oy, ow, oh]) => { const p = new Path(); p.moveTo(ox - ow / 2, oy); p.lineTo(ox - ow / 2, oy + oh); p.lineTo(ox + ow / 2, oy + oh); p.lineTo(ox + ow / 2, oy); return p })
    b.slab('plain', colour, gable ? [[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + gable], [-w / 2, h]] : [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], 0.24, 0, 0, -0.12, undefined, holes)
    if (panel) {
      // Boarding below the windows, with a rail on top.
      const n = Math.round(w / 0.14), step = w / n
      for (let i = 0; i < n; i++) b.box('plain', panelColour, [step - 0.012, panel, 0.025], -w / 2 + step * (i + 0.5), 0, 0.01)
      b.box('plain', panelColour, [w, 0.055, 0.06], 0, panel, 0.02); b.box('plain', panelColour, [w, 0.13, 0.04], 0, 0, 0.02)
    }
    for (const [ox, oy, ow, oh] of openings) {
      for (const s of [-1, 1]) b.box('plain', trim, [0.08, oh + 0.16, 0.05], ox + s * (ow / 2 + 0.03), oy - 0.08, 0.02)
      b.box('plain', trim, [ow + 0.14, 0.09, 0.05], ox, oy + oh, 0.02); b.box('plain', trim, [ow + 0.24, 0.045, 0.2], ox, oy - 0.05, 0.06)
      for (let i = 0; i <= bars[0]; i++) b.box('plain', trim, [i % bars[0] ? 0.03 : 0.055, oh, 0.05], ox - ow / 2 + (ow * i) / bars[0], oy, -0.12)
      for (let i = 0; i <= bars[1]; i++) b.box('plain', trim, [ow, i % bars[1] ? 0.03 : 0.055, 0.05], ox, oy + (oh * i) / bars[1] - 0.025, -0.12)
    }
  })
}
function floor(b: Builder, w: number, d: number, colour = '#a98560') {
  const n = Math.round(w / 0.17), step = w / n, r = random(4)
  for (let i = 0; i < n; i++) for (let k = 0, z = -d / 2 - r() * 1.5; z < d / 2; k++) {
    const length = 1.6 + r() * 1.2
    b.box('plain', ['#a98560', '#a07c58', '#b28e69', '#ab8863'][Math.floor(r() * 4)] ?? colour, [step - 0.006, 0.05, length - 0.006], -w / 2 + step * (i + 0.5), -0.05, z + length / 2)
    z += length
  }
}

type Room = { at: V3; turn: number; hour: number; eye: V3; look: V3; fov: number; sun: V3; power: number; fill: number; build: (b: Builder, lit: V3[]) => void }
const rooms: Record<string, Room> = {
  'signal-box': {
    at: [-58, 9, 10], turn: 0.4, hour: 1.5, eye: [1.7, 1.62, 5.4], look: [-0.25, 1.0, -0.9], fov: 41, sun: [9, 5.6, 5.4], power: 7, fill: 1,
    build(b, lit) {
      const W = 6, D = 4.8, H = 2.55
      floor(b, W, D + 5)
      wall(b, '#e4e6dc', W, H, 0, -D / 2, 0, [[-1.95, 1, 1.75, 1.25], [0, 1, 1.75, 1.25], [1.95, 1, 1.75, 1.25]], { bars: [3, 2], panel: 0.9 })
      wall(b, '#e4e6dc', D, H, -W / 2, 0, Math.PI / 2, [[-1.2, 1, 1.9, 1.25], [1.1, 1, 1.9, 1.25]], { bars: [3, 2], panel: 0.9 })
      wall(b, '#e4e6dc', D + 4, H, W / 2, 2, -Math.PI / 2, [[2.8, 1, 1.9, 1.25], [0.6, 1, 1.9, 1.25]], { bars: [3, 2], panel: 0.9 })
      b.box('plain', '#f0efe6', [W, 0.1, D + 5], 0, H, 0)
      for (let i = 0; i < 6; i++) b.box('plain', C.oak, [0.1, 0.14, D + 5], -2.6 + i * 1.04, H - 0.14, 0)
      bed(b, -1.35, -0.98, 0, 1.6, { blanket: C.moss, stripe: C.mustard })
      sideTable(b, -2.6, -1.85, lit); sideTable(b, -0.15, -1.95, lit)
      stove(b, 2.35, -1.65, H, lit)
      rug(b, 0.55, 0.75, 2.6, 1.7, ['#d9d2bd', C.plum, C.moss, C.mustard], 0.05)
      armchair(b, 1.95, 0.15, -0.85, C.plum)
      // The old lever frame, kept along the window.
      b.box('plain', C.iron, [1.75, 0.16, 0.42], 0.95, 0, -2.12)
      ;['#c8321f', '#c8321f', '#2f5fa0', '#e2e0d6', '#d9a93c', '#2b2f2d', '#c8321f', '#2f5fa0'].forEach((c, i) => {
        const x = 0.22 + i * 0.21, tip = i === 2 || i === 5 ? 0.26 : -0.12
        b.add('plain', c, new CylinderGeometry(0.018, 0.026, 0.86, 10), x, 0.56, -2.1 + tip * 0.35, [tip * 0.7, 0, 0])
        b.add('plain', '#cfd3d2', new CylinderGeometry(0.02, 0.02, 0.24, 10), x, 1.08, -2.1 + tip * 0.76, [tip * 0.7, 0, 0])
      })
      picture(b, 2.96, 1.1, 1.4, 0.1, 0.1)
      plant(b, -2.62, 1, -0.05 - 2.2, 0.9)
    },
  },
  stationmaster: {
    at: [-26, 12, -2], turn: 0.42, hour: 1.8, eye: [-1.75, 1.6, 5.2], look: [0.35, 1.08, -0.8], fov: 42, sun: [-8, 4.6, 0.6], power: 7, fill: 1.05,
    build(b, lit) {
      const W = 5.6, D = 4.8, H = 2.05, G = 1.15, paper = '#b9c4b4'
      floor(b, W, D + 5)
      wall(b, paper, W, H, 0, -D / 2, 0, [[0.95, 0.75, 1.2, 1.55]], { bars: [2, 2], panel: 0, gable: G })
      wall(b, paper, D + 5, H, W / 2, 0, -Math.PI / 2, [], { panel: 0 })
      wall(b, paper, D + 5, H, -W / 2, 0, Math.PI / 2, [[0.4, 0.7, 1.3, 1.3]], { panel: 0 })
      const angle = Math.atan2(G, W / 2), run = Math.hypot(W / 2, G) + 0.1
      for (const s of [-1, 1]) b.box('plain', '#f1f0e8', [run, 0.08, D + 5], s * W / 4, H + G / 2 - 0.0, 0, [0, 0, -s * angle])
      b.box('plain', C.oak, [0.16, 0.2, D + 5], 0, H + G - 0.2, 0)
      for (const s of [-1, 1]) b.box('plain', C.pale, [0.03, 0.16, D + 5], s * (W / 2 - 0.015), 0, 0)
      b.box('plain', C.pale, [W, 0.16, 0.03], 0, 0, -D / 2 + 0.015)
      bed(b, -1.1, -1.2, 0, 1.6, { head: C.iron, blanket: C.plum, stripe: C.mist })
      sideTable(b, -2.3, -2, lit); sideTable(b, 0.1, -2.02, lit)
      for (const s of [-1, 1]) curtain(b, C.mustard, 0.95 + s * 0.78, 0.25, -D / 2 + 0.12, 0.42, 2.18)
      b.bar(C.brass, 0.016, 2.2, 0.95, 2.46, -D / 2 + 0.12)
      // A writing desk under the slope.
      b.at(2.2, 0, -0.5, -Math.PI / 2, () => {
        soft(b, C.oak, [1.4, 0.05, 0.62], 0, 0.72, -0.2, 0.015); soft(b, C.oak, [0.38, 0.62, 0.5], 0.46, 0.1, -0.22, 0.015)
        for (let i = 0; i < 3; i++) { b.box('plain', '#8e6843', [0.32, 0.16, 0.01], 0.46, 0.15 + i * 0.19, 0.035); b.ball(C.brass, 0.018, 0.46, 0.23 + i * 0.19, 0.05) }
        for (const z of [-0.45, 0.05]) b.post(C.oak, 0.025, 0.72, -0.62, 0, z, 0.03)
        soft(b, C.plum, [0.24, 0.04, 0.17], -0.3, 0.77, -0.2, 0.01, [0, 0.3, 0]); soft(b, C.moss, [0.22, 0.035, 0.16], -0.3, 0.81, -0.2, 0.01, [0, 0.5, 0])
        plant(b, 0.5, 0.77, -0.28, 0.85)
        for (const [x, z] of [[-0.2, 0.3], [0.18, 0.3], [-0.2, 0.68], [0.18, 0.68]]) b.post(C.dark, 0.018, 0.45, x, 0, z, 0.02)
        soft(b, C.dark, [0.44, 0.045, 0.44], 0, 0.45, 0.49, 0.015); soft(b, C.dark, [0.42, 0.13, 0.035], 0, 0.82, 0.7, 0.015)
        for (const x of [-0.18, 0, 0.18]) b.post(C.dark, 0.014, 0.4, x, 0.48, 0.7, 0.014)
        picture(b, -0.05, 1.18, -0.5, 0.95, 0.5, 0, 'line')
      })
      rug(b, 0.7, 0.75, 2.4, 1.6, ['#c9bfa6', C.plum, '#8b9a86'], -0.06)
      picture(b, -1.45, 1.55, -D / 2 + 0.02, 0.62, 0.5); picture(b, -0.72, 1.62, -D / 2 + 0.02, 0.42, 0.36)
    },
  },
  'booking-office': {
    at: [4, 9, -2], turn: 0.1, hour: 1.6, eye: [1.95, 1.55, 5.7], look: [-0.45, 1.18, -0.9], fov: 42, sun: [8, 6.4, 0.9], power: 7, fill: 1.05,
    build(b, lit) {
      const W = 6.4, D = 5, H = 3
      floor(b, W, D + 5)
      wall(b, '#e6dfcf', W, H, 0, -D / 2, 0, [[1.75, 0.85, 1.35, 1.75]], { bars: [2, 2], panel: 0, trim: C.pale })
      wall(b, '#e6dfcf', D + 5, H, -W / 2, 0, Math.PI / 2, [], { panel: 1.05, panelColour: C.plum })
      wall(b, '#e6dfcf', D + 5, H, W / 2, 0, -Math.PI / 2, [[1.2, 0.85, 1.3, 1.75], [-1.2, 0.85, 1.3, 1.75]], { bars: [2, 2], panel: 0 })
      b.box('plain', '#f2f0e8', [W, 0.1, D + 5], 0, H, 0)
      // The ticket counter became the headboard wall: panelling, hatch and pigeonholes.
      b.box('plain', C.plum, [3.9, 1.05, 0.14], -1.2, 0, -D / 2 + 0.07); soft(b, C.oak, [4, 0.06, 0.34], -1.2, 1.05, -D / 2 + 0.16, 0.015)
      for (let i = 0; i < 6; i++) b.box('plain', '#7d4a61', [0.5, 0.72, 0.02], -2.85 + i * 0.65, 0.17, -D / 2 + 0.145)
      soft(b, C.oak, [1.5, 1.12, 0.12], -2.2, 1.12, -D / 2 + 0.06, 0.02)
      for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
        b.box('plain', '#5a4029', [0.175, 0.17, 0.01], -2.8 + c * 0.2, 1.2 + r * 0.2, -D / 2 + 0.122)
        if ((r * 7 + c * 3) % 4) b.box('plain', ['#e9dfc4', '#d58a6c', '#b9c7a4', '#e4c779'][(r + c) % 4], [0.12, 0.1, 0.012], -2.8 + c * 0.2, 1.205 + r * 0.2, -D / 2 + 0.13)
      }
      soft(b, C.oak, [1.05, 1.12, 0.08], -0.72, 1.12, -D / 2 + 0.05, 0.03); b.box('plain', '#f3efe2', [0.86, 0.92, 0.02], -0.72, 1.2, -D / 2 + 0.09)
      for (let i = 0; i < 8; i++) b.box('plain', i ? '#8b8576' : C.plum, [i ? 0.62 : 0.4, i ? 0.018 : 0.05, 0.006], -0.72, 2.0 - i * 0.095, -D / 2 + 0.105)
      bed(b, -1.2, -1.15, 0, 1.75, { head: C.oak, blanket: C.rust, stripe: C.linen })
      sideTable(b, -2.5, -1.9, lit); sideTable(b, 0.1, -1.9, lit)
      for (const s of [-1, 1]) curtain(b, C.moss, 1.75 + s * 0.88, 0.05, -D / 2 + 0.13, 0.46, 2.75)
      b.bar(C.brass, 0.018, 2.5, 1.75, 2.84, -D / 2 + 0.13)
      armchair(b, 1.55, -1.25, -0.35, C.moss)
      rug(b, 0.5, 0.75, 3, 1.9, [C.mist, C.rust, '#e9e3d2', C.moss], 0.04)
      // The station clock.
      b.add('plain', C.dark, new CylinderGeometry(0.27, 0.27, 0.07, 36), 0.28, 2.3, -D / 2 + 0.05, [Math.PI / 2, 0, 0]); b.add('plain', '#fbf9f1', new CylinderGeometry(0.225, 0.225, 0.08, 36), 0.28, 2.3, -D / 2 + 0.055, [Math.PI / 2, 0, 0])
      b.box('plain', C.iron, [0.018, 0.17, 0.01], 0.28, 2.3, -D / 2 + 0.1); b.at(0.28, 2.3, -D / 2 + 0.1, 0, () => b.add('plain', C.iron, new RoundedBoxGeometry(0.024, 0.12, 0.01, 1, 0.002), 0.045, -0.03, 0, [0, 0, -2.1]))
      suitcase(b, '#8b5a3a', [0.8, 0.26, 0.5], -1.2, 0, 0.32); suitcase(b, C.moss, [0.62, 0.2, 0.42], -1.15, 0.26, 0.32)
    },
  },
  carriage: {
    at: [24.5, 1.5, 4.75], turn: Math.PI / 2, hour: 2.92, eye: [0.35, 1.5, 6.1], look: [-0.06, 1.02, -1.5], fov: 45, sun: [-9, 3.7, 1.4], power: 7.5, fill: 0.95,
    build(b, lit) {
      const W = 3.1, D = 7.6, H = 1.95
      floor(b, W, D + 5)
      const side: Opening[] = [-2.9, -1.55, -0.2, 1.15, 2.5].map((x) => [x, 0.92, 1.02, 0.78])
      for (const s of [-1, 1]) wall(b, '#e9e0cb', D + 3, H, s * W / 2, 0.8, -s * Math.PI / 2, side.map(([x, ...o]) => [s * (x + 0.45), ...o] as Opening), { bars: [1, 1], panel: 0.86, panelColour: '#8c5f3d', trim: '#8c5f3d' })
      wall(b, '#8c5f3d', W, H + 0.8, 0, -D / 2, 0, [], { panel: 1.5, panelColour: '#7d5335' })
      // A curved ceiling with ribs.
      const n = 14
      for (let i = 0; i < n; i++) {
        const a = Math.PI * ((i + 0.5) / n), x = -Math.cos(a) * W / 2, y = H + Math.sin(a) * 0.62, dx = Math.sin(a) * W / 2, dy = Math.cos(a) * 0.62, length = (Math.hypot(dx, dy) * Math.PI) / n + 0.02
        b.box('plain', '#f1ebda', [length, 0.04, D + 5], x, y, 0, [0, 0, Math.atan2(dy, dx)])
        for (let k = 0; k < 6; k++) b.box('plain', '#8c5f3d', [length, 0.05, 0.07], x, y - 0.03, -3.3 + k * 1.5, [0, 0, Math.atan2(dy, dx)])
      }
      bed(b, 0, -2.45, 0, 1.65, { head: '#7d5335', blanket: C.plum, stripe: C.mustard })
      picture(b, 0, 1.62, -D / 2 + 0.05, 1.05, 0.44, 0, 'line')
      // Luggage racks, seats facing each other, and a table by the window.
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) b.at(s * (W / 2 - 0.1 - i * 0.09), 1.86, -0.4, Math.PI / 2, () => b.bar(C.brass, 0.012, 3.4, 0, 0, 0))
        for (let k = 0; k < 4; k++) b.box('plain', C.brass, [0.38, 0.02, 0.02], s * (W / 2 - 0.2), 1.84, -1.9 + k)
        b.post(C.brass, 0.03, 0.1, s * (W / 2 - 0.08), 1.5, -2.9); b.add('lamps', '#fff0cf', new CylinderGeometry(0.05, 0.095, 0.13, 20, 1, true), s * (W / 2 - 0.16), 1.6, -2.9)
        lit.push([s * (W / 2 - 0.25), 1.6, -2.85])
      }
      suitcase(b, '#8b5a3a', [0.36, 0.2, 0.66], -W / 2 + 0.24, 1.89, -0.9); suitcase(b, C.moss, [0.34, 0.17, 0.5], -W / 2 + 0.24, 1.89, -0.1); suitcase(b, C.rust, [0.34, 0.19, 0.6], W / 2 - 0.24, 1.89, 0.3)
      for (const z of [-0.55]) {
        const f = z < 0 ? 0 : Math.PI
        b.at(-W / 2 + 0.6, 0, z, f, () => {
          soft(b, '#7d5335', [1.05, 0.26, 0.56], 0, 0.06, 0, 0.02); cloth(b, C.moss, [1.03, 0.2, 0.6], 0, 0.3, 0.03, 0.008); cloth(b, C.moss, [1.03, 0.68, 0.17], 0, 0.46, -0.25, 0.006, 0.08, [-0.12, 0, 0])
          for (const x of [-0.17, 0.17]) b.box('plain', '#3b5241', [0.012, 0.6, 0.02], x, 0.52, -0.155, [-0.12, 0, 0])
          soft(b, C.linen, [0.86, 0.13, 0.03], 0, 1.0, -0.19, 0.012, [-0.12, 0, 0])
        })
      }
      soft(b, '#7d5335', [0.62, 0.045, 0.42], -W / 2 + 0.36, 0.7, 0.4, 0.015); b.post(C.brass, 0.022, 0.7, -W / 2 + 0.55, 0, 0.4)
      b.post(C.linen, 0.045, 0.075, -W / 2 + 0.5, 0.745, 0.46, 0.055, 18); b.post(C.linen, 0.075, 0.012, -W / 2 + 0.5, 0.745, 0.46, 0.08, 20); plant(b, -W / 2 + 0.25, 0.745, 0.32, 0.55)
      rug(b, 0.35, 0.3, 0.95, 3.6, [C.plum, C.mustard, '#d9cfb4'])
      soft(b, C.dark, [0.42, 0.4, 0.9], W / 2 - 0.28, 0, -0.5, 0.03); cloth(b, C.mustard, [0.44, 0.1, 0.92], W / 2 - 0.28, 0.4, -0.5, 0.01, 0.045)
    },
  },
}

/** Draws a room many times with the lights moved a little, and averages the results. That is what makes the shadows soft. */
export async function drawRoom(name: string, renderer: WebGLRenderer, it: World, w: number, h: number) {
  const room = rooms[name], b = new Builder(), lit: V3[] = [], passes = 72, r = random(77)
  room.build(b, lit)
  const inside = await b.build({ ...it.materials, lamps: new MeshLambertMaterial({ vertexColors: true, emissive: '#ffd9a0', emissiveIntensity: 1.1, side: DoubleSide }), fire: new MeshLambertMaterial({ vertexColors: true, emissive: '#ff7a2a', emissiveIntensity: 1.5 }) })
  const plain = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
  inside.children.forEach((m) => { const mesh = m as Mesh; if (mesh.material === it.materials.plain) mesh.material = plain; mesh.castShadow = mesh.receiveShadow = true })
  const place = new Group()
  place.position.set(...room.at); place.rotation.y = room.turn
  place.add(inside)
  it.station.visible = false
  it.setHour(room.hour); it.drift(14)
  it.scene.add(place)
  place.updateMatrixWorld(true)

  // Rooms get their own light: sun through the glass, a broad soft light from the open side, and the lamps.
  it.hemi.intensity *= 0.45 * room.fill
  const fill = new SpotLight('#fff1dd', 78 * room.fill, 0, 1.3, 1, 1.35), glow = lit.map((p) => { const l = new PointLight('#ffb765', 2.1, 5, 1.7); l.position.set(...p); place.add(l); return l })
  fill.castShadow = true; fill.shadow.mapSize.setScalar(1024); fill.shadow.bias = -0.002; fill.shadow.normalBias = 0.02
  place.add(fill, fill.target); fill.target.position.set(0, 0.5, -1.6)
  const point = (v: V3) => place.localToWorld(new Vector3(...v))
  const s = it.sun.shadow.camera, keep = { left: s.left, right: s.right, top: s.top, bottom: s.bottom }
  Object.assign(s, { left: -7, right: 7, top: 7, bottom: -7 }); s.updateProjectionMatrix()
  it.sun.intensity = room.power
  const target = it.sun.target.position.clone()
  it.sun.target.position.copy(point([0, 0.8, 0])); it.sun.target.updateMatrixWorld()

  const camera = new PerspectiveCamera(room.fov, w / h, 0.1, 900)
  camera.position.copy(point(room.eye)); camera.lookAt(point(room.look))
  it.camera.position.copy(camera.position)
  const sum = new Float32Array(w * h * 4), one = new Uint8Array(w * h * 4), gl = renderer.getContext()
  for (let i = 0; i < passes; i++) {
    const j = () => (r() - 0.5) * 2
    it.sun.position.copy(point([room.sun[0] * 4 + j() * 0.7, room.sun[1] * 4 + j() * 0.7, room.sun[2] * 4 + j() * 0.7]))
    // Light arrives from all over the open side and ceiling, so corners and the gaps under furniture darken.
    fill.position.set(j() * 2.2, 0.9 + r() * 1.1, 1.2 + r() * 4.2)
    glow.forEach((l) => { l.intensity = 2.1 })
    camera.setViewOffset(w, h, r() - 0.5, r() - 0.5, w, h) // also smooths the edges
    renderer.shadowMap.needsUpdate = true
    renderer.render(it.scene, camera)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, one)
    for (let p = 0; p < sum.length; p++) sum[p] += one[p]
  }
  it.scene.remove(place)
  it.station.visible = true
  Object.assign(s, keep); s.updateProjectionMatrix()
  it.sun.target.position.copy(target); it.sun.target.updateMatrixWorld()
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!
  canvas.width = w; canvas.height = h
  const out = c.createImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const from = ((h - 1 - y) * w + x) * 4, to = (y * w + x) * 4
    for (let k = 0; k < 3; k++) out.data[to + k] = sum[from + k] / passes
    out.data[to + 3] = 255
  }
  c.putImageData(out, 0, 0)
  return canvas.toDataURL('image/png')
}

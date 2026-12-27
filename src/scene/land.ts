import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Euler, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial,
  Path, PlaneGeometry, Quaternion, ShaderChunk, SphereGeometry, Vector3, type Group, type Texture,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { paint, type Builder } from './builder'
import { clamp, mix, noise, random, smooth } from './noise'
import type { Textures } from './textures'
import { takeTurns } from './turns'

/** The height of the ground at any point. Flat where the station stands, rising to the fells behind. */
export function ground(x: number, z: number) {
  const near = smooth(10, 34, Math.hypot(Math.max(0, Math.abs(x - 6) - 34), Math.max(0, Math.abs(z) - 9)))
  const back = smooth(-16, -175, z)
  const fells = back * (14 + 58 * noise(x * 0.0085 + 3.1, z * 0.0085 + 1.7)) + back * 9 * noise(x * 0.04, z * 0.04)
  const valley = -27 * Math.exp(-(((x + 88) / 40) ** 2)) * smooth(2, -46, z) * smooth(-165, -92, z)
  const front = -2.2 * smooth(9, 36, z) + noise(x * 0.06, z * 0.06, 2) * 1.6 * near
  return fells + valley + front * smooth(-30, 0, z) - 0.08
}
/** The old line leaves the platform and bends back towards the viaduct. */
const lineAt = (x: number) => mix(4.75, -62, smooth(-30, -86, x))

const wall: [number, number][][] = [
  [[-60, -20], [-34, -30], [-14, -34], [12, -31], [40, -38], [78, -34]],
  [[-14, -34], [-18, -62], [-6, -98], [-16, -140]],
  [[40, -38], [47, -70], [38, -112], [52, -150]],
  [[-34, -30], [-40, -58]],
  [[-18, -62], [14, -70], [47, -70], [96, -78]],
  [[-6, -98], [38, -112]],
  [[78, -34], [90, -62], [96, -110]],
  [[-150, -110], [-112, -122], [-60, -118], [-16, -140]],
  [[-34, 17], [-12, 15.5], [10, 16.5], [30, 15.4], [58, 18]],
]

const [grass, meadow, bracken, rock, path] = ['#75874f', '#a2a468', '#a07a4a', '#a9a698', '#bdb294'].map((h) => new Color(h))
/** The colour of the ground: grass, dry meadow, autumn bracken, bare rock and the old line. */
function groundColour(x: number, z: number, y: number, c: Color) {
  c.copy(grass).lerp(meadow, clamp(noise(x * 0.03, z * 0.03) * 1.8 - 0.4))
  c.lerp(bracken, smooth(0.5, 0.68, noise(x * 0.021 + 8, z * 0.021)) * smooth(-40, -90, z) * 0.9)
  c.lerp(rock, smooth(0.54, 0.68, noise(x * 0.05 + 30, z * 0.05 + 4)) * smooth(18, 42, y) * 0.85)
  if (x < -30 && x > -52) c.lerp(path, 1 - smooth(1.5, 4, Math.abs(z - lineAt(x))))
  return c.multiplyScalar(0.86 + noise(x * 0.35, z * 0.35, 2) * 0.28)
}

async function terrain(turf: Texture) {
  const g = new PlaneGeometry(460, 330, 220, 165)
  g.rotateX(-Math.PI / 2)
  g.translate(0, 0, -110)
  const p = g.attributes.position, uv = g.attributes.uv, colours = new Float32Array(p.count * 3), c = new Color()
  for (let i = 0; i < p.count; i++) {
    if (i % 128 === 0) await takeTurns()
    const x = p.getX(i), z = p.getZ(i), y = ground(x, z)
    p.setY(i, y)
    uv.setXY(i, x / 9, z / 9)
    groundColour(x, z, y, c).toArray(colours, i * 3)
  }
  g.setAttribute('color', new BufferAttribute(colours, 3))
  await takeTurns()
  g.computeVertexNormals()
  await takeTurns()
  const mesh = new Mesh(g, new MeshLambertMaterial({ vertexColors: true, map: turf }))
  mesh.receiveShadow = true
  return mesh
}

function part(g: BufferGeometry, colour: string) {
  const out = g.index ? g.toNonIndexed() : g
  paint(out, colour)
  out.deleteAttribute('uv')
  return out
}
type Spot = { x: number; z: number; size: number; tint?: string | Color; lift?: number }
async function scatter(shape: BufferGeometry, spots: Spot[], seed: number, { shadows = true, map }: { shadows?: boolean; map?: Texture } = {}) {
  const r = random(seed)
  const material = new MeshLambertMaterial({ vertexColors: true, ...(map && { map, alphaTest: 0.42, side: DoubleSide }) })
  // Leaves and grass carry their own lighting direction, so both faces of a card are lit the same.
  if (map) material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
  }
  const mesh = new InstancedMesh(shape, material, spots.length)
  const m = new Matrix4(), q = new Quaternion(), c = new Color()
  for (const [i, { x, z, size, tint = '#ffffff', lift = 0 }] of spots.entries()) {
    if (i % 64 === 0) await takeTurns()
    q.setFromEuler(new Euler(0, r() * 6.3, 0))
    m.compose(new Vector3(x, ground(x, z) + lift, z), q, new Vector3(size, size * (0.88 + r() * 0.3), size))
    mesh.setMatrixAt(i, m)
    mesh.setColorAt(i, c.set(tint))
  }
  mesh.castShadow = shadows
  mesh.receiveShadow = true
  return mesh
}

/** Leafy cards arranged round a few lumps, lit as if the crown were solid. */
function crown(lumps: number[][], cards: number, size: number, seed: number, squash = 1) {
  const r = random(seed), position: number[] = [], normal: number[] = [], uv: number[] = [], colour: number[] = []
  const q = new Quaternion(), v = new Vector3(), out = new Vector3()
  for (const [x, y, z, s] of lumps)
    for (let i = 0; i < cards; i++) {
      const h = 1 - 2 * ((i + 0.5) / cards), a = i * 2.4, w = Math.sqrt(1 - h * h)
      out.set(Math.cos(a) * w, h, Math.sin(a) * w)
      q.setFromEuler(new Euler(r() * 6.3, r() * 6.3, r() * 6.3))
      const cx = x + out.x * s * 0.78, cy = y + out.y * s * 0.78 * squash, cz = z + out.z * s * 0.78, k = size * (0.75 + r() * 0.5)
      const shade = 0.72 + 0.28 * (h * 0.5 + 0.5) + (r() - 0.5) * 0.12
      for (const [u, t] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        v.set((u - 0.5) * k, (t - 0.5) * k, 0).applyQuaternion(q)
        position.push(cx + v.x, cy + v.y, cz + v.z)
        normal.push(out.x, out.y * 0.8 + 0.35, out.z)
        uv.push(u, t)
        colour.push(shade, shade, shade)
      }
    }
  const g = new BufferGeometry()
  for (const [name, data, n] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', colour, 3]] as const) g.setAttribute(name, new BufferAttribute(new Float32Array(data), n))
  return g
}
const oak = [[0, 4.5, 0, 1.9], [1.35, 3.6, 0.4, 1.35], [-1.35, 3.7, -0.3, 1.4], [0.2, 3.3, 1.25, 1.2], [-0.3, 5.7, -0.2, 1.3], [0.4, 3.6, -1.25, 1.25]]
const scots = [[0, 6.9, 0, 1.5], [1.1, 5.9, 0.3, 1.05], [-1.15, 5.5, -0.2, 1.05], [0.1, 7.8, 0.1, 0.95]]
const oakTrunk = () => mergeGeometries([part(new CylinderGeometry(0.15, 0.3, 3.4, 7).translate(0, 1.5, 0), '#6d5a46'), part(new CylinderGeometry(0.06, 0.12, 1.9, 5).rotateZ(0.7).translate(0.6, 3.2, 0), '#6d5a46'), part(new CylinderGeometry(0.06, 0.12, 1.9, 5).rotateZ(-0.7).translate(-0.6, 3.2, 0), '#6d5a46')])
const scotsTrunk = () => part(new CylinderGeometry(0.1, 0.24, 7.4, 6).translate(0, 3.6, 0), '#8f6650')

function sheep() {
  const wool = new SphereGeometry(0.42, 9, 7)
  wool.scale(1.35, 0.95, 0.9)
  const parts = [part(wool.translate(0, 0.72, 0), '#efece2'), part(new SphereGeometry(0.17, 7, 6).scale(1.3, 1, 0.8).translate(0.66, 0.86, 0), '#3a3936')]
  for (const [x, z] of [[-0.3, -0.18], [0.3, -0.18], [-0.3, 0.18], [0.3, 0.18]]) parts.push(part(new CylinderGeometry(0.05, 0.05, 0.42, 5).translate(x, 0.2, z), '#3a3936'))
  return mergeGeometries(parts)
}
/** Two crossed cards of grass, lit from above so they melt into the ground. */
function tuft() {
  const cards = [0, 1.1, 2.1].map((turn) => {
    const g = new PlaneGeometry(1.1, 0.62).translate(0, 0.27, 0).rotateY(turn).toNonIndexed()
    paint(g, '#ffffff')
    const n = g.attributes.normal, p = g.attributes.position, c = g.attributes.color
    for (let i = 0; i < n.count; i++) { n.setXYZ(i, 0, 1, 0); const k = p.getY(i) > 0.2 ? 1.18 : 0.8; c.setXYZ(i, k, k, k) }
    return g
  })
  return mergeGeometries(cards)
}

export async function buildLand(group: Group, light: boolean, textures: Textures) {
  const r = random(44)
  group.add(await terrain(textures.turf))

  // Dry-stone walls, laid stone by stone over the ground.
  const stones: { m: Matrix4; shade: number }[] = [], q = new Quaternion()
  for (const line of wall)
    for (let i = 1; i < line.length; i++) {
      await takeTurns()
      const [a, b] = [line[i - 1], line[i]], length = Math.hypot(b[0] - a[0], b[1] - a[1]), step = 1.15
      for (let d = 0; d < length; d += step) {
        const t = d / length, x = mix(a[0], b[0], t), z = mix(a[1], b[1], t)
        if (Math.abs(x + 58) < 3 && z > -30) continue
        const y = ground(x, z), y2 = ground(x + (b[0] - a[0]) / length, z + (b[1] - a[1]) / length)
        q.setFromEuler(new Euler(0, -Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(y2 - y, 1) * 0.9, 'YXZ'))
        stones.push({ m: new Matrix4().compose(new Vector3(x, y + 0.42, z), q, new Vector3(1, 0.88 + r() * 0.3, 1)), shade: 0.8 + r() * 0.3 })
      }
    }
  const walls = new InstancedMesh(new BoxGeometry(1.22, 1.05, 0.5), new MeshLambertMaterial({ map: textures.stone }), stones.length), c = new Color()
  // A row of upright stones along the top.
  const tops = new InstancedMesh(new BoxGeometry(0.2, 0.34, 0.44), new MeshLambertMaterial(), stones.length * 4), lift = new Matrix4()
  for (const [i, { m, shade }] of stones.entries()) {
    if (i % 32 === 0) await takeTurns()
    walls.setMatrixAt(i, m); walls.setColorAt(i, c.set('#a8a08f').multiplyScalar(shade))
    for (let k = 0; k < 4; k++) {
      lift.compose(new Vector3(-0.44 + k * 0.29, 0.6 + r() * 0.05, 0), q.setFromEuler(new Euler(0, 0, (r() - 0.5) * 0.35)), new Vector3(0.9 + r() * 0.4, 0.8 + r() * 0.45, 1))
      tops.setMatrixAt(i * 4 + k, lift.premultiply(m))
      tops.setColorAt(i * 4 + k, c.set('#98917f').multiplyScalar(0.8 + r() * 0.4))
    }
  }
  walls.castShadow = walls.receiveShadow = tops.castShadow = tops.receiveShadow = true
  group.add(walls, tops)

  const autumn = ['#8f9654', '#a89a50', '#c08e48', '#b06a3e', '#75834c', '#c9a052']
  const trees: Spot[] = [[-12.5, -11, 1.25], [-17, -15, 1.1], [15.5, -9.5, 1.2], [20, -12.5, 1.4], [26.5, -10, 1.05], [34, -15, 1.3], [-31, -12, 1.2], [-36, -19, 1.35], [5, -16, 1.15], [-4, -18, 1.35], [42, -8, 1.1], [50, -16, 1.3], [-46, -8, 1]]
    .map(([x, z, size], i) => ({ x, z, size, tint: autumn[(i * 5 + 2) % 6] }))
  for (let i = 0; i < 90; i++) {
    const x = -150 + r() * 300, z = -36 - r() * 110
    if (noise(x * 0.03 + 50, z * 0.03) > 0.5 && Math.abs(z - lineAt(x)) > 7) trees.push({ x, z, size: 0.9 + r() * 0.8, tint: autumn[Math.floor(r() * 6)] })
  }
  group.add(await scatter(oakTrunk(), trees, 5), await scatter(crown(oak, 34, 1.5, 21), trees, 5, { map: textures.leaves }))
  const pines: Spot[] = [[37, -20, 1.5], [40.5, -23, 1.75], [35, -25, 1.6], [44, -26, 1.45], [-26.5, -20, 1.55], [-29, -24, 1.7]].map(([x, z, size]) => ({ x, z, size, tint: '#66806a' }))
  for (let i = 0; i < 70; i++) pines.push({ x: 58 + r() * 60, z: -80 - r() * 55, size: 1.1 + r() * 0.8, tint: r() > 0.5 ? '#55745c' : '#64805f' })
  group.add(await scatter(scotsTrunk(), pines, 6), await scatter(crown(scots, 30, 1.25, 33, 0.5), pines, 6, { map: textures.leaves }))

  const flock: Spot[] = []
  for (let i = 0; i < 26; i++) flock.push({ x: -8 + r() * 44, z: -42 - r() * 24, size: 1.15 })
  for (let i = 0; i < 9; i++) flock.push({ x: -58 + r() * 20, z: -38 - r() * 12, size: 1.1 })
  group.add(await scatter(sheep(), flock, 7))

  const blades: Spot[] = []
  const grow = async (x: number, z: number, size: number) => { if (blades.length % 64 === 0) await takeTurns(); blades.push({ x, z, size, tint: groundColour(x, z, 0, new Color()).multiplyScalar(0.94 + r() * 0.2) }) }
  for (let i = 0; i < (light ? 3200 : 9000); i++) await grow(-46 + r() * 104, 7 + Math.pow(r(), 1.25) * 32, 0.6 + r() * 0.8)
  for (let i = 0; i < (light ? 500 : 1500); i++) await grow(-44 + r() * 96, -7.5 - r() * 26, 0.6 + r() * 0.8)
  group.add(await scatter(tuft(), blades, 8, { shadows: false, map: textures.grass }))
  const heads = part(new SphereGeometry(0.04, 6, 5).scale(1, 0.6, 1).translate(0, 0.46, 0), '#ffffff')
  const petals: Spot[] = []
  for (let i = 0; i < 620; i++) petals.push({ x: -34 + r() * 70, z: 7.6 + r() * 15, size: 0.8 + r() * 0.7, tint: ['#f4f1e4', '#e9c44d', '#b885b0', '#f4f1e4'][Math.floor(r() * 4)] })
  group.add(await scatter(heads, petals, 9, { shadows: false }))
}

/** Eight arches across the valley. */
export function buildViaduct(b: Builder) {
  const n = 8, span = 9.4, w = n * span, top = 17, turn = 0.34
  const holes = Array.from({ length: n }, (_, i) => {
    const x = -w / 2 + span * (i + 0.5), p = new Path()
    p.moveTo(x - 3.5, 0.02)
    p.lineTo(x - 3.5, top - 5.4)
    p.absarc(x, top - 5.4, 3.5, Math.PI, 0, true)
    p.lineTo(x + 3.5, 0.02)
    return p
  })
  b.at(-90, -12, -62, turn, () => {
    b.slab('stone', '#b3a994', [[-w / 2 - 6, 0], [w / 2 + 6, 0], [w / 2 + 6, top], [-w / 2 - 6, top]], 3.6, 0, 0, 0, undefined, holes)
    b.box('plain', '#c9bfa9', [w + 12.4, 0.35, 4.3], 0, top, 0)
    for (const s of [-1, 1]) b.box('stone', '#b3a994', [w + 12, 0.9, 0.35], 0, top + 0.3, s * 1.85)
  })
}

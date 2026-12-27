import {
  BoxGeometry, BufferAttribute, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, Matrix4, Mesh, Path, Shape, SphereGeometry,
  Vector3, type BufferGeometry, type Material,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { takeTurns } from './turns'

export type Surface = 'plain' | 'stone' | 'slate' | 'boards' | 'slabs' | 'hall' | 'rooms' | 'lamps' | 'fire'
type Point = [number, number]

/**
 * Collects hundreds of small parts and joins them into one mesh per surface,
 * so a whole station is drawn in a handful of steps.
 */
export class Builder {
  private parts = new Map<Surface, BufferGeometry[]>()
  private origin = new Matrix4()

  /** Everything added inside `work` is placed relative to this point. */
  at(x: number, y: number, z: number, turn: number, work: () => void) {
    const before = this.origin
    this.origin = before.clone().multiply(new Matrix4().makeRotationY(turn).setPosition(x, y, z))
    work()
    this.origin = before
  }

  add(surface: Surface, colour: string, part: BufferGeometry, x = 0, y = 0, z = 0, [rx, ry, rz] = [0, 0, 0]) {
    const g = part.index ? part.toNonIndexed() : part
    paint(g, colour)
    unwrap(g)
    const m = new Matrix4().makeRotationY(ry).multiply(new Matrix4().makeRotationX(rx)).multiply(new Matrix4().makeRotationZ(rz)).setPosition(x, y, z)
    g.applyMatrix4(this.origin.clone().multiply(m))
    if (!this.parts.has(surface)) this.parts.set(surface, [])
    this.parts.get(surface)!.push(g)
  }

  /** A block standing on `y`, centred on x and z. */
  box(surface: Surface, colour: string, [w, h, d]: [number, number, number], x: number, y: number, z: number, turn?: [number, number, number]) {
    this.add(surface, colour, new BoxGeometry(w, h, d), x, y + h / 2, z, turn)
  }
  post(colour: string, r: number, h: number, x: number, y: number, z: number, top = r, sides = 8, surface: Surface = 'plain') {
    this.add(surface, colour, new CylinderGeometry(top, r, h, sides), x, y + h / 2, z)
  }
  /** A cylinder lying along x. */
  bar(colour: string, r: number, length: number, x: number, y: number, z: number, sides = 10) {
    this.add('plain', colour, new CylinderGeometry(r, r, length, sides), x, y, z, [0, 0, Math.PI / 2])
  }
  cone(colour: string, r: number, h: number, x: number, y: number, z: number, sides = 8) {
    this.add('plain', colour, new ConeGeometry(r, h, sides), x, y + h / 2, z)
  }
  ball(colour: string, r: number, x: number, y: number, z: number, surface: Surface = 'plain', squash = 1) {
    const g = new SphereGeometry(r, 12, 8)
    g.scale(1, squash, 1)
    this.add(surface, colour, g, x, y, z)
  }
  /** An outline drawn on the x-y plane and given a depth, centred on z. */
  slab(surface: Surface, colour: string, outline: Point[], depth: number, x: number, y: number, z: number, turn?: [number, number, number], holes: Path[] = []) {
    const shape = new Shape()
    outline.forEach(([px, py], i) => (i ? shape.lineTo(px, py) : shape.moveTo(px, py)))
    shape.holes.push(...holes)
    const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 })
    g.translate(0, 0, -depth / 2)
    this.add(surface, colour, g, x, y, z, turn)
  }
  /** Two pitched slopes with the ridge along x, sitting on walls of height y. */
  roof(surface: Surface, colour: string, w: number, d: number, rise: number, x: number, y: number, z: number, over = 0.35, thick = 0.16) {
    const angle = Math.atan2(rise, d / 2), run = d / 2 + over, length = run / Math.cos(angle)
    for (const side of [1, -1]) {
      const g = new BoxGeometry(w + over * 2, thick, length)
      this.add(surface, colour, g, x, y + rise - (run / 2) * Math.tan(angle) + thick / 2, z + side * run / 2, [side * angle, 0, 0])
    }
    this.box('plain', '#4a4f55', [w + over * 2 + 0.05, 0.12, 0.26], x, y + rise + thick * 0.75, z)
  }

  async build(materials: Record<Surface, Material>) {
    const group = new Group()
    for (const [surface, parts] of this.parts) {
      await takeTurns()
      const mesh = new Mesh(mergeGeometries(parts), materials[surface])
      mesh.castShadow = mesh.receiveShadow = !['hall', 'rooms', 'lamps', 'fire'].includes(surface)
      group.add(mesh)
      parts.forEach((p) => p.dispose())
    }
    this.parts.clear()
    return group
  }
}

const tint = new Color()
export function paint(g: BufferGeometry, colour: string) {
  tint.set(colour)
  const n = g.attributes.position.count, colours = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) tint.toArray(colours, i * 3)
  g.setAttribute('color', new BufferAttribute(colours, 3))
}

/** Lays textures over a part at true size, whichever way each face points. */
function unwrap(g: BufferGeometry) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), a = new Vector3()
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(n, i)
    const [x, y, z] = [Math.abs(a.x), Math.abs(a.y), Math.abs(a.z)]
    const [u, v] = y > x && y > z ? [p.getX(i), p.getZ(i)] : x > z ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)]
    uv[i * 2] = u / 4
    uv[i * 2 + 1] = v / 4
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2))
}

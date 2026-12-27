import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Points, Scene, ShaderMaterial, SphereGeometry,
  Sprite, SpriteMaterial, Vector3, WebGLRenderer, type Material,
} from 'three'
import { Builder, type Surface } from './builder'
import { lightAt, stopAt, type Light, type Stop } from './hours'
import { buildLand, buildViaduct, ground } from './land'
import { clamp, mix, random } from './noise'
import { buildStation, chimneyTop, lampSpots, livery, PLATFORM } from './station'
import { makeTextures, sign, softSpot } from './textures'
import { takeTurns } from './turns'

/*
 * Larkrigg Halt as a 3D model. `go` moves the day along, from 0 (first light) to 4 (night).
 * The same code draws the still pictures used where 3D isn't available, so the two always match.
 */
export type World = {
  go: (hour: number) => void
  /** Drifting mist, smoke, clouds and birds. */
  play: (on: boolean) => void
  dispose: () => void
}
type Options = {
  name: string
  /** Fewer details, for phones. */
  light: boolean
  onReady: () => void
  /** Called if this device can't keep up. */
  onSlow: () => void
}

const skyShader = {
  vertexShader: `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }`,
  fragmentShader: `
    uniform vec3 top, mid, low, sun, dir; uniform float glow; varying vec3 vDir;
    void main() {
      vec3 d = normalize(vDir);
      float h = max(d.y, 0.0);
      vec3 c = mix(low, mid, smoothstep(0.0, 0.3, h));
      c = mix(c, top, smoothstep(0.2, 0.72, h));
      float near = max(dot(d, dir), 0.0);
      c = mix(c, sun, (pow(near, 7.0) * 0.45 + pow(near, 90.0) * 0.5) * glow);
      c = mix(c, vec3(1.0, 0.97, 0.9), smoothstep(0.9993, 0.9996, near) * min(1.0, glow * 6.0));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
}

/** Everything in the picture, with the controls that change the light. Used by the page and by the still renderer. */
export async function makeWorld(renderer: WebGLRenderer, { name, light }: Pick<Options, 'name' | 'light'>) {
  renderer.toneMapping = NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false

  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.5, 900), r = random(8)
  scene.fog = new Fog('#ffffff', 40, 300)
  const textures = await makeTextures(light ? 256 : 512)
  const lambert = (o: ConstructorParameters<typeof MeshLambertMaterial>[0]) => new MeshLambertMaterial({ vertexColors: true, ...o })
  const materials: Record<Surface, Material> = {
    plain: lambert({}), stone: lambert({ map: textures.stone }), slate: lambert({ map: textures.slate }), boards: lambert({ map: textures.boards }), slabs: lambert({ map: textures.slabs }),
    hall: lambert({ emissive: '#ffb65c' }), rooms: lambert({ emissive: '#ffb65c' }), lamps: lambert({ emissive: '#ffd08a' }), fire: lambert({ emissive: '#ff7a2a' }),
  }
  const glass = [materials.hall, materials.rooms] as MeshLambertMaterial[]
  // Curtains are darker parts of the same glowing surface, so the glow has to follow each part's own colour.
  for (const g of glass) g.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;') }
  await takeTurns()

  const b = new Builder()
  buildStation(b)
  await takeTurns()
  const station = await b.build(materials)
  scene.add(station)
  await takeTurns()
  const land = new Group()
  buildViaduct(b)
  land.add(await b.build(materials))
  await buildLand(land, light, textures)
  scene.add(land)
  await takeTurns()

  // The station's name, on the platform and on the side of the carriage.
  const board = new Mesh(new PlaneGeometry(4.2, 0.92), new MeshLambertMaterial({ map: sign(name, livery.moss, 4.2, 0.92) }))
  board.position.set(-10.8, PLATFORM + 2.27, 0.66)
  station.add(board)

  const sun = new DirectionalLight(), hemi = new HemisphereLight()
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(light ? 1536 : 3072)
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 30, bottom: -30, near: 1, far: 190 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.05
  sun.target.position.set(4, 2, -4)
  scene.add(sun, sun.target, hemi)

  const uniforms = { top: { value: new Color() }, mid: { value: new Color() }, low: { value: new Color() }, sun: { value: new Color() }, dir: { value: new Vector3() }, glow: { value: 1 } }
  const sky = new Mesh(new SphereGeometry(1, 32, 24), new ShaderMaterial({ ...skyShader, uniforms, side: BackSide, depthWrite: false }))
  sky.frustumCulled = false
  sky.renderOrder = -10
  scene.add(sky)

  const spot = softSpot()
  // Stars, thickest higher up.
  const dots = new Float32Array(900 * 3)
  for (let i = 0; i < 900; i++) {
    const a = r() * Math.PI * 2, h = 0.06 + r() * 0.94, w = Math.sqrt(1 - h * h)
    dots.set([Math.cos(a) * w * 600, h * 600, Math.sin(a) * w * 600], i * 3)
  }
  const starShape = new BufferGeometry().setAttribute('position', new BufferAttribute(dots, 3))
  const stars = new Points(starShape, new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { shine: { value: 0 }, ratio: { value: 1 } },
    vertexShader: `uniform float ratio; varying float v; void main() { float n = fract(sin(dot(position.xz, vec2(12.99, 78.23))) * 43758.5); v = 0.35 + n * 0.65; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = (1.2 + n * n * 2.4) * ratio; }`,
    fragmentShader: `uniform float shine; varying float v; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(0.93, 0.95, 1.0, smoothstep(0.5, 0.15, d) * v * shine); }`,
  }))
  stars.frustumCulled = false
  scene.add(stars)

  const puff = (scaleX: number, scaleY: number, x: number, y: number, z: number, fog = false) => {
    const s = new Sprite(new SpriteMaterial({ map: spot, transparent: true, depthWrite: false, fog }))
    s.scale.set(scaleX, scaleY, 1)
    s.position.set(x, y, z)
    scene.add(s)
    return s
  }
  const clouds = Array.from({ length: 11 }, () => {
    const x = -330 + r() * 660, y = 105 + r() * 120, w = 70 + r() * 90
    return [0, 1, 2, 3].map((i) => ({ s: puff(w * (0.9 - i * 0.13), 13 + r() * 13, x + (i - 1.5) * w * 0.26, y + r() * 9, -480), x: x + (i - 1.5) * w * 0.26, a: 0.35 + r() * 0.35 }))
  }).flat()
  const mist = Array.from({ length: light ? 14 : 24 }, (_, i) => {
    const x = -130 + r() * 230, z = i < 5 ? 9 + r() * 6 : -24 - r() * 95
    return { s: puff(38 + r() * 46, i < 5 ? 3.4 : 8 + r() * 7, x, ground(x, z) + (i < 5 ? 0.8 : 2.5), z), x, a: i < 5 ? 0.28 : 0.5 + r() * 0.3 }
  })
  const smoke = Array.from({ length: 12 }, (_, i) => ({ s: puff(1, 1, ...chimneyTop), at: i / 12 }))
  const halos = [...lampSpots.map(([x, y, z]) => [x, y, z] as const)].map(([x, y, z]) => {
    const h = puff(2.6, 2.6, x, y, z + 0.1)
    h.material.blending = AdditiveBlending
    h.material.color.set('#ffc37a')
    return h
  })
  // Light that falls out of the building and the lamps.
  const pools = ([[6.6, 3.4, 0.6, 16], [-3, 3.4, 1.4, 11], [24.5, 3.2, 7.4, 13], [-7.9, 3.9, 2.4, 11], [-22, 4.4, 3.6, 11]] as const).map(([x, y, z, reach]) => {
    const p = new PointLight('#ffae5e', 0, reach, 1.5)
    p.position.set(x, y, z)
    scene.add(p)
    return p
  })

  // Rooks over the trees by day.
  const wing = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0.12, 0, 0, -0.16, 1, 0, 0, 0, 0, 0.12, -1, 0, 0, 0, 0, -0.16]), 3))
  const birds = Array.from({ length: 9 }, () => {
    const m = new Mesh(wing, new MeshBasicMaterial({ color: '#39423f', side: 2, transparent: true }))
    m.scale.setScalar(0.55 + r() * 0.3)
    scene.add(m)
    return { m, a: r() * 6.3, far: 12 + r() * 16, high: 15 + r() * 7, fast: 0.13 + r() * 0.08 }
  })

  const now: Light = lightAt(0), smokeTint = new Color()
  let shadowAt = -1
  /** Sets the sky, sun, lamps and weather for an hour. */
  function setHour(at: number) {
    lightAt(at, now)
    const e = (now.east * Math.PI) / 180, h = (now.height * Math.PI) / 180
    // By night the "sun" is the moon, so the dawn sun sits behind the fells on the right.
    const d = uniforms.dir.value.set(Math.sin(e) * Math.cos(h), Math.sin(h), Math.cos(e) * Math.cos(h) * 0.75).normalize()
    sun.position.copy(sun.target.position).addScaledVector(d, 95)
    sun.color.copy(now.sun); sun.intensity = now.power
    hemi.color.copy(now.above); hemi.groundColor.copy(now.below); hemi.intensity = now.fill
    uniforms.top.value.copy(now.top); uniforms.mid.value.copy(now.mid); uniforms.low.value.copy(now.low); uniforms.sun.value.copy(now.sun); uniforms.glow.value = now.glow
    const fog = scene.fog as Fog
    fog.color.copy(now.low).lerp(now.mid, 0.3); fog.near = now.near; fog.far = now.far
    for (const g of glass) { g.color.copy(now.mid).lerp(now.top, 0.5).multiplyScalar(0.55); g.emissiveIntensity = now.windows * 0.8 }
    ;(materials.lamps as MeshLambertMaterial).emissiveIntensity = now.lamps
    halos.forEach((x) => { x.material.opacity = Math.min(1, now.lamps * 0.55); x.visible = now.lamps > 0.02 })
    pools.forEach((p, i) => { p.intensity = 17 * now.windows * (i > 2 ? now.lamps : 1) * (at > 2 ? 1 : 0.35) })
    ;(stars.material as ShaderMaterial).uniforms.shine.value = now.stars
    stars.visible = now.stars > 0.02
    for (const c of clouds) { c.s.material.color.copy(now.cloud); c.s.material.opacity = c.a * now.clouds }
    for (const m of mist) { m.s.material.color.copy(now.low).lerp(now.above, 0.4); m.s.material.opacity = m.a * now.mist; m.s.visible = now.mist > 0.03 }
    smokeTint.copy(now.above).lerp(now.low, 0.4)
    birds.forEach(({ m }) => { m.visible = at < 3.3; m.material.opacity = clamp((3.3 - at) * 2) })
    if (Math.abs(at - shadowAt) > 0.012) { renderer.shadowMap.needsUpdate = true; shadowAt = at }
  }
  /** Moves the drifting things. `t` is in seconds. */
  function drift(t: number) {
    for (const c of clouds) c.s.position.x = ((c.x + t * 1.1 + 400) % 800) - 400
    mist.forEach((m, i) => { m.s.position.x = m.x + Math.sin(t * 0.05 + i) * 7 })
    for (const { s, at } of smoke) {
      const p = (at + t * 0.055) % 1
      s.position.set(chimneyTop[0] + p * p * 4.4 + Math.sin(p * 9 + at * 8) * 0.22 * p, chimneyTop[1] + p * 5.4, chimneyTop[2])
      s.scale.setScalar(0.5 + p * 2.5)
      s.material.color.copy(smokeTint)
      s.material.opacity = now.smoke * Math.sin(p * Math.PI) ** 0.7 * 0.5
    }
    for (const { m, a, far, high, fast } of birds) {
      const w = a + t * fast
      m.position.set(20 + Math.cos(w) * far * 1.5, high + Math.sin(w * 2.3) * 1.2, -24 + Math.sin(w) * far)
      m.rotation.set(0, -w, Math.sin(w * 1.7) * 0.25)
      m.scale.y = 1
      m.scale.x = (0.55 + 0.25 * Math.abs(Math.sin(t * 5 + a * 9))) * 0.9
    }
  }

  /** Frames a stop. The subject is moved clear of the words: right on a wide screen, up on a tall one. */
  function frame(stop: Stop, w: number, h: number, at: number) {
    const tall = w / h < 0.9
    camera.position.set(...stop.from)
    camera.lookAt(...stop.to)
    camera.aspect = w / h
    const away = camera.position.distanceTo(new Vector3(...stop.to))
    const share = tall ? 1 : 0.7, across = tall ? mix(stop.span, 26, 0.55) : stop.span
    const wide = 2 * Math.atan((across / share / 2 / away) / camera.aspect)
    camera.fov = clamp((wide * 180) / Math.PI, 14, tall ? 66 : 52)
    // The opening keeps the sky clear for the name; later scenes keep the bottom clear for the timetable.
    const opening = 1 - clamp(at), x = tall ? 0 : -0.13 * w, y = tall ? mix(0.17, -0.2, opening) * h : mix(0, -0.2, opening) * h
    camera.setViewOffset(w, h, x, y, w, h)
    camera.updateProjectionMatrix()
  }
  function draw(at: number, t: number, w: number, h: number) {
    setHour(at)
    drift(t)
    frame(stopAt(at), w, h, at)
    ;(stars.material as ShaderMaterial).uniforms.ratio.value = renderer.getPixelRatio()
    renderer.render(scene, camera)
  }
  return { scene, camera, sun, hemi, station, land, materials, setHour, drift, draw }
}

export async function openWorld(host: HTMLElement, options: Options): Promise<World> {
  const renderer = new WebGLRenderer({ antialias: true, failIfMajorPerformanceCaveat: true, powerPreference: 'high-performance' })
  const canvas = renderer.domElement
  let ratio = Math.min(devicePixelRatio, options.light ? 1.75 : 2), w = 1, h = 1
  let goal = 0, at = 0, time = 0, last = 0, frames = 0, slow = 0, playing = true, seen = true, waiting = 0, gone = false
  canvas.setAttribute('aria-hidden', 'true')
  const world = await makeWorld(renderer, options)

  const size = () => {
    w = host.clientWidth; h = host.clientHeight
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    wake()
  }
  const wake = () => { if (!waiting && seen && !gone && !document.hidden) { last = 0; waiting = requestAnimationFrame(tick) } }
  function tick(ms: number) {
    waiting = 0
    if (gone || !seen || document.hidden) return
    const dt = last ? Math.min(0.1, (ms - last) / 1000) : 0.016
    // Judge speed on settled frames only, and lower the resolution before giving up on 3D.
    if (last && ++frames > 20) {
      slow = mix(slow, ms - last, 0.06)
      if (slow > 42 && frames > 70) {
        if (ratio <= 1) { options.onSlow(); return }
        ratio = Math.max(1, ratio * 0.72); frames = 0; slow = 0
        size()
      }
    }
    last = ms
    if (playing) time += dt
    at += (goal - at) * (1 - Math.exp(-dt * 5.5))
    if (Math.abs(goal - at) < 0.0004) at = goal
    world.draw(at, time, w, h)
    if (playing || at !== goal) waiting = requestAnimationFrame(tick)
  }
  const looking = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake() })
  const sized = new ResizeObserver(size)
  const dispose = () => {
    gone = true
    cancelAnimationFrame(waiting)
    looking.disconnect(); sized.disconnect()
    document.removeEventListener('visibilitychange', wake)
    renderer.dispose()
    canvas.remove()
  }
  canvas.addEventListener('webglcontextlost', () => options.onSlow())
  document.addEventListener('visibilitychange', wake)
  // Compiled before the first frame is asked for, or that frame would stop the page while it waits.
  world.setHour(0)
  await renderer.compileAsync(world.scene, world.camera)
  host.append(canvas)
  looking.observe(host)
  sized.observe(host)
  requestAnimationFrame(() => requestAnimationFrame(() => { if (!gone) options.onReady() }))

  return {
    go(hour) { goal = hour; if (!frames) at = hour; wake() },
    play(on) { playing = on; wake() },
    dispose,
  }
}

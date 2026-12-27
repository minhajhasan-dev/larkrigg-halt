import '@fontsource-variable/cabin'
import { OrthographicCamera, WebGLRenderer } from 'three'
import { makeWorld } from '../../src/scene/world'
import { drawRoom } from './interiors'

/** Called by render.mjs. Each function returns a finished picture as a data address. */
const open = async (w: number, h: number) => {
  await document.fonts.load('700 40px "Cabin Variable"')
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(w, h)
  document.body.replaceChildren(renderer.domElement)
  return renderer
}
let kept: { w: number; h: number; renderer: WebGLRenderer; world: Awaited<ReturnType<typeof makeWorld>> } | undefined
async function world(w: number, h: number) {
  if (kept) { kept.renderer.setSize(w, h); return kept }
  const renderer = await open(w, h)
  return (kept = { w, h, renderer, world: await makeWorld(renderer, { name: 'Larkrigg Halt', light: false }) })
}
Object.assign(window, {
  async hour(at: number, w: number, h: number) {
    const { renderer, world: it } = await world(w, h)
    it.draw(at, 14, w, h)
    return renderer.domElement.toDataURL('image/png')
  },
  async room(name: string, w: number, h: number) {
    const { renderer, world: it } = await world(w, h)
    return drawRoom(name, renderer, it, w, h)
  },
  /** The station alone, seen square-on, with nothing behind it. */
  async elevation(at: number, w: number, h: number) {
    const { renderer, world: it } = await world(w, h)
    it.setHour(at); it.drift(14)
    const shown = it.scene.children.map((c) => c.visible)
    it.scene.children.forEach((c) => { if (c !== it.station && !('isLight' in c)) c.visible = false })
    const half = 30, c = new OrthographicCamera(-half, half, (2 * half * h) / w - 0.1, -0.1, 1, 700), fog = it.scene.fog
    c.position.set(3.7, 0, 90)
    it.scene.fog = null
    renderer.setClearColor(0, 0)
    renderer.render(it.scene, c)
    it.scene.fog = fog
    it.scene.children.forEach((c, i) => { c.visible = shown[i] })
    return renderer.domElement.toDataURL('image/png')
  },
})

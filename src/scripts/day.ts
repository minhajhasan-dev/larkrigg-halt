import type { World } from '../scene/world'

/*
 * Runs the day on the home page. Scrolling moves the clock and the picture together.
 * The page is complete without 3D: the stills are drawn from the same model, and the model replaces them when it's ready.
 */
const day = document.querySelector<HTMLElement>('.day')!
const scene = day.querySelector<HTMLElement>('.scene')!
const stops = [...day.querySelectorAll<HTMLElement>('[data-stop]')]
const stills = [...day.querySelectorAll<HTMLElement>('.still')]
const links = [...day.querySelectorAll<HTMLAnchorElement>('.line a')]
const [hour, minute] = ['hour', 'minute'].map((h) => day.querySelector<SVGElement>(`[data-hand=${h}]`)!)
const readout = day.querySelector<HTMLElement>('[data-now]')!
const motion = day.querySelector<HTMLButtonElement>('[data-motion]')!
const minutes = day.dataset.minutes!.split(',').map(Number), alts: string[] = JSON.parse(scene.dataset.alts!)
const twelve = 'twelve' in day.dataset
const calm = matchMedia('(prefers-reduced-motion: reduce)')

let world: World | undefined, current = 0, stalled = false

/** How far through the day the page is: 0 at first light, 4 at night. Each hour holds still while its words are on screen. */
function progress() {
  const line = innerHeight * 0.5
  const at = stops.map((s, i) => { const r = s.getBoundingClientRect(); return (i ? r.top + r.height * (innerWidth < 1024 ? 0.72 : 0.5) : r.top + innerHeight * 0.5) - line })
  const next = at.findIndex((v) => v > 0)
  if (next === 0) return 0
  if (next < 0) return stops.length - 1
  const t = -at[next - 1] / (at[next] - at[next - 1]), hold = 0.16
  return next - 1 + Math.min(1, Math.max(0, (t - hold) / (1 - hold * 2)))
}
const write = (m: number) => {
  const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0')
  return twelve ? `${h % 12 || 12}:${mm} ${h < 12 ? 'am' : 'pm'}` : `${String(h).padStart(2, '0')}:${mm}`
}
/** Fetches a still the first time it is needed. */
function fetchStill(i: number) {
  stills[i]?.querySelectorAll<HTMLSourceElement>('[data-srcset]').forEach((s) => { s.srcset = s.dataset.srcset!; s.removeAttribute('data-srcset') })
}
/** Swaps to an hour's picture once it has arrived, so a slow connection keeps the last one instead of a gap. */
async function showStill(i: number) {
  fetchStill(i)
  const img = stills[i].querySelector('img')!
  while (!img.complete || img.naturalWidth < 2) await new Promise((ok) => img.addEventListener('load', ok, { once: true })) // it starts as a 1px blank
  if (i !== current || stills[i].classList.contains('on')) return
  stills.forEach((s, n) => s.classList.toggle('on', n === i))
}
function update() {
  queued = false
  const at = progress(), i = Math.min(minutes.length - 2, Math.floor(at)), near = Math.round(at)
  const m = Math.round((minutes[i] + (minutes[i + 1] - minutes[i]) * (at - i)) / 5) * 5
  hour.style.transform = `rotate(${m / 2}deg)`
  minute.style.transform = `rotate(${m * 6}deg)`
  readout.textContent = write(m)
  world?.go(at)
  if (!world && stalled) fetchStill(near + 1)
  if (near === current) return
  links[current].removeAttribute('aria-current')
  links[near].setAttribute('aria-current', 'true')
  scene.setAttribute('aria-label', alts[near])
  day.dataset.hour = String(near)
  current = near
  if (!world) void showStill(near)
}
let queued = false
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update) } }
addEventListener('scroll', queue, { passive: true })
addEventListener('resize', queue)
update()

function stopWorld() {
  stalled = true
  day.classList.remove('live')
  motion.classList.replace('flex', 'hidden')
  world?.dispose()
  world = undefined
  void showStill(current)
  queue()
}
async function startWorld() {
  try {
    await document.fonts.load('700 40px "Cabin Variable"') // for the sign on the platform
    const { openWorld } = await import('../scene/world')
    const opened = await openWorld(scene, {
      name: day.dataset.name!, light: innerWidth < 900 || (navigator.hardwareConcurrency ?? 8) < 6,
      onReady: () => { day.classList.add('live'); motion.classList.replace('hidden', 'flex') },
      onSlow: stopWorld,
    })
    if (stalled) return opened.dispose()
    world = opened
    world.go(progress())
  } catch {
    stopWorld() // no WebGL, or too slow for it
  }
}
let playing = true
motion.addEventListener('click', () => {
  playing = !playing
  world?.play(playing)
  motion.setAttribute('aria-label', playing ? 'Pause movement' : 'Play movement')
  motion.querySelector('.pause')!.classList.toggle('hidden', !playing)
  motion.querySelector('.go')!.classList.toggle('hidden', playing)
})

const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
if (calm.matches || saving) stalled = true
else {
  const begin = () => ('requestIdleCallback' in window ? requestIdleCallback(() => void startWorld(), { timeout: 1500 }) : setTimeout(startWorld, 300))
  if (document.readyState === 'complete') begin()
  else addEventListener('load', begin, { once: true })
}
calm.addEventListener('change', () => { if (calm.matches) stopWorld() })

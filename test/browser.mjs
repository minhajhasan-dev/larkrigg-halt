/*
 * Uses the built site the way a visitor would: `npm run preview` in one terminal, then `npm run test:browser`.
 * Pass another address to check that instead: `npm run test:browser -- https://…`.
 */
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import puppeteer from 'puppeteer-core'

const base = (process.argv[2] ?? 'http://localhost:4321').replace(/\/$/, '')
const axe = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const executablePath = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const open = (args) => puppeteer.launch({ executablePath, headless: true, protocolTimeout: 30000, args })
const browser = await open(['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
const flat = await open(['--disable-gpu', '--disable-3d-apis'])
const phone = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, desk = { width: 1440, height: 900 }
const rest = (ms) => new Promise((ok) => setTimeout(ok, ms))
let failed = 0
const is = (what, ok, detail = '') => { if (!ok) failed++; console.log(ok ? '  ok ' : 'FAIL ', what, ok ? '' : detail) }

async function visit(path, { view = desk, on = browser, calm = false } = {}) {
  const page = await (await on.createBrowserContext()).newPage()
  page.problems = []
  page.on('pageerror', (e) => page.problems.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && page.problems.push(m.text()))
  await page.setViewport(view)
  if (calm) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.goto(base + path, { waitUntil: 'load' })
  return page
}
const live = (page) => page.waitForSelector('.day.live', { timeout: 15000 }).then(() => true, () => false)
const text = (page, q) => page.$eval(q, (e) => e.textContent.trim())

const checks = {
  async form() {
    const p = await visit('/enquire?room=carriage')
    is('a room from the address is chosen', (await p.$eval('#room', (e) => e.value)) === 'carriage')
    await p.click('[data-form] .arm')
    is('an empty form is refused', /4 answers need/.test(await text(p, '[data-summary]')), await text(p, '[data-summary]'))
    is('and the first mistake gets focus', (await p.evaluate(() => document.activeElement.id)) === 'arrive')
    const soon = await p.$eval('#arrive', (e) => { const d = new Date(e.min + 'T12:00Z'); d.setUTCDate(d.getUTCDate() + 20); return d.toISOString().slice(0, 10) })
    await p.$eval('#arrive', (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })) }, soon)
    is('choosing arrival suggests leaving', (await p.$eval('#leave', (e) => e.value)) > soon)
    await p.type('#name', '<b>Ada</b> Lovelace'); await p.type('#email', 'ada@example.com')
    const wa = new URL(await p.$eval('[data-whatsapp]', (e) => e.href))
    is('WhatsApp message carries room and name, with no number', wa.host === 'wa.me' && wa.pathname === '/' && /The Carriage/.test(wa.searchParams.get('text')) && /Ada/.test(wa.searchParams.get('text')), wa.href)
    const sent = []; p.on('request', (r) => sent.push(r.url()))
    await p.click('[data-form] .arm'); await rest(300)
    is('a good form is thanked, as text and not HTML', (await text(p, '[data-thanks]')).includes('<b>Ada</b>'))
    is('focus moves to the thanks', await p.evaluate(() => document.activeElement.hasAttribute('data-thanks')))
    is('it says nothing was sent, and nothing was', /Nothing was sent or stored/.test(await text(p, '[data-asked]')) && !sent.length, sent.join())
    is('nothing is stored', await p.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length === 0))
    is('no errors on the enquiry page', !p.problems.length, p.problems.join())
  },
  async guide() {
    const p = await visit('/guide'), shown = () => p.$$eval('.line-list li', (l) => l.filter((e) => e.checkVisibility()).length)
    const all = await shown()
    await p.focus('.pick input'); await p.keyboard.press('ArrowRight'); await rest(100)
    const some = await shown()
    is('the filter works from the keyboard', some > 0 && some < all, `${all} → ${some}`)
    is('and says how many are left', (await text(p, '[data-count]')).startsWith(String(some)))
  },
  async day() {
    const p = await visit('/')
    is('3D starts', await live(p))
    is('the canvas matches its box', await p.$eval('canvas', (c) => c.width >= c.clientWidth && c.height >= c.clientHeight && c.clientHeight > 500))
    await p.click('.line li:nth-child(4) a'); await rest(3000)
    is('a click on 18:30 moves the clock there', (await text(p, '[data-now]')) === '18:30', await text(p, '[data-now]'))
    is('the picture is described', /fire|dusk|sunset|evening|lamp/i.test(await p.$eval('.scene', (e) => e.getAttribute('aria-label'))))
    await p.click('[data-motion]')
    is('movement can be paused', (await p.$eval('[data-motion]', (e) => e.getAttribute('aria-label'))) === 'Play movement')
    is('no errors on the home page', !p.problems.length, p.problems.join())
  },
  async clock() {
    const p = await visit('/', { view: phone, calm: true })
    const covered = await p.evaluate(async () => {
      const panel = document.querySelector('.line .panel'), card = document.querySelector('#breakfast .leaf'), out = []
      let met = 0
      for (let y = 0; y < 2600; y += 40) {
        scrollTo({ top: y, behavior: 'instant' }); await new Promise(requestAnimationFrame)
        const a = panel.getBoundingClientRect(), b = card.getBoundingClientRect()
        if (b.top > a.bottom || b.bottom < a.top) continue
        met++
        if (!panel.contains(document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2))) out.push(y)
      }
      return { met, out }
    })
    is('cards pass under the clock on a phone', covered.met > 3 && !covered.out.length, JSON.stringify(covered))
  },
  async slow() {
    const p = await visit('/', { view: phone, calm: true }), on = () => p.$eval('.still.on img', (i) => [i.currentSrc.match(/(\w+)-tall/)?.[1], i.naturalWidth > 2].join())
    let release; const held = new Promise((ok) => (release = ok))
    await p.setRequestInterception(true)
    p.on('request', async (r) => { if (/fire-tall/.test(r.url())) await held; r.continue().catch(() => {}) })
    await p.evaluate(() => document.getElementById('fire').scrollIntoView({ block: 'center', behavior: 'instant' })); await rest(800)
    const before = await on(); release(); await rest(800)
    is('a slow picture leaves the last one up until it arrives', /true/.test(before) && !/fire/.test(before) && (await on()) === 'fire,true', `${before} → ${await on()}`)
  },
  async keyboard() {
    const p = await visit('/'), seen = []
    await live(p)
    for (let i = 0; i < 16; i++) {
      await p.keyboard.press('Tab')
      seen.push(await p.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return { name: (e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 24), ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 } }))
    }
    is('Tab starts at the skip link and focus always shows', /skip/i.test(seen[0].name) && seen.every((s) => s.ring), JSON.stringify(seen))
  },
  async stills() {
    for (const [what, options] of [['reduced motion', { calm: true }], ['no 3D support', { on: flat }]]) for (const view of [desk, phone]) {
      const p = await visit('/', { ...options, view })
      await rest(2500)
      await p.evaluate(() => document.getElementById('fire').scrollIntoView({ block: 'center', behavior: 'instant' }))
      await p.waitForFunction(() => /fire/.test(document.querySelector('.still.on img').currentSrc), { timeout: 15000 }).catch(() => {})
      const at = await p.evaluate(() => { const i = document.querySelector('.still.on img'); return { canvas: !!document.querySelector('.scene canvas'), src: i.currentSrc, ok: i.complete && i.naturalWidth > 300, hour: document.querySelector('.day').dataset.hour } })
      is(`${what} at ${view.width}px shows a still for the hour`, !at.canvas && at.ok && /fire/.test(at.src), JSON.stringify(at))
      is('  without errors', !p.problems.filter((x) => !/WebGL/.test(x)).length, p.problems.join())
    }
  },
}
for (const path of ['/', '/rooms', '/guide', '/enquire', '/privacy', '/not-a-page']) for (const view of [phone, desk]) checks[`axe ${path} ${view.width}`] = async () => {
  const p = await visit(path, { view, calm: true })
  await p.evaluate(axe)
  const found = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target + ' ' + (n.any[0]?.message ?? '')).slice(0, 3).join(' | ')}`))
  is(`accessibility of ${path} at ${view.width}px`, !found.length, '\n      ' + found.join('\n      '))
  is('  no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))
}
// The 3D ones share the graphics card, so they take turns. The rest run side by side.
const { day, keyboard, ...others } = checks
const run = (name, fn) => fn().catch((e) => is(name, false, e.message))
await Promise.all([run('day', day).then(() => run('keyboard', keyboard)), ...Object.entries(others).map(([n, f]) => run(n, f))])
await Promise.all([browser.close(), flat.close()])
console.log(failed ? `\n${failed} failed` : '\nAll good')
process.exitCode = failed ? 1 : 0

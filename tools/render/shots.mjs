/* Screenshots and checks of the built site: node tools/render/shots.mjs http://localhost:4321 [page …]. Writes to tools/render/out. */
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'
const [base, ...only] = process.argv.slice(2), out = fileURLToPath(new URL('out/', import.meta.url)), pages = only.length ? only : ['/', '/rooms', '/guide', '/enquire', '/privacy', '/nope']
const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const rest = (ms) => new Promise((r) => setTimeout(r, ms))
for (const [w, h] of [[375, 812], [1440, 900]]) await Promise.all(pages.map(async (path) => {
  const p = await (await b.createBrowserContext()).newPage(), name = (path.replace(/\W/g, '') || 'home') + '-' + w, bad = []
  p.on('console', (m) => ['error', 'warn'].includes(m.type()) && bad.push(m.text().slice(0, 200))); p.on('pageerror', (e) => bad.push(String(e)))
  await p.setViewport({ width: w, height: h, isMobile: w < 500, hasTouch: w < 500, deviceScaleFactor: w < 500 ? 2 : 1 })
  await p.goto(base + path, { waitUntil: 'load' })
  if (path === '/') {
    await p.waitForSelector('.day.live', { timeout: 15000 }).catch(() => bad.push('3D did not start'))
    await p.bringToFront(); await rest(1500)
    await p.screenshot({ path: `${out}${name}-0.png` })
    for (const [i, id] of ['breakfast', 'walk', 'fire', 'night'].entries()) {
      await p.evaluate((id, w) => { const e = document.getElementById(id), r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height * (w < 1024 ? 0.74 : 0.52) - innerHeight * 0.5, behavior: 'instant' }) }, id, w)
      await rest(1700); await p.screenshot({ path: `${out}${name}-${i + 1}.png` })
    }
    const top = await p.evaluate(() => { const r = document.querySelector('.day').getBoundingClientRect(); return scrollY + r.bottom }), end = await p.evaluate(() => document.documentElement.scrollHeight)
    for (let y = top, i = 0; y < end; y += h, i++) { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await rest(350); await p.screenshot({ path: `${out}${name}-after${i}.png` }) }
  } else { await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)) } scrollTo({ top: 0, behavior: 'instant' }) }); await rest(300); await p.screenshot({ path: `${out}${name}.png`, fullPage: true }) }
  console.log(name, 'overflow', await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), bad.length ? bad : 'clean')
}))
await b.close()

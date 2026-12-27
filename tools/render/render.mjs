/*
 * Renders the still pictures from the 3D model: `npm run render`, or `npm run render -- hours` for one set.
 * Uses the copy of Chrome on this computer. Set CHROME_PATH if it is somewhere unusual.
 */
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'
import sharp from 'sharp'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('.', import.meta.url)), draft = process.argv.includes('--draft')
const out = draft ? root + 'out/' : fileURLToPath(new URL('../../src/assets/renders/', import.meta.url))
const want = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const scale = draft ? 0.5 : 1
const names = ['dawn', 'breakfast', 'walk', 'fire', 'night']
const jobs = {
  hours: names.flatMap((n, i) => [[`${n}-wide`, 'hour', i, 2560, 1440], [`${n}-tall`, 'hour', i, 1170, 2200]]),
  rooms: ['signal-box', 'stationmaster', 'booking-office', 'carriage'].map((n) => [n, 'room', n, 2000, 1500]),
  elevation: [['elevation', 'elevation', 3, 3400, 780]],
}
await mkdir(out, { recursive: true })
const server = await createServer({ root, configFile: false, logLevel: 'error', server: { port: 5199, fs: { allow: [fileURLToPath(new URL('../../', import.meta.url))] } } })
await server.listen()
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage()
page.on('console', (m) => m.type() !== 'debug' && console.log('page:', m.text()))
page.on('pageerror', (e) => console.log('page error:', e.message))
await page.goto('http://localhost:5199/')
await page.waitForFunction(() => 'hour' in window, { timeout: 20000 })
for (const [set, list] of Object.entries(jobs)) {
  if (want.length && !want.includes(set)) continue
  for (const [name, fn, arg, w, h] of list) {
    const data = await page.evaluate((fn, ...a) => window[fn](...a), fn, arg, w * scale, h * scale)
    await sharp(Buffer.from(data.split(',')[1], 'base64')).webp({ quality: draft ? 80 : 92 }).toFile(`${out}${name}.webp`)
    console.log(name)
  }
}
await browser.close()
await server.close()

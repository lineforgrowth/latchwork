// Drives headless Chrome so stills come from the same renderer as the viewer.
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
import { rolldown } from 'rolldown'
import { serve } from './serve.mjs'
const chrome = process.env.CHROME ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p))
export async function openCamera(lanes = 3) {
  fs.mkdirSync('.work', { recursive: true })
  const b = await rolldown({ input: 'viewer/still.js', platform: 'browser', onwarn: (w) => { throw new Error(w.message) } })
  await b.write({ file: '.work/still.js', format: 'iife' })
  await b.close()
  fs.writeFileSync('.work/still.html', '<!doctype html><canvas></canvas><script src="still.js"></script>')
  const server = await serve('.'), browser = await puppeteer.launch({ executablePath: chrome, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
  const url = `http://127.0.0.1:${server.address().port}/.work/still.html`
  const open = async () => {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.error('page:', e.message))
    await page.goto(url)
    await page.waitForFunction('window.ready', { timeout: 8000 })
    return page
  }
  const close = async () => { await browser.close(); server.close() }
  const pages = await Promise.all(Array.from({ length: lanes }, open)).catch(async (e) => { await close(); throw e })
  const one = async (page, o) => Buffer.from((await page.evaluate((x) => window.shoot(x), { ...o, file: `/library/${o.id}.glb` })).split(',')[1], 'base64')
  return {
    close,
    cover: async (objects) => Buffer.from((await pages[0].evaluate((o) => window.cover(o), objects)).split(',')[1], 'base64'),
    async filmAll(list) {
      return Promise.all(list.map(async (o, i) => (await pages[i % pages.length].evaluate((x) => window.film(x), { ...o, file: `/library/${o.id}.glb` })).map((d) => Buffer.from(d.split(',')[1], 'base64'))))
    },
    // Films each shot on one page and hands every frame to `save` as it arrives.
    async filmShots(list, save) {
      const queue = list.map((o, i) => [o, i])
      await Promise.all(pages.map(async (page) => {
        while (queue.length) {
          const [o, i] = queue.shift()
          await page.evaluate((x) => window.openShot(x), o)
          for (let f = 0; f < o.frames; f += 20) {
            const got = await page.evaluate((a, b) => window.shotFrames(a, b), f, Math.min(o.frames, f + 20))
            got.forEach((d, n) => save(i, f + n, Buffer.from(d.split(',')[1], 'base64')))
          }
          // The finale relights the stage, so its page takes no more shots.
          if (o.finale) return
        }
      }))
    },
    // Shares the shots between pages and returns them in order.
    async shootAll(list) {
      const out = []
      let next = 0
      await Promise.all(pages.map(async (page) => { while (next < list.length) { const i = next++; out[i] = await one(page, list[i]) } }))
      return out
    }
  }
}

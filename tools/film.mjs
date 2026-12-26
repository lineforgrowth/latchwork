// Records the README animation: six objects side by side, each looping through its own states.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import sharp from 'sharp'
import { openCamera } from './camera.mjs'
const { objects } = JSON.parse(fs.readFileSync('library/catalog.json', 'utf8')), W = 290, H = 232, fps = 20, seconds = 6
const plan = { chest: [['open', 0.9], ['close', 0.9]], vault: [['open', 0.6], ['close', 0.2]], lever: [['pull', 0.7], ['push', 0.7], ['stuck', 0.8]], blast_door: [['open', 0.6], ['close', 0.5], ['denied', 0.6]], padlock: [['unlock', 1], ['lock', 1.4]], scissor_lift: [['raise', 0.4], ['lower', 0.2]] }
const cam = await openCamera(6)
const reels = await cam.filmAll(Object.entries(plan).map(([id, p]) => { const o = objects.find((x) => x.id === id); return { id, view: o.view, bounds: o.bounds, w: W * 2, h: H * 2, fps, plan: p } })).finally(cam.close)
fs.rmSync('.work/film', { recursive: true, force: true })
fs.mkdirSync('.work/film', { recursive: true })
await Promise.all(Array.from({ length: seconds * fps }, async (_, f) => {
  const cells = await Promise.all(reels.map((r) => sharp(r[f % r.length]).resize(W, H).toBuffer()))
  await sharp({ create: { width: W * 3, height: H * 2, channels: 3, background: '#7d9e90' } }).composite(cells.map((input, i) => ({ input, left: (i % 3) * W, top: Math.floor(i / 3) * H }))).png().toFile(`.work/film/${String(f).padStart(3, '0')}.png`)
}))
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', '.work/film/%03d.png', '-filter_complex', 'split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', 'viewer/demo.gif'])
console.log(`viewer/demo.gif ${(fs.statSync('viewer/demo.gif').size / 1e6).toFixed(1)} MB`, reels.map((r) => (r.length / fps).toFixed(1)).join(' '))

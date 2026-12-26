// Contact sheet for review: node tools/sheet.mjs chest vault lever
import sharp from 'sharp'
import fs from 'node:fs'
import { openCamera } from './camera.mjs'
const { objects } = JSON.parse(fs.readFileSync('library/catalog.json'))
const args = process.argv.slice(2), out = process.env.OUT ?? '.work/sheet.jpg', W = Number(process.env.W ?? 480), H = Math.round(W * 0.8)
const jobs = []
let cols = 4
for (const a of args) {
  const [id, ...rest] = a.split('@'), o = objects.find((x) => x.id === id)
  const list = rest.length ? rest.map((r) => { const [clip, t] = r.split(':'); return { clip, time: Number(t) } }) : [{}, ...o.clips.slice(0, 1).flatMap((c) => [0.45, 1].map((f) => ({ clip: c.id, time: c.duration * f }))), { clip: o.clips.find((c) => c.to !== o.clips[0].to && c.from !== o.clips[0].from)?.id ?? o.clips[1].id, time: 9 }]
  cols = Math.max(list.length, 1)
  for (const s of list) jobs.push({ id, view: o.view, bounds: o.bounds, w: W, h: H, zoom: Number(process.env.ZOOM ?? 1), ...s })
}
const cam = await openCamera(), shots = await cam.shootAll(jobs).finally(cam.close)
await sharp({ create: { width: cols * W, height: Math.ceil(shots.length / cols) * H, channels: 3, background: '#000' } })
  .composite(shots.map((input, i) => ({ input, left: (i % cols) * W, top: Math.floor(i / cols) * H }))).jpeg({ quality: 88 }).toFile(out)
console.log(out)

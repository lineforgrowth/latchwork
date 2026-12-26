// Films viewer/trailer.mp4 from the shipped GLB files and mixes its sound from the catalog's events.
// The caption changes state on a clip's last event, when the part lands, not after its final wobble.
// STILLS=1 draws one frame per shot into .work/trailer.jpg. SOUND=1 only remixes the sound.
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import sharp from 'sharp'
import { openCamera } from './camera.mjs'
const { objects } = JSON.parse(fs.readFileSync('library/catalog.json', 'utf8')), fps = 60, W = 1920, H = 1080, RATE = 48000
// Each plan entry is [clip, seconds into the shot, seconds into the clip].
const shots = [
  { id: 'vault', seconds: 2.5, plan: [['unlock', 0, 0.5]], zoom: [1.1, 1.3], yaw: [36, 26], title: true },
  { id: 'vault', seconds: 2.9, plan: [['open', 0, 1.9]], zoom: [1.12, 1.12], yaw: [26, 18] },
  { id: 'knife_switch', seconds: 1.4, plan: [['throw', 0.1, 0]], zoom: [1.12, 1.18], yaw: [36, 30] },
  { id: 'guarded_button', seconds: 1.95, plan: [['lift', 0.05, 0], ['press', 0.65, 0]], zoom: [1.02, 1.08], yaw: [22, 30] },
  { id: 'lever', seconds: 1.85, plan: [['pull', 0, 0]], zoom: [1.12, 1.2], yaw: [34, 26] },
  { id: 'chest', seconds: 2.65, plan: [['open', 0, 0.35]], zoom: [1, 1.07], yaw: [40, 26] },
  { id: 'padlock', seconds: 2.1, plan: [['unlock', 0, 0.4]], zoom: [1.2, 1.3], yaw: [20, 30] },
  { id: 'combination_lock', seconds: 2.6, plan: [['enter', 0, 1]], zoom: [1.14, 1.08], yaw: [14, 24] },
  { id: 'portcullis', seconds: 1.65, plan: [['drop', 0.1, 0]], zoom: [1.1, 1.18], yaw: [34, 28] },
  { id: 'scissor_lift', seconds: 2.8, plan: [['raise', 0, 0.9]], zoom: [1.18, 1.1], yaw: [22, 34] },
  { id: 'gear_engine', seconds: 1.8, plan: [['run', 0, 0]], zoom: [1.12, 1.24], yaw: [30, 16] },
  { id: 'blast_door', seconds: 1.6, plan: [['emergency', 0.12, 0]], zoom: [1.06, 1.12], yaw: [14, 20] },
  { finale: true, seconds: 3.6 }
]
let start = 0
const list = shots.map((s) => {
  const o = objects.find((x) => x.id === s.id), at = start
  start += Math.round(s.seconds * fps) / fps
  const base = { ...s, start: at, frames: Math.round(s.seconds * fps), fps, w: W, h: H }
  if (s.finale) return { ...base, objects }
  return { ...base, file: `/library/${o.file}`, bounds: o.bounds, name: o.name, pitch: o.view.pitch, lift: o.view.lift ?? 0.47, plan: s.plan.map(([id, a, b]) => { const c = o.clips.find((x) => x.id === id); return { clip: id, at: a, start: b, duration: c.duration, loop: c.loop, from: c.from, to: c.to, events: c.events, lands: c.events.at(-1).time } }) }
})

function readSound(name) {
  const b = fs.readFileSync(`library/sounds/${name}.wav`)
  let at = 12, rate, channels, bits
  for (;;) {
    const id = b.toString('ascii', at, at + 4), n = b.readUInt32LE(at + 4)
    if (id === 'fmt ') { channels = b.readUInt16LE(at + 10); rate = b.readUInt32LE(at + 12); bits = b.readUInt16LE(at + 22) }
    if (id === 'data') {
      if (bits !== 16) throw new Error(`${name}.wav is ${bits} bit`)
      return { rate, v: Float32Array.from({ length: Math.floor(n / 2 / channels) }, (_, i) => b.readInt16LE(at + 8 + i * 2 * channels) / 32768) }
    }
    at += 8 + n + (n & 1)
  }
}
function mix() {
  const out = new Float32Array(Math.ceil(start * RATE)), cues = []
  for (const s of list) {
    if (s.finale) { cues.push([s.start + 0.25, 'latch', 0.9, start]); continue }
    s.plan.forEach((p, i) => {
      const until = s.plan[i + 1]?.at ?? s.seconds
      for (let turn = 0; turn < (p.loop ? 4 : 1); turn++) for (const e of p.events) {
        const t = p.at + e.time + turn * p.duration - p.start
        if (e.sound && t >= 0 && t < until) cues.push([s.start + t, e.sound, e.gain, s.start + s.seconds])
      }
    })
  }
  for (const [t, name, gain, cut] of cues) {
    const { rate, v } = readSound(name), from = Math.round(t * RATE)
    for (let i = 0; from + i < out.length; i++) {
      const x = (i * rate) / RATE, n = Math.floor(x)
      if (n + 1 >= v.length) break
      // Long sounds fade out just after the picture cuts away.
      const over = (from + i) / RATE - cut, fade = over < 0 ? 1 : Math.max(0, 1 - over / 0.35)
      if (!fade) break
      out[from + i] += (v[n] + (v[n + 1] - v[n]) * (x - n)) * gain * fade * 0.7
    }
  }
  fs.writeFileSync('.work/trailer.f32', Buffer.from(out.buffer))
  return cues
}
fs.mkdirSync('.work', { recursive: true })
const frames = '.work/trailer'
if (!process.env.SOUND) {
  if (!process.env.STILLS) { fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true }) }
  const cam = await openCamera(4), stills = []
  try {
    if (process.env.STILLS) {
      const half = list.map((s) => ({ ...s, w: 960, h: 540, fps: 1 / (s.seconds * 0.93), frames: 2 }))
      await cam.filmShots(half, (i, f, b) => { if (f === 1) stills[i] = b })
      const cells = await Promise.all(stills.map((b) => sharp(b).resize(640, 360).toBuffer()))
      await sharp({ create: { width: 1920, height: Math.ceil(cells.length / 3) * 360, channels: 3, background: '#000' } }).composite(cells.map((input, i) => ({ input, left: (i % 3) * 640, top: Math.floor(i / 3) * 360 }))).jpeg().toFile('.work/trailer.jpg')
    } else await cam.filmShots(list, (i, f, b) => fs.writeFileSync(`${frames}/${String(Math.round(list[i].start * fps) + f).padStart(5, '0')}.jpg`, b))
  } finally { await cam.close() }
}
if (!process.env.STILLS) {
  const cues = mix(), sound = ['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '.work/trailer.f32']
  // Measure first, then apply one fixed gain so quiet moments stay quiet.
  const heard = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...sound, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr
  const gain = -16 - Number(heard.slice(heard.lastIndexOf('Integrated')).match(/I:\s+(-?[\d.]+) LUFS/)[1])
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', `${frames}/%05d.jpg`, ...sound,
    '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.8:level=false:release=80,afade=t=out:st=${start - 0.4}:d=0.4`, '-ar', String(RATE), '-ac', '2', '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', 'viewer/trailer.mp4'])
  console.log(`viewer/trailer.mp4 ${start.toFixed(1)} s, ${cues.length} sounds, ${(fs.statSync('viewer/trailer.mp4').size / 1e6).toFixed(1)} MB`)
}

// Synthesizes the sound set. Struck objects are banks of decaying partials with a short noise burst;
// sliding objects are filtered noise shaped by a friction envelope. Nothing here is sampled.
import fs from 'node:fs'
const SR = 44100, TAU = Math.PI * 2
let seed = 1
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647) * 2 - 1
const uni = () => (rnd() + 1) / 2
const make = (sec, fn) => { const b = new Float32Array(Math.ceil(sec * SR)); fn(b); return b }
const add = (b, at, sec, fn) => { const o = Math.floor(at * SR), n = Math.min(b.length - o, Math.floor(sec * SR)); for (let i = 0; i < n; i++) b[o + i] += fn(i / SR, i / (sec * SR)) }
function filter(type, freq, q = 0.8) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  return (x, f = freq) => {
    const w = (TAU * Math.min(f, SR * 0.45)) / SR, a = Math.sin(w) / (2 * q), c = Math.cos(w)
    const [b0, b1, b2] = type === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'high' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [a, 0, -a]
    const y = (b0 * x + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - a) * y2) / (1 + a)
    ;[x2, x1, y2, y1] = [x1, x, y1, y]
    return y
  }
}
// ratios describe the material, base its size, ring how long it sings.
const bodies = {
  metal: [1, 1.51, 2.37, 2.76, 3.93, 5.18, 6.71, 8.02], bar: [1, 2.76, 5.4, 8.93, 13.3], wood: [1, 1.58, 2.24, 2.92, 3.6], stone: [1, 1.34, 1.87, 2.61, 3.2, 4.4], tin: [1, 1.34, 1.62, 2.21, 2.9, 3.4, 4.1, 5.3]
}
function strike(b, at, { body, base, ring, gain = 1, click = 0.4, bright = 0.6, tone = 3500, burst = 0.012 }) {
  bodies[body].forEach((r, i) => {
    const f = base * r * (1 + rnd() * 0.012), a = gain * bright ** i * (0.75 + 0.25 * uni()), d = ring / (1 + i * 0.55), p = uni() * TAU
    if (f < SR * 0.4) add(b, at, Math.min(d * 7, 3), (t) => a * Math.sin(TAU * f * t + p) * Math.exp(-t / d) * Math.min(1, t * 2200))
  })
  const f = filter('band', tone, 0.7)
  add(b, at, burst * 8, (t) => f(rnd()) * click * gain * 3 * Math.exp(-t / burst))
}
const thump = (b, at, f, d, gain) => add(b, at, d * 7, (t) => gain * Math.sin(TAU * (f * t + f * 0.035 * (1 - Math.exp(-t / 0.025)))) * Math.exp(-t / d) * Math.min(1, t * 900))
const scrape = (b, at, sec, { low, high, gain, rough = 30, env = (x) => Math.sin(Math.PI * x) ** 0.6 }) => {
  const h = filter('high', low), l = filter('low', high)
  let g = 0, target = 0, n = 0
  add(b, at, sec, (t, x) => { if (n-- <= 0) { target = 0.35 + uni() * 0.65; n = SR / rough * (0.5 + uni()) } g += (target - g) * 0.004; return l(h(rnd())) * gain * g * env(x) })
}
// Stick and slip: a pulse train whose rate wanders, ringing a pair of resonances.
const creaky = (b, at, sec, { from, to, res, gain, jitter = 0.18 }) => {
  const f = res.map((r) => filter('band', r, 9))
  let phase = 0, wander = 0
  add(b, at, sec, (t, x) => {
    wander += (rnd() * jitter - wander) * 0.0007
    phase += ((from + (to - from) * Math.sin(Math.PI * x)) * (1 + wander * 6)) / SR
    let v = 0
    if (phase >= 1) { phase -= 1; v = 14 * (0.6 + 0.4 * uni()) }
    return f.reduce((s, q) => s + q(v), 0) * gain * Math.sin(Math.PI * x) ** 0.7
  })
}
const tone = (b, at, sec, f, gain, shape = 'sine') => add(b, at, sec, (t, x) => { const p = (f * t) % 1; return gain * (shape === 'sine' ? Math.sin(TAU * p) : 0.6 * Math.tanh(3 * Math.sin(TAU * p))) * Math.min(1, t * 300) * Math.min(1, (sec - t) * 120) })

const sounds = {
  latch: make(0.35, (b) => { strike(b, 0, { body: 'tin', base: 1500, ring: 0.022, gain: 0.5, click: 0.9 }); strike(b, 0.045, { body: 'metal', base: 780, ring: 0.045, gain: 0.8, click: 0.8 }) }),
  click: make(0.16, (b) => { strike(b, 0, { body: 'tin', base: 2300, ring: 0.01, gain: 0.7, click: 1, tone: 4500, burst: 0.004 }); strike(b, 0.022, { body: 'tin', base: 1700, ring: 0.012, gain: 0.5, click: 0.7, burst: 0.004 }) }),
  clank: make(1.2, (b) => { strike(b, 0, { body: 'metal', base: 420, ring: 0.16, bright: 0.8, click: 0.8 }); strike(b, 0.06, { body: 'metal', base: 510, ring: 0.1, gain: 0.35 }) }),
  rattle: make(0.55, (b) => { [0, 0.05, 0.085, 0.15, 0.19].forEach((t, i) => strike(b, t, { body: i % 2 ? 'tin' : 'metal', base: 560 + i * 90, ring: 0.035, gain: 0.9 - i * 0.14, click: 0.8 })); thump(b, 0, 150, 0.03, 0.5) }),
  ratchet: make(0.7, (b) => { for (let i = 0; i < 9; i++) strike(b, i * 0.068, { body: 'tin', base: 1350 + rnd() * 90, ring: 0.014, gain: 0.8, click: 0.9, burst: 0.004 }) }),
  thudWood: make(0.7, (b) => { thump(b, 0, 82, 0.075, 1); strike(b, 0, { body: 'wood', base: 190, ring: 0.045, gain: 0.8, click: 0.7, tone: 900 }) }),
  thudMetal: make(1.8, (b) => { thump(b, 0, 58, 0.13, 1); strike(b, 0, { body: 'metal', base: 148, ring: 0.26, gain: 0.6, bright: 0.76, click: 0.7, tone: 1400 }) }),
  thudStone: make(0.9, (b) => { thump(b, 0, 52, 0.1, 1.1); strike(b, 0, { body: 'stone', base: 260, ring: 0.028, gain: 0.7, click: 1, tone: 1100, burst: 0.03 }); scrape(b, 0.05, 0.45, { low: 900, high: 3200, gain: 0.25, env: (x) => (1 - x) ** 3 }) }),
  knock: make(0.3, (b) => { thump(b, 0, 135, 0.035, 0.7); strike(b, 0, { body: 'wood', base: 330, ring: 0.03, gain: 0.9, click: 0.7, tone: 1500 }) }),
  creak: make(1.1, (b) => { creaky(b, 0, 1.05, { from: 42, to: 96, res: [540, 1130, 2350], gain: 0.8 }); scrape(b, 0, 1, { low: 500, high: 2400, gain: 0.05 }) }),
  groan: make(2, (b) => { creaky(b, 0, 1.95, { from: 24, to: 52, res: [170, 310, 720], gain: 1, jitter: 0.12 }); scrape(b, 0, 1.9, { low: 60, high: 420, gain: 0.5, rough: 12 }) }),
  squeak: make(0.65, (b) => creaky(b, 0, 0.6, { from: 520, to: 780, res: [1560, 2900], gain: 0.5, jitter: 0.05 })),
  grind: make(0.85, (b) => { scrape(b, 0, 0.82, { low: 90, high: 900, gain: 1, rough: 26 }); scrape(b, 0, 0.82, { low: 1400, high: 5200, gain: 0.35, rough: 60 }) }),
  slideMetal: make(0.75, (b) => { scrape(b, 0, 0.7, { low: 1300, high: 6500, gain: 0.7, rough: 70 }); creaky(b, 0, 0.7, { from: 130, to: 210, res: [1900, 3300], gain: 0.16 }) }),
  slideWood: make(0.6, (b) => scrape(b, 0, 0.56, { low: 260, high: 1900, gain: 0.9, rough: 45 })),
  chain: make(1.1, (b) => { for (let t = 0; t < 0.85; t += 0.035 + uni() * 0.045) strike(b, t, { body: 'tin', base: 900 + uni() * 1100, ring: 0.03 + uni() * 0.03, gain: (0.35 + uni() * 0.5) * Math.sin(Math.PI * Math.min(1, t / 0.85 * 0.8 + 0.2)), click: 0.7 }) }),
  hiss: make(0.95, (b) => { const f = filter('band', 5200, 0.5); add(b, 0, 0.93, (t, x) => f(rnd(), 6200 - 2600 * x) * 1.1 * Math.min(1, t * 70) * (1 - x) ** 1.7) }),
  whoosh: make(0.75, (b) => { const f = filter('band', 700, 0.8); add(b, 0, 0.73, (t, x) => f(rnd(), 300 + 1500 * Math.sin(Math.PI * x)) * 1.5 * Math.sin(Math.PI * x) ** 1.4) ; thump(b, 0, 70, 0.16, 0.25) }),
  servo: make(0.6, (b) => { let p = 0; add(b, 0, 0.56, (t, x) => { p += (210 + 260 * Math.sin(Math.PI * Math.min(1, x * 1.15)) ** 0.7) / SR; const s = Math.sin(TAU * p) + 0.5 * Math.sin(TAU * p * 3.02) + 0.3 * Math.sin(TAU * p * 7.1); return s * 0.32 * Math.sin(Math.PI * x) ** 0.4 }) }),
  motor: make(1.3, (b) => { let p = 0; const l = filter('low', 900); add(b, 0, 1.28, (t, x) => { p += (56 + 14 * Math.min(1, x * 5)) / SR; return l(Math.tanh(2.4 * Math.sin(TAU * p)) + 0.4 * Math.sin(TAU * p * 5.03) + rnd() * 0.25) * 0.6 * Math.sin(Math.PI * x) ** 0.45 }) }),
  hum: make(1.4, (b) => { strike(b, 0, { body: 'tin', base: 1800, ring: 0.012, gain: 0.5 }); add(b, 0, 1.38, (t, x) => (Math.tanh(1.8 * Math.sin(TAU * 60 * t)) * 0.4 + 0.25 * Math.sin(TAU * 120 * t) + 0.1 * Math.sin(TAU * 360 * t)) * Math.min(1, t * 25) * (1 - x) ** 1.3) }),
  button: make(0.3, (b) => { thump(b, 0, 170, 0.028, 0.7); strike(b, 0, { body: 'wood', base: 620, ring: 0.014, gain: 0.7, click: 0.9 }); strike(b, 0.05, { body: 'tin', base: 1500, ring: 0.009, gain: 0.35, burst: 0.003 }) }),
  key: make(0.13, (b) => { strike(b, 0, { body: 'wood', base: 980, ring: 0.008, gain: 0.7, click: 0.8, burst: 0.004 }); tone(b, 0.004, 0.07, 1320, 0.16) }),
  beep: make(0.34, (b) => { tone(b, 0, 0.11, 880, 0.45, 'soft'); tone(b, 0.13, 0.18, 1318, 0.45, 'soft') }),
  deny: make(0.42, (b) => { tone(b, 0, 0.15, 196, 0.6, 'soft'); tone(b, 0.2, 0.19, 165, 0.6, 'soft') })
}
fs.mkdirSync('library/sounds', { recursive: true })
for (const [name, b] of Object.entries(sounds)) {
  const mean = b.reduce((s, x) => s + x, 0) / b.length
  let peak = 0
  b.forEach((x, i) => { b[i] = (x - mean) * Math.min(1, i / 40, (b.length - i) / 500); peak = Math.max(peak, Math.abs(b[i])) })
  const out = Buffer.alloc(44 + b.length * 2)
  out.write('RIFF', 0); out.writeUInt32LE(36 + b.length * 2, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(b.length * 2, 40)
  b.forEach((x, i) => out.writeInt16LE(Math.round((x / peak) * 0.82 * 32767), 44 + i * 2))
  fs.writeFileSync(`library/sounds/${name}.wav`, out)
}
console.log(`${Object.keys(sounds).length} sounds written`)

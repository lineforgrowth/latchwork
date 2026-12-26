// Paints six seamless surface sets (color, normal, occlusion/roughness/metal) from periodic noise.
import fs from 'node:fs'
import sharp from 'sharp'

const N = 512
const hash = (x, y, s) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2147483647)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
const wrap = (a, n) => ((a % n) + n) % n
function noise(u, v, fx, fy, s) {
  const x = u * fx, y = v * fy, i = Math.floor(x), j = Math.floor(y)
  const f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j)
  const h = (p, q) => hash(wrap(p, fx), wrap(q, fy), s)
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b
}
function fbm(u, v, fx, fy, s, o = 5) {
  let sum = 0, amp = 0.5
  for (let i = 0; i < o; i++, amp /= 2) sum += amp * noise(u, v, fx << i, fy << i, s + i)
  return sum / (1 - 0.5 ** o)
}
function cells(u, v, f, s) {
  const x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y)
  let a = 9, b = 9
  for (let p = i - 1; p <= i + 1; p++)
    for (let q = j - 1; q <= j + 1; q++) {
      const d = Math.hypot(p + hash(wrap(p, f), wrap(q, f), s) - x, q + hash(wrap(p, f), wrap(q, f), s + 9) - y)
      if (d < a) [a, b] = [d, a]
      else if (d < b) b = d
    }
  return [a, b]
}
const mix = (a, b, t) => a + (b - a) * t
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// Each recipe returns height, brightness, roughness, metal and an optional RGB tint.
const surfaces = {
  wood(u, v) {
    const warp = fbm(u, v, 1, 3, 3, 4), y = v * 9 + warp * 5
    const ring = 0.5 + 0.5 * Math.sin(2 * Math.PI * y), fibre = fbm(u, v, 5, 96, 11, 3), pore = step(0.7, 0.85, noise(u, v, 14, 200, 21))
    const crack = step(0.77, 0.86, fbm(u, v, 2, 38, 31, 3))
    const k = mix(0.62, 0.98, ring * 0.5 + fibre * 0.5) * (1 - pore * 0.22) * (1 - crack * 0.5)
    return { h: ring * 0.3 + fibre * 0.7 - pore * 0.5 - crack * 1.8, k, r: mix(0.62, 0.9, fibre), m: 0, amp: 2.2, tint: [1, mix(0.9, 1, ring), mix(0.78, 1, ring)] }
  },
  forged(u, v) {
    const [a] = cells(u, v, 13, 5), dent = step(0, 0.75, a), g = fbm(u, v, 24, 24, 8, 4), blotch = fbm(u, v, 4, 4, 17, 4)
    const rust = step(0.6, 0.76, fbm(u, v, 5, 5, 41, 5))
    return { h: dent * 1.5 + g * 0.55, k: mix(0.62, 1, blotch) * mix(0.9, 1, g), r: mix(0.42, 0.68, blotch) + rust * 0.2, m: 1 - rust * 0.55, amp: 1.5, tint: [1, 1 - rust * 0.18, 1 - rust * 0.32] }
  },
  brushed(u, v) {
    const line = fbm(u, v, 3, 180, 7, 2), blotch = fbm(u, v, 3, 3, 13, 4), scratch = step(0.8, 0.88, noise(u, v, 5, 240, 23))
    return { h: line * 0.5 - scratch * 0.5, k: mix(0.84, 1, blotch * 0.6 + line * 0.4), r: mix(0.4, 0.68, blotch * 0.55 + line * 0.45), m: 1, amp: 0.55 }
  },
  paint(u, v) {
    const peel = fbm(u, v, 40, 40, 3, 3), blotch = fbm(u, v, 3, 3, 19, 5), chip = step(0.785, 0.797, fbm(u, v, 9, 9, 29, 5)), grime = step(0.5, 0.8, fbm(u, v, 2, 6, 37, 5))
    return { h: peel * 0.35 - chip * 1.6, k: mix(mix(0.86, 1, blotch) * (1 - grime * 0.16), 0.42, chip), r: mix(mix(0.42, 0.6, blotch), 0.75, chip), m: chip * 0.7, amp: 1, tint: null }
  },
  stone(u, v) {
    const g = fbm(u, v, 4, 4, 2, 7), fine = fbm(u, v, 60, 60, 12, 3), pit = step(0.62, 0.74, fbm(u, v, 18, 18, 33, 3)), [a, b] = cells(u, v, 5, 47), vein = 1 - step(0, 0.05, b - a + (g - 0.5) * 0.4)
    return { h: g * 3 + fine * 0.55 - pit * 1.1 - vein * 0.6, k: mix(0.66, 1, g * 0.6 + fine * 0.4) * (1 - pit * 0.2) * (1 - vein * 0.12), r: mix(0.8, 0.98, fine), m: 0, amp: 3 }
  },
  plain(u, v) {
    const f = fbm(u, v, 90, 90, 4, 3), b = fbm(u, v, 4, 4, 14, 4)
    return { h: f * 0.4, k: mix(0.88, 1, b), r: mix(0.6, 0.85, b * 0.5 + f * 0.5), m: 1, amp: 1 }
  }
}
fs.mkdirSync('library/textures', { recursive: true })
await Promise.all(
  Object.entries(surfaces).map(async ([name, make]) => {
    const H = new Float32Array(N * N), base = Buffer.alloc(N * N * 3), orm = Buffer.alloc(N * N * 3), nrm = Buffer.alloc(N * N * 3)
    let amp
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const s = make((x + 0.5) / N, (y + 0.5) / N), i = y * N + x
        H[i] = s.h
        amp = s.amp
        const k = 255 * s.k ** (1 / 2.2)
        ;(s.tint ?? [1, 1, 1]).forEach((t, c) => (base[i * 3 + c] = Math.min(255, k * t)))
        orm[i * 3] = 255
        orm[i * 3 + 1] = Math.min(255, s.r * 255)
        orm[i * 3 + 2] = s.m * 255
      }
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const at = (p, q) => H[wrap(q, N) * N + wrap(p, N)]
        const dx = (at(x - 1, y) - at(x + 1, y)) * amp, dy = (at(x, y + 1) - at(x, y - 1)) * amp, l = Math.hypot(dx, dy, 1)
        ;[dx, dy, 1].forEach((n, c) => (nrm[(y * N + x) * 3 + c] = Math.round((n / l) * 127.5 + 127.5)))
      }
    for (const [kind, data] of [['color', base], ['normal', nrm], ['orm', orm]])
      await sharp(data, { raw: { width: N, height: N, channels: 3 } }).jpeg({ quality: kind === 'normal' ? 88 : 84, chromaSubsampling: '4:4:4' }).toFile(`library/textures/${name}_${kind}.jpg`)
  })
)
console.log('6 surfaces painted')

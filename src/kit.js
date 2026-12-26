// A small hard-surface modelling kit. Every shape returns { mat, v } where v is a flat list of
// triangle vertices: position 3, normal 3, uv 2, shade 1. Units are meters, Y is up, +Z is the front.
import { CatmullRomCurve3, Euler, Matrix4, ShapeUtils, Vector2, Vector3 } from 'three'

const FACE = 0.8
const EDGE = 1
const TILE = 0.5
let seed = 1
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
export const reseed = (n) => (seed = (n * 7919 + 13) % 2147483647 || 1)
let density = 1
export const texel = (n) => (density = n)

const rad = Math.PI / 180
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const norm = (a) => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

class Mesh {
  constructor(mat) {
    this.mat = mat
    this.v = []
    this.off = [rand() * 7, rand() * 7]
    this.tint = 0.9 + rand() * 0.2
  }
  // Corners are [position, normal, uv]. Winding follows the normals.
  tri(a, b, c, shade) {
    const g = cross(sub(b[0], a[0]), sub(c[0], a[0]))
    if (Math.hypot(...g) < 1e-14) return
    const n = [0, 1, 2].map((i) => a[1][i] + b[1][i] + c[1][i])
    for (const p of dot(g, n) < 0 ? [a, c, b] : [a, b, c])
      this.v.push(...p[0], ...p[1], p[2][0] + this.off[0], p[2][1] + this.off[1], Math.min(1, shade * this.tint))
  }
  quad(a, b, c, d, shade) {
    this.tri(a, b, c, shade)
    this.tri(a, c, d, shade)
  }
  place(at = [0, 0, 0], rot) {
    if (!rot && !at.some(Boolean)) return this
    const m = new Matrix4()
    if (rot) m.makeRotationFromEuler(new Euler(rot[0] * rad, rot[1] * rad, rot[2] * rad))
    const e = m.elements,
      v = this.v
    for (let i = 0; i < v.length; i += 9)
      for (const [o, t] of [
        [0, 1],
        [3, 0]
      ]) {
        const [x, y, z] = [v[i + o], v[i + o + 1], v[i + o + 2]]
        for (let k = 0; k < 3; k++) v[i + o + k] = e[k] * x + e[4 + k] * y + e[8 + k] * z + t * at[k]
      }
    return this
  }
}
const scaleUV = (u, v) => [(u * density) / TILE, (v * density) / TILE]

export function box(mat, w, h, d, at, { c, rot, grain } = {}) {
  const half = [w / 2, h / 2, d / 2],
    m = new Mesh(mat)
  c = Math.min(c ?? Math.min(0.008, Math.min(w, h, d) * 0.12), Math.min(w, h, d) * 0.45)
  const g = grain ?? half.indexOf(Math.max(...half))
  const vert = (a, s) => {
    const p = half.map((x, i) => s[i] * (i === a ? x : x - c))
    const n = [0, 0, 0]
    n[a] = s[a]
    return [p, n]
  }
  const uv = (p, a) => {
    const [i, j] = [0, 1, 2].filter((k) => k !== a)
    return j === g ? scaleUV(p[j], p[i]) : scaleUV(p[i], p[j])
  }
  const put = (list, a, shade) => {
    const q = list.map(([p, n]) => [p, n, uv(p, a)])
    if (q.length === 4) m.quad(...q, shade)
    else m.tri(...q, shade)
  }
  const signs = (fixed) => [0, 1, 2].map((i) => fixed[i] ?? 0)
  for (let a = 0; a < 3; a++) {
    const [i, j] = [(a + 1) % 3, (a + 2) % 3]
    for (const s of [-1, 1]) {
      const at4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => vert(a, signs({ [a]: s, [i]: x, [j]: y })))
      put(at4, a, FACE)
      for (const r of [-1, 1]) {
        const e = (k, z) => vert(k, signs({ [a]: s, [i]: r, [j]: z }))
        put([e(a, -1), e(a, 1), e(i, 1), e(i, -1)], a, EDGE)
      }
    }
  }
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1]) put([0, 1, 2].map((a) => vert(a, [x, y, z])), 0, EDGE)
  return m.place(at, rot)
}

// Spins a [radius, height] profile around Y. Walk the outside from bottom to top.
export function lathe(mat, profile, at, { seg = 32, rot, edge = [] } = {}) {
  const m = new Mesh(mat),
    n = [],
    len = []
  for (let i = 0; i < profile.length - 1; i++) {
    const dr = profile[i + 1][0] - profile[i][0],
      dy = profile[i + 1][1] - profile[i][1]
    len[i] = Math.hypot(dr, dy)
    n[i] = [dy / len[i], -dr / len[i]]
  }
  const blend = (i, j) => {
    if (!n[j]) return n[i]
    if (n[i][0] * n[j][0] + n[i][1] * n[j][1] < 0.6) return n[i]
    if (len[j] > len[i] * 3) return n[j]
    if (len[i] > len[j] * 3) return n[i]
    const s = [n[i][0] + n[j][0], n[i][1] + n[j][1]],
      l = Math.hypot(...s)
    return [s[0] / l, s[1] / l]
  }
  const top = Math.max(...profile.map((p) => p[0])),
    longest = Math.max(...len)
  const turns = Math.max(1, Math.round((2 * Math.PI * top * density) / TILE))
  let run = 0
  for (let i = 0; i < n.length; i++) {
    const [r0, y0] = profile[i],
      [r1, y1] = profile[i + 1],
      a = blend(i, i - 1),
      b = blend(i, i + 1),
      flat = Math.abs(n[i][1]) > 0.8
    const point = (r, y, nn, k, s) => {
      const t = (k / seg) * 2 * Math.PI,
        [x, z] = [Math.sin(t), Math.cos(t)]
      const uv = flat ? scaleUV(x * r, z * r) : [(k / seg) * turns, ((run + s) * density) / TILE]
      return [[x * r, y, z * r], [x * nn[0], nn[1], z * nn[0]], uv]
    }
    const diagonal = Math.abs(n[i][0]) > 0.3 && Math.abs(n[i][1]) > 0.3 && len[i] < longest * 0.35
    const shade = edge.includes(i) || diagonal ? EDGE : FACE
    for (let k = 0; k < seg; k++)
      m.quad(point(r0, y0, a, k, 0), point(r0, y0, a, k + 1, 0), point(r1, y1, b, k + 1, len[i]), point(r1, y1, b, k, len[i]), shade)
    run += len[i]
  }
  return m.place(at, rot)
}

const AXIS = { x: [0, 0, -90], y: undefined, z: [90, 0, 0] }
export function cyl(mat, r, h, at, { c, seg = 24, axis = 'y', rot, r2 = r, bore } = {}) {
  c = Math.min(c ?? Math.min(0.006, Math.min(r, h) * 0.15), h * 0.45, r * 0.45)
  const y = h / 2
  const p = bore
    ? [[bore, -y], [r - c, -y], [r, c - y], [r2, y - c], [r2 - c, y], [bore, y], [bore, -y]]
    : [[0, -y], [r - c, -y], [r, c - y], [r2, y - c], [r2 - c, y], [0, y]]
  return lathe(mat, p, at, { seg, rot: rot ?? AXIS[axis] })
}
export const ball = (mat, r, at, { seg = 20, squash = 1 } = {}) =>
  lathe(mat, Array.from({ length: 11 }, (_, i) => {
    const t = -Math.PI / 2 + (i / 10) * Math.PI
    return [Math.max(0, Math.cos(t) * r), Math.sin(t) * r * squash]
  }), at, { seg })
// A domed rivet that sits on a surface and faces +Y until rotated.
export const rivet = (mat, r, at, rot = [90, 0, 0]) =>
  lathe(mat, [[r, 0], [r * 0.92, r * 0.3], [r * 0.55, r * 0.62], [0, r * 0.72]], at, { seg: 8, rot, edge: [1, 2] })
export function bolt(mat, r, at, rot = [90, 0, 0]) {
  return lathe(mat, [[r, 0], [r, r * 0.55], [r * 0.85, r * 0.7], [0, r * 0.7]], at, { seg: 6, rot })
}

export function tube(mat, points, r, at, { closed = false, seg = 8, steps, rot } = {}) {
  const m = new Mesh(mat)
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed, 'centripetal')
  const count = steps ?? points.length * 4,
    frame = curve.computeFrenetFrames(count, closed),
    length = curve.getLength()
  const ring = Array.from({ length: count + 1 }, (_, i) => {
    const p = curve.getPointAt(i / count),
      [N, B] = [frame.normals[i], frame.binormals[i]]
    return Array.from({ length: seg + 1 }, (_, k) => {
      const t = (k / seg) * 2 * Math.PI,
        n = N.clone().multiplyScalar(Math.cos(t)).addScaledVector(B, Math.sin(t))
      return [p.clone().addScaledVector(n, r).toArray(), n.toArray(), scaleUV((i / count) * length, (k / seg) * 2 * Math.PI * r)]
    })
  })
  for (let i = 0; i < count; i++)
    for (let k = 0; k < seg; k++) m.quad(ring[i][k], ring[i][k + 1], ring[i + 1][k + 1], ring[i + 1][k], 0.88)
  if (!closed)
    for (const [i, s] of [[0, -1], [count, 1]]) {
      const n = frame.tangents[i].clone().multiplyScalar(s).toArray(),
        center = [curve.getPointAt(i / count).toArray(), n, [0, 0]]
      for (let k = 0; k < seg; k++) m.tri(center, [ring[i][k][0], n, ring[i][k][2]], [ring[i][k + 1][0], n, ring[i][k + 1][2]], FACE)
    }
  return m.place(at, rot)
}
export const torus = (mat, R, r, at, { rot, seg = 28, tubeSeg = 8 } = {}) =>
  tube(mat, Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * 2 * Math.PI) * R, Math.sin((i / 16) * 2 * Math.PI) * R, 0]), r, at, {
    closed: true, steps: seg, seg: tubeSeg, rot
  })

const area = (p) => p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0) / 2
// Extrudes an XY outline along Z, centered, with chamfered rims.
export function extrude(mat, outline, depth, at, { holes = [], c = 0.004, rot, crease = 0.82, grain = 0 } = {}) {
  const m = new Mesh(mat)
  c = Math.min(c, depth * 0.4)
  const loops = [outline, ...holes].map((p, i) => (area(p) > 0 === (i === 0) ? p : [...p].reverse()))
  const uvp = (x, y) => (grain === 1 ? scaleUV(y, x) : scaleUV(x, y))
  const inset = loops.map((p) =>
    p.map((q, i) => {
      const a = p[(i + p.length - 1) % p.length],
        b = p[(i + 1) % p.length]
      const e = (s, t) => {
        const l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1
        return [(t[1] - s[1]) / l, -(t[0] - s[0]) / l]
      }
      const n1 = e(a, q), n2 = e(q, b),
        k = c / Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1])
      return [q[0] - (n1[0] + n2[0]) * k, q[1] - (n1[1] + n2[1]) * k]
    })
  )
  const flat = inset.flat(),
    V = (l) => l.map(([x, y]) => new Vector2(x, y))
  const faces = ShapeUtils.triangulateShape(V(inset[0]), inset.slice(1).map(V))
  for (const s of [-1, 1])
    for (const f of faces) m.tri(...f.map((i) => [[...flat[i], (s * depth) / 2], [0, 0, s], uvp(...flat[i])]), FACE)
  loops.forEach((p, l) => {
    const N = p.map((q, i) => {
      const b = p[(i + 1) % p.length], d = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1
      return [(b[1] - q[1]) / d, -(b[0] - q[0]) / d, 0]
    })
    let run = 0
    p.forEach((q, i) => {
      const j = (i + 1) % p.length, b = p[j], n = N[i],
        before = N[(i + p.length - 1) % p.length], after = N[j],
        na = dot(n, before) > crease ? norm([n[0] + before[0], n[1] + before[1], 0]) : n,
        nb = dot(n, after) > crease ? norm([n[0] + after[0], n[1] + after[1], 0]) : n,
        d = Math.hypot(b[0] - q[0], b[1] - q[1]), z = depth / 2 - c
      const u = (s, w) => scaleUV(run + s, w)
      m.quad([[...q, -z], na, u(0, -z)], [[...b, -z], nb, u(d, -z)], [[...b, z], nb, u(d, z)], [[...q, z], na, u(0, z)], FACE)
      for (const s of [-1, 1]) {
        const cap = [0, 0, s]
        m.quad([[...q, s * z], na, uvp(...q)], [[...b, s * z], nb, uvp(...b)], [[...inset[l][j], (s * depth) / 2], cap, uvp(...inset[l][j])], [[...inset[l][i], (s * depth) / 2], cap, uvp(...inset[l][i])], EDGE)
      }
      run += d
    })
  })
  return m.place(at, rot)
}
export const circle = (r, n = 32, x = 0, y = 0, a0 = 0) =>
  Array.from({ length: n }, (_, i) => [x + Math.cos(a0 + (i / n) * 2 * Math.PI) * r, y + Math.sin(a0 + (i / n) * 2 * Math.PI) * r])
export const rect = (w, h, x = 0, y = 0, r = 0) =>
  r
    ? [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([sx, sy, q]) =>
        [0, 1, 2, 3, 4].map((i) => {
          const a = ((q + i / 4) * Math.PI) / 2
          return [x + sx * (w / 2 - r) + Math.cos(a) * r, y + sy * (h / 2 - r) + Math.sin(a) * r]
        })
      )
    : [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]
// A curved band. Angles are degrees counterclockwise from +X in the XY plane.
export function arc(mat, inner, outer, width, a0, a1, at, { seg = 16, ...o } = {}) {
  const line = (r, f, t) => Array.from({ length: seg + 1 }, (_, i) => {
    const a = (f + ((t - f) * i) / seg) * rad
    return [Math.cos(a) * r, Math.sin(a) * r]
  })
  return extrude(mat, [...line(outer, a0, a1), ...line(inner, a1, a0)], width, at, o)
}
export function gear(mat, r, teeth, width, at, { bore = r * 0.16, spokes = 0, depth = (2.1 * r) / teeth, ...o } = {}) {
  const p = [],
    step = (2 * Math.PI) / teeth
  for (let i = 0; i < teeth; i++)
    for (const [a, k] of [[-0.27, -1], [-0.13, 1], [0.13, 1], [0.27, -1]]) {
      const t = (i + a) * step, R = r + (k * depth) / 2
      p.push([Math.cos(t) * R, Math.sin(t) * R])
    }
  const holes = [circle(bore, 16)]
  const [hi, lo] = [r * 0.76, r * 0.34]
  for (let i = 0; i < spokes; i++) {
    const w = (2 * Math.PI) / spokes, [ga, gb] = [0.1, 0.24], pts = []
    for (let k = 0; k <= 8; k++) { const t = i * w + ga + ((w - 2 * ga) * k) / 8; pts.push([Math.cos(t) * hi, Math.sin(t) * hi]) }
    for (let k = 4; k >= 0; k--) { const t = i * w + gb + ((w - 2 * gb) * k) / 4; pts.push([Math.cos(t) * lo, Math.sin(t) * lo]) }
    holes.push(pts)
  }
  return extrude(mat, p, width, at, { holes, c: Math.min(0.003, r * 0.02), crease: 0.95, ...o })
}

// Numerals drawn with flat strokes so digits need no font or texture.
const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcfgd']
export function digit(mat, n, h, at, { rot } = {}) {
  const w = h * 0.5, s = h * 0.13, y = h / 2 - s / 2, x = w / 2 - s / 2, l = h / 2 - s * 0.6, m = new Mesh(mat)
  m.open = true
  const S = { a: [0, y, w, s], g: [0, 0, w, s], d: [0, -y, w, s], b: [x, h / 4, s, l], c: [x, -h / 4, s, l], f: [-x, h / 4, s, l], e: [-x, -h / 4, s, l] }
  for (const k of n === '*' ? 'g' : SEG[n]) {
    const [cx, cy, sw, sh] = S[k]
    m.quad(...rect(sw, sh, cx, cy).map(([px, py]) => [[px, py, 0], [0, 0, 1], scaleUV(px, py)]), 1)
  }
  return m.place(at, rot)
}

// Moves finished pieces together, for repeated or mirrored groups.
export const group = (list, at, rot) => list.flat(9).map((m) => m.place(at, rot))
export const around = (n, make, a0 = 0) => Array.from({ length: n }, (_, i) => make((a0 + (i * 360) / n) * rad, i)).flat()
export const row = (n, make) => Array.from({ length: n }, (_, i) => make(i, n > 1 ? i / (n - 1) - 0.5 : 0)).flat()
export const link = (mat, len, w, r) => {
  const a = len / 2 - w / 2
  return tube(mat, [[w / 2, a, 0], [0, a + w / 2, 0], [-w / 2, a, 0], [-w / 2, -a, 0], [0, -a - w / 2, 0], [w / 2, -a, 0]], r, undefined, { closed: true, steps: 14, seg: 6 })
}

// A two-color signal ball in a bezel. Turn the ball half a turn to change it from red to green.
export function signal(k, name, parent, at, r, { rot, metal = 'steel' } = {}) {
  const dome = (mat, s) => lathe(mat, [[r, 0.0006], [r * 0.92, r * 0.38], [r * 0.7, r * 0.71], [r * 0.38, r * 0.92], [0, r]], undefined, { seg: 16, rot: [s * 90, 0, 0] })
  const node = k.part(name, parent, at, dome('glowRed', 1), dome('glowGreen', -1))
  if (rot) node.rot = rot
  k.joint(name, name, 'rx')
  return lathe(metal, [[r * 1.08, -r * 0.3], [r * 1.5, -r * 0.3], [r * 1.5, r * 0.22], [r * 1.36, r * 0.4], [r * 1.08, r * 0.3], [r * 1.08, -r * 0.3]], undefined, { seg: 24, rot: [90, 0, 0], edge: [2] })
}

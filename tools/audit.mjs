// Checks every clip frame by frame: clips meet their states, mechanisms obey their rules,
// nothing jumps, and no moving part passes through another. Usage: npm run audit [ids]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import os from 'node:os'
import { BufferAttribute, BufferGeometry, DoubleSide, Matrix4, Quaternion, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { objects } from '../src/objects/index.js'
import { RATE } from '../src/model.js'

const same = (a, b) => [...a].every(([n, x]) => {
  const y = b.get(n)
  return Math.hypot(...x.t.map((v, i) => v - y.t[i])) < 1e-5 && Math.abs(x.q.reduce((s, v, i) => s + v * y.q[i], 0)) > 1 - 1e-7 && x.s.every((v, i) => Math.abs(v - y.s[i]) < 1e-5)
})
function solids(o) {
  const out = new Map()
  for (const n of o.nodes) out.set(n.name, n.copyOf ? out.get(n.copyOf) : n.pieces.filter((p) => !p.open).map((p) => {
    const a = new Float32Array(p.v.length / 3)
    for (let i = 0, k = 0; i < p.v.length; i += 9) for (let j = 0; j < 3; j++) a[k++] = p.v[i + j]
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(a, 3))
    g.computeBoundingBox()
    return { bvh: new MeshBVH(g), box: g.boundingBox }
  }))
  return out
}
const ray = new Ray(), UP = new Vector3(0.123, 0.973, 0.195).normalize(), hit = {}
function depth(piece, p) {
  if (!piece.box.containsPoint(p)) return 0
  ray.origin.copy(p)
  ray.direction.copy(UP)
  if (piece.bvh.raycast(ray, DoubleSide).length % 2 === 0) return 0
  return piece.bvh.closestPointToPoint(p, hit).distance
}
function probes(pieces, min, random) {
  const out = [], size = new Vector3()
  for (const p of pieces) {
    p.box.getSize(size)
    for (let i = 0, found = 0; i < 160 && found < 22; i++) {
      const at = new Vector3(random(), random(), random()).multiply(size).add(p.box.min)
      if (depth(p, at) > min) out.push(at), found++
    }
  }
  return out
}
function worlds(o, joints) {
  const pose = o.pose(joints), out = new Map()
  for (const n of o.nodes) {
    const x = pose.get(n.name), m = new Matrix4().compose(new Vector3(...x.t), new Quaternion(...x.q), new Vector3(...x.s))
    out.set(n.name, n.parent ? m.premultiply(out.get(n.parent)) : m)
  }
  return out
}
function audit(o) {
  const errors = [], first = o.pose(o.states[Object.keys(o.states)[0]])
  let s = 7
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (const c of o.clips) {
    if (!same(o.pose(c.joints(0)), o.pose(o.states[c.from]))) errors.push(`${c.id}: does not start on ${c.from}`)
    if (!same(o.pose(c.joints(c.duration)), o.pose(o.states[c.to]))) errors.push(`${c.id}: does not end on ${c.to}`)
    for (const [t, label] of c.events) if (t > c.duration) errors.push(`${c.id}: event "${label}" is after the end`)
    for (let f = 0; f <= c.frames; f++) {
      const j = o.derive(c.joints(f / RATE)), n = o.derive(c.joints(Math.min(c.duration, (f + 1) / RATE)))
      const v = Object.fromEntries(Object.keys(j).map((k) => [k, (n[k] - j[k]) * RATE]))
      for (const r of o.rules ?? []) if (r.when(j, v) && !r.need(j, v)) { errors.push(`${c.id}: frame ${f}: ${r.say}`); break }
    }
  }
  const extent = 2 * Math.max(...o.nodes.flatMap((n) => n.pieces.flatMap((p) => p.v.filter((_, i) => i % 9 < 3).map(Math.abs)))), min = extent * 0.0016
  const parts = solids(o), names = o.nodes.map((n) => n.name).filter((n) => !/^(chain|rope)/.test(n))
  const points = new Map(names.map((n) => [n, probes(parts.get(n), min, random)]))
  const allowed = (a, b) => (o.touch ?? []).some(([x, y]) => (a.startsWith(x) && b.startsWith(y)) || (a.startsWith(y) && b.startsWith(x)))
  const inverse = new Matrix4(), p = new Vector3()
  const overlap = (joints) => {
    const w = worlds(o, joints), out = new Map()
    for (const a of names) for (const b of names) {
      if (a === b || allowed(a, b)) continue
      inverse.copy(w.get(b)).invert().multiply(w.get(a))
      let count = 0
      for (const q of points.get(a)) { p.copy(q).applyMatrix4(inverse); if (parts.get(b).some((x) => depth(x, p) > min)) count++ }
      if (count) out.set(`${a} > ${b}`, count)
    }
    return out
  }
  const rest = new Map()
  for (const st of Object.values(o.states)) for (const [k, n] of overlap(st)) rest.set(k, Math.max(rest.get(k) ?? 0, n))
  for (const c of o.clips) {
    const worst = new Map(), step = Math.max(2, Math.round(c.frames / 45))
    for (let f = 0; f <= c.frames; f += step) for (const [k, n] of overlap(c.joints(f / RATE))) if (n > (rest.get(k) ?? 0) + Math.max(1, points.get(k.split(' > ')[0]).length * 0.02) && n > (worst.get(k)?.n ?? 0)) worst.set(k, { n, f })
    for (const [k, { n, f }] of worst) errors.push(`${c.id}: frame ${f}: ${k} (${n} of ${points.get(k.split(' > ')[0]).length} probes inside, ${rest.get(k) ?? 0} at rest)`)
  }
  return { id: o.id, errors, joined: [...rest].map(([k, n]) => `${k} ${n}`), clips: o.clips.length, frames: o.clips.reduce((n, c) => n + c.frames + 1, 0) }
}
if (isMainThread) {
  const only = process.argv.slice(2).filter((a) => !a.startsWith('-')), jobs = objects.map((o, i) => i).filter((i) => !only.length || only.includes(objects[i].id))
  let failed = 0, frames = 0, clips = 0
  await Promise.all(Array.from({ length: Math.min(jobs.length, Math.max(1, os.availableParallelism() - 3)) }, () => new Promise((done, fail) => {
    const w = new Worker(new URL(import.meta.url), { workerData: true })
    const next = () => { const i = jobs.shift(); if (i === undefined) { w.terminate(); done() } else w.postMessage(i) }
    w.on('error', fail)
    w.on('message', (r) => {
      frames += r.frames
      clips += r.clips
      failed += r.errors.length
      console.log(r.errors.length ? 'FAIL' : 'ok  ', r.id, process.argv.includes('--joined') ? `joined at rest: ${r.joined.join(', ')}` : '')
      for (const e of r.errors) console.log('      ' + e)
      next()
    })
    next()
  })))
  console.log(`${clips} clips, ${frames} frames, ${failed} problems`)
  process.exitCode = failed ? 1 : 0
} else if (workerData) parentPort.on('message', (i) => parentPort.postMessage(audit(objects[i])))

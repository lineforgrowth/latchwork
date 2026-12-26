// Writes one self-contained GLB per object plus library/catalog.json.
import fs from 'node:fs'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { Document, NodeIO } from '@gltf-transform/core'
import { objects, groups } from '../src/objects/index.js'
import { linear, materials } from '../src/materials.js'
import { RATE } from '../src/model.js'

const only = process.argv.slice(2)
const round = (x, n = 5) => Number(x.toFixed(n))
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')

function weld(pieces) {
  const seen = new Map(), P = [], N = [], U = [], C = [], I = []
  for (const { v } of pieces)
    for (let i = 0; i < v.length; i += 9) {
      const key = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => Math.round(v[i + k] * (k < 3 ? 1e5 : 1e3))).join()
      let id = seen.get(key)
      if (id === undefined) {
        seen.set(key, (id = P.length / 3))
        P.push(v[i], v[i + 1], v[i + 2])
        const l = Math.hypot(v[i + 3], v[i + 4], v[i + 5]) || 1
        N.push(v[i + 3] / l, v[i + 4] / l, v[i + 5] / l)
        U.push(v[i + 6], v[i + 7])
        C.push(...[v[i + 8], v[i + 8], v[i + 8], 1].map((x) => Math.round(x * 255)))
      }
      I.push(id)
    }
  const K = []
  for (let i = 0; i < I.length; i += 3) if (I[i] !== I[i + 1] && I[i + 1] !== I[i + 2] && I[i] !== I[i + 2]) K.push(I[i], I[i + 1], I[i + 2])
  return { P: new Float32Array(P), N: new Float32Array(N), U: new Float32Array(U), C: new Uint8Array(C), I: P.length / 3 > 65535 ? new Uint32Array(K) : new Uint16Array(K) }
}
// Keeps only the keys that linear playback needs to stay inside the tolerance.
function thin(values, size, tolerance) {
  const n = values.length / size, keep = new Set([0, n - 1]), stack = [[0, n - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    let worst = tolerance, at = -1
    for (let i = a + 1; i < b; i++) {
      const f = (i - a) / (b - a)
      let e = 0
      for (let k = 0; k < size; k++) e = Math.max(e, Math.abs(values[i * size + k] - (values[a * size + k] * (1 - f) + values[b * size + k] * f)))
      if (e > worst) [worst, at] = [e, i]
    }
    if (at > 0) keep.add(at), stack.push([a, at], [at, b])
  }
  return [...keep].sort((x, y) => x - y)
}

async function write(o) {
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(o.id)
  doc.getRoot().getAsset().generator = 'Latchwork'
  doc.getRoot().getAsset().copyright = 'Latchwork contributors, MIT license'
  doc.getRoot().setDefaultScene(scene)
  const tex = new Map(), mats = new Map(), meshes = new Map(), nodes = new Map()
  const texture = (name) => {
    if (!tex.has(name)) tex.set(name, doc.createTexture(name).setMimeType('image/jpeg').setImage(new Uint8Array(fs.readFileSync(`library/textures/${name}.jpg`))))
    return tex.get(name)
  }
  const material = (name) => {
    if (!mats.has(name)) {
      const m = materials[name]
      if (!m) throw new Error(`${o.id}: no material ${name}`)
      const x = doc.createMaterial(name).setBaseColorFactor([...linear(m.color), 1]).setMetallicFactor(m.metal).setRoughnessFactor(m.rough)
      if (m.surface) x.setBaseColorTexture(texture(m.surface + '_color')).setNormalTexture(texture(m.surface + '_normal')).setMetallicRoughnessTexture(texture(m.surface + '_orm'))
      if (m.glow) x.setEmissiveFactor(linear(m.color).map((c) => Math.min(1, c * m.glow)))
      mats.set(name, x)
    }
    return mats.get(name)
  }
  const accessor = (type, array, norm = false) => doc.createAccessor().setType(type).setArray(array).setNormalized(norm).setBuffer(buffer)
  let triangles = 0
  const stats = new Map()
  for (const n of o.nodes) {
    const node = doc.createNode(n.name)
    nodes.set(n.name, node)
    if (n.pieces.length) {
      const mesh = doc.createMesh(n.name), byMat = Map.groupBy(n.pieces, (p) => p.mat)
      let count = 0
      const lo = [9, 9, 9], hi = [-9, -9, -9]
      for (const [mat, pieces] of byMat) {
        const g = weld(pieces)
        for (let i = 0; i < g.P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], g.P[i]); hi[i % 3] = Math.max(hi[i % 3], g.P[i]) }
        mesh.addPrimitive(doc.createPrimitive().setMaterial(material(mat)).setIndices(accessor('SCALAR', g.I))
          .setAttribute('POSITION', accessor('VEC3', g.P)).setAttribute('NORMAL', accessor('VEC3', g.N))
          .setAttribute('TEXCOORD_0', accessor('VEC2', g.U)).setAttribute('COLOR_0', accessor('VEC4', g.C, true)))
        count += g.I.length / 3
      }
      meshes.set(n.name, mesh)
      stats.set(n.name, { count, lo, hi })
      node.setMesh(mesh)
    } else if (n.copyOf) node.setMesh(meshes.get(n.copyOf))
    triangles += stats.get(n.copyOf ?? n.name)?.count ?? 0
    ;(n.parent ? nodes.get(n.parent) : scene).addChild(node)
  }
  const first = o.pose(o.states[Object.keys(o.states)[0]])
  for (const [name, x] of first) nodes.get(name).setTranslation(x.t).setRotation(x.q).setScale(x.s)

  // Every clip carries every part that any clip moves, so playback never inherits a stale pose.
  const sampled = o.clips.map((c) => Array.from({ length: c.frames + 1 }, (_, f) => o.pose(c.joints(f / RATE))))
  const moves = { t: new Set(), q: new Set(), s: new Set() }
  for (const frames of sampled) for (const pose of frames) for (const [name, x] of pose) for (const p of 'tqs') if (x[p].some((v, i) => Math.abs(v - first.get(name)[p][i]) > 1e-6)) moves[p].add(name)
  const paths = { t: ['translation', 'VEC3', 3, 0.00004], q: ['rotation', 'VEC4', 4, 0.00012], s: ['scale', 'VEC3', 3, 0.0004] }
  o.clips.forEach((c, ci) => {
    const anim = doc.createAnimation(c.id).setExtras({ from: c.from, to: c.to, loop: !!c.loop && !c.once })
    for (const p of 'tqs')
      for (const name of moves[p]) {
        const [path, type, size, tol] = paths[p], values = []
        let last
        for (const pose of sampled[ci]) {
          let v = pose.get(name)[p]
          if (p === 'q' && last && v.reduce((s, x, i) => s + x * last[i], 0) < 0) v = v.map((x) => -x)
          values.push(...(last = v))
        }
        const keys = thin(values, size, tol)
        const s = doc.createAnimationSampler().setInterpolation('LINEAR')
          .setInput(accessor('SCALAR', new Float32Array(keys.map((f) => f / RATE))))
          .setOutput(accessor(type, new Float32Array(keys.flatMap((f) => values.slice(f * size, f * size + size)))))
        anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(nodes.get(name)).setTargetPath(path).setSampler(s))
      }
  })
  // Bounds cover every named state, so a viewer can frame the whole range once.
  const bounds = [[9, 9, 9], [-9, -9, -9]]
  for (const s of Object.values(o.states)) {
    const pose = o.pose(s), world = new Map()
    for (const n of o.nodes) {
      const x = pose.get(n.name), m = new Matrix4().compose(new Vector3(...x.t), new Quaternion(...x.q), new Vector3(...x.s))
      if (n.parent) m.premultiply(world.get(n.parent))
      world.set(n.name, m)
      const v = new Vector3()
      for (const p of n.copyOf ? o.byName.get(n.copyOf).pieces : n.pieces) for (let i = 0; i < p.v.length; i += 9) {
        v.fromArray(p.v, i).applyMatrix4(m).toArray().forEach((c, k) => { bounds[0][k] = Math.min(bounds[0][k], c); bounds[1][k] = Math.max(bounds[1][k], c) })
      }
    }
  }
  scene.setExtras({ latchwork: o.id })
  const glb = await new NodeIO().writeBinary(doc)
  fs.writeFileSync(`library/${o.id}.glb`, glb)

  const solids = []
  for (const [part, spec] of Object.entries(o.solid ?? {})) {
    const st = stats.get(part)
    if (!st) throw new Error(`${o.id}: solid needs part ${part}`)
    const boxes = spec === 'box' ? [[...[0, 1, 2].map((i) => st.hi[i] - st.lo[i]), [0, 1, 2].map((i) => (st.hi[i] + st.lo[i]) / 2)]] : spec
    for (const [w, h, d, at] of boxes) solids.push({ part, size: [w, h, d].map((x) => round(x)), center: at.map((x) => round(x)) })
  }
  return {
    id: o.id, name: o.name, group: o.group, note: o.note, file: `${o.id}.glb`, bytes: glb.length, triangles, parts: o.nodes.map((n) => n.name),
    states: Object.keys(o.states), start: Object.keys(o.states)[0], view: o.view, bounds: bounds.map((b) => b.map((x) => round(x, 3))),
    clips: o.clips.map((c) => ({
      id: c.id, label: c.label, note: c.note, from: c.from, to: c.to, loop: !!c.loop && !c.once, frames: c.frames, duration: round(c.duration, 4),
      events: c.events.map(([time, label, sound, gain = 1]) => ({ id: slug(label), label, time, frame: Math.round(time * RATE), sound: sound ?? null, gain }))
    })),
    colliders: solids
  }
}
const picked = objects.filter((o) => !only.length || only.includes(o.id))
const entries = await Promise.all(picked.map(write))
if (!only.length) {
  fs.writeFileSync('library/catalog.json', JSON.stringify({ schema: 'latchwork/1', rate: RATE, units: 'meters', up: '+Y', front: '+Z', groups, objects: entries }, null, 1) + '\n')
}
for (const e of entries) console.log(e.id.padEnd(14), String(e.triangles).padStart(6), 'tris', (e.bytes / 1024).toFixed(0).padStart(5), 'KB', e.clips.length, 'clips')

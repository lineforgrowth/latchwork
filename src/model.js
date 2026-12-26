import { Euler, Quaternion, Vector3 } from 'three'
import { track } from './motion.js'
import { reseed, texel } from './kit.js'

export const RATE = 60
const rad = Math.PI / 180

// Turns an object definition into named nodes, joints, states and playable clips.
export function assemble(def, index = 1) {
  reseed(index + 1)
  texel(def.texel ?? 1)
  const nodes = [],
    joints = {},
    byName = new Map()
  const k = {
    // part('lid', 'body', [x, y, z], ...pieces) adds a node under a parent.
    part(name, parent, at, ...pieces) {
      if (byName.has(name)) throw new Error(`${def.id}: duplicate part ${name}`)
      if (parent && !byName.has(parent)) throw new Error(`${def.id}: missing parent ${parent}`)
      const node = { name, parent, at, pieces: pieces.flat(9), rot: [0, 0, 0] }
      nodes.push(node)
      byName.set(name, node)
      return node
    },
    // joint('swing', 'lid', 'rx') lets clips drive one axis of a part.
    joint(name, part, channel, scale = 1) {
      if (!byName.has(part)) throw new Error(`${def.id}: joint ${name} needs part ${part}`)
      if (!/^[rt][xyz]$|^s[xyz]?$/.test(channel)) throw new Error(`${def.id}: unknown channel ${channel}`)
      joints[name] = { part, channel, scale }
    },
    last: () => nodes[nodes.length - 1],
    copies(source, name, parent, at, rot = [0, 0, 0]) {
      const node = { name, parent, at, pieces: [], rot, copyOf: source }
      nodes.push(node)
      byName.set(name, node)
      return node
    }
  }
  def.build(k)
  const rest = Object.fromEntries(Object.keys(joints).map((j) => [j, 0]))
  const derive = (j) => (def.drive ? { ...j, ...def.drive(j) } : j)
  const states = Object.fromEntries(Object.entries(def.states).map(([name, pose]) => [name, { ...rest, ...pose }]))

  const clips = def.clips.map((c) => {
    const from = states[c.from],
      to = states[c.to]
    if (!from || !to) throw new Error(`${def.id}.${c.id}: unknown state`)
    const tracks = {}
    for (const [name, make] of Object.entries(c.tracks)) {
      if (!(name in from)) throw new Error(`${def.id}.${c.id}: unknown joint ${name}`)
      tracks[name] = make(track(from[name]))
    }
    const length = Math.max(...Object.values(tracks).map((t) => t.length))
    const frames = Math.ceil((length + (c.loop ? 0 : 0.1)) * RATE - 1e-6)
    return {
      ...c,
      tracks,
      frames,
      duration: frames / RATE,
      joints: (t) => ({ ...from, ...Object.fromEntries(Object.entries(tracks).map(([n, tr]) => [n, tr.at(t)])) })
    }
  })

  // Joint values in, local transforms out.
  // `loop` clips skip the short closing hold so they can join at speed. `once` marks the ones that play a single time.
  function pose(values) {
    const j = derive(values),
      out = new Map()
    for (const n of nodes) out.set(n.name, { t: [...n.at], r: [...n.rot], s: [1, 1, 1] })
    for (const [name, { part, channel, scale }] of Object.entries(joints)) {
      const o = out.get(part),
        v = (j[name] ?? 0) * scale
      if (channel === 's') o.s = [1 + v, 1 + v, 1 + v]
      else {
        const i = 'xyz'.indexOf(channel[1])
        if (channel[0] === 's') o.s[i] = 1 + v
        else o[channel[0]][i] += v
      }
    }
    def.pose?.(j, (name) => out.get(name))
    for (const o of out.values())
      o.q ??= new Quaternion().setFromEuler(new Euler(o.r[0] * rad, o.r[1] * rad, o.r[2] * rad)).toArray()
    return out
  }
  return { ...def, nodes, byName, joints, states, clips, pose, derive }
}

const Y = new Vector3(0, 1, 0)
// Points a part's +Y axis from one place to another, for rods and pistons.
export function aim(o, from, to) {
  o.t = [...from]
  o.q = new Quaternion().setFromUnitVectors(Y, new Vector3(...to).sub(new Vector3(...from)).normalize()).toArray()
}
// Lays chain links along a path. `path(s)` returns a point; links alternate a quarter turn.
export function layChain(get, names, path, start, pitch) {
  names.forEach((name, i) => {
    const s = start + i * pitch,
      a = new Vector3(...path(s - pitch / 2)),
      b = new Vector3(...path(s + pitch / 2)),
      o = get(name)
    const q = new Quaternion().setFromUnitVectors(Y, b.clone().sub(a).normalize())
    o.t = a.add(b).multiplyScalar(0.5).toArray()
    o.q = q.multiply(new Quaternion().setFromAxisAngle(Y, i % 2 ? Math.PI / 2 : 0)).toArray()
  })
}

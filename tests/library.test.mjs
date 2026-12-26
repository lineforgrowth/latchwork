import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import validator from 'gltf-validator'
import { NodeIO } from '@gltf-transform/core'

const catalog = JSON.parse(fs.readFileSync('library/catalog.json', 'utf8'))
const io = new NodeIO()

test('the catalog lists every GLB and nothing else', () => {
  assert.deepEqual(fs.readdirSync('library').filter((f) => f.endsWith('.glb')).sort(), catalog.objects.map((o) => o.file).sort())
  assert.equal(new Set(catalog.objects.map((o) => o.id)).size, catalog.objects.length)
})
test('every state can be left and reached', () => {
  for (const o of catalog.objects) {
    const seen = new Set([o.start])
    for (let n = 0; n < o.states.length; n++) for (const c of o.clips) if (seen.has(c.from)) seen.add(c.to)
    assert.deepEqual([...seen].sort(), [...o.states].sort(), o.id)
    for (const s of o.states) assert.ok(o.clips.some((c) => c.from === s && !c.loop), `${o.id} is stuck in ${s}`)
  }
})
test('events are in order, inside their clip, and use sounds that exist', () => {
  for (const o of catalog.objects) for (const c of o.clips) {
    assert.ok(c.events.length, `${o.id}.${c.id}`)
    assert.equal(new Set(c.events.map((e) => e.id)).size, c.events.length, `${o.id}.${c.id} repeats an event id`)
    c.events.forEach((e, i) => {
      assert.ok(e.time >= (c.events[i - 1]?.time ?? 0) && e.time < c.duration, `${o.id}.${c.id}.${e.id}`)
      if (e.sound) assert.ok(fs.existsSync(`library/sounds/${e.sound}.wav`), e.sound)
    })
  }
})
for (const o of catalog.objects) test(`${o.id}.glb is valid and matches the catalog`, async () => {
  const bytes = new Uint8Array(fs.readFileSync(`library/${o.file}`))
  const { issues } = await validator.validateBytes(bytes)
  assert.equal(issues.numErrors, 0, JSON.stringify(issues.messages.filter((m) => m.severity === 0).slice(0, 3)))
  assert.equal(bytes.length, o.bytes)
  assert.ok(bytes.length < 2_000_000)
  const root = (await io.readBinary(bytes)).getRoot()
  assert.deepEqual(root.listNodes().map((n) => n.getName()).sort(), [...o.parts].sort())
  assert.deepEqual(root.listAnimations().map((a) => a.getName()), o.clips.map((c) => c.id))
  const ends = (clip, last) => new Map(root.listAnimations().find((a) => a.getName() === clip.id).listChannels().map((ch) => {
    const out = ch.getSampler().getOutput(), key = `${ch.getTargetNode().getName()}.${ch.getTargetPath()}`
    return [key, out.getElement(last ? out.getCount() - 1 : 0, [])]
  }))
  const near = (a, b) => { const flip = a.length === 4 && a.reduce((s, x, i) => s + x * b[i], 0) < 0 ? -1 : 1; return a.every((x, i) => Math.abs(x - flip * b[i]) < 2e-3) }
  for (const a of o.clips) for (const b of o.clips) if (a.to === b.from) {
    const from = ends(b, false)
    for (const [k, v] of ends(a, true)) assert.ok(near(v, from.get(k)), `${a.id} to ${b.id} jumps at ${k}`)
  }
})

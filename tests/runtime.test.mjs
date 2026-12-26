import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { AnimationClip, Group, Object3D, VectorKeyframeTrack } from 'three'
import { LatchworkObject } from '../runtime/latchwork.js'

const catalog = JSON.parse(fs.readFileSync('library/catalog.json', 'utf8'))
// Stands in for a loaded file: one part whose x position runs from 0 to 1 during each clip.
function fake(id) {
  const entry = catalog.objects.find((o) => o.id === id), scene = new Group(), part = new Object3D()
  part.name = 'part'
  scene.add(part)
  const animations = entry.clips.map((c) => new AnimationClip(c.id, c.duration, [new VectorKeyframeTrack('part.position', [0, c.duration], [0, 0, 0, 1, 0, 0])]))
  return { object: new LatchworkObject({ scene, animations }, entry), part, entry }
}
const run = (o, seconds) => { for (let t = 0; t < seconds; t += 1 / 60) o.update(1 / 60) }

test('a clip plays only from its own state and lands on the next', () => {
  const { object, entry } = fake('vault'), states = [], ended = []
  object.on('state', (s) => states.push(s))
  object.on('end', (c) => ended.push(c))
  assert.equal(object.play('open'), false)
  assert.equal(object.play('unlock'), true)
  assert.equal(object.play('locked'), false, 'busy')
  run(object, entry.clips[0].duration + 0.1)
  assert.equal(object.state, 'unlocked')
  assert.deepEqual([states, ended], [['unlocked'], ['unlock']])
  assert.throws(() => object.play('nonsense'))
})
test('events fire once each, in order, at any frame rate', () => {
  for (const step of [1 / 144, 1 / 60, 0.4, 5]) {
    const { object, entry } = fake('safe'), seen = []
    object.on('event', (e) => seen.push(e.id))
    object.play('unlock')
    for (let t = 0; t < entry.clips[0].duration + step; t += step) object.update(step)
    assert.deepEqual(seen, entry.clips[0].events.map((e) => e.id), `step ${step}`)
  }
})
test('looping machines hand over at the end of a turn', () => {
  const { object, entry } = fake('gear_engine')
  object.play('start')
  run(object, entry.clips[0].duration + 1)
  assert.equal(object.state, 'running')
  assert.equal(object.clip.id, 'run')
  assert.equal(object.play('stop'), true)
  assert.equal(object.clip.id, 'run', 'finishes its turn first')
  run(object, 8)
  assert.equal(object.state, 'stopped')
  assert.equal(object.clip, null)
})
test('seeking poses the model, cancel restores it', () => {
  const { object, part, entry } = fake('chest')
  object.play('open')
  object.playing = false
  object.seek(entry.clips[0].duration / 2, { silent: true })
  assert.ok(Math.abs(part.position.x - 0.5) < 1e-6)
  object.cancel()
  assert.equal(part.position.x, 0)
  assert.equal(object.state, 'closed')
})

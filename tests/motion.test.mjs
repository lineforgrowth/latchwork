import assert from 'node:assert/strict'
import test from 'node:test'
import { track } from '../src/motion.js'

const samples = (t, n = 400) => Array.from({ length: n + 1 }, (_, i) => t.at((t.length * i) / n))

test('every move lands exactly on its target', () => {
  const t = track(3).to(10, 0.4).grind(-20, 1, 4).clicks(0, 0.6, 5).fall(-8, 0.3, 0.3, 3).settle(5, 0.5)
  assert.equal(t.at(0), 3)
  assert.ok(Math.abs(t.at(t.length) + 8) < 1e-9)
  assert.equal(t.at(99), -8)
})
test('grinding sticks but never slides back', () => {
  const v = samples(track(0).grind(100, 1, 5, 0.9))
  for (let i = 1; i < v.length; i++) assert.ok(v[i] >= v[i - 1] - 1e-9)
})
test('a falling part never passes its stop', () => {
  for (const x of samples(track(90).fall(0, 0.5, 0.4, 3))) assert.ok(x >= -1e-9)
})
test('start, loop and stop join at the same speed', () => {
  const speed = (t, at) => (t.at(at + 1e-4) - t.at(at)) / 1e-4
  const up = track(0).to(360, 4, 'spinup'), run = track(0).to(360, 2, 'linear'), down = track(0).to(360, 4, 'spindown')
  assert.ok(Math.abs(speed(up, 4 - 1e-4) - speed(run, 1)) < 0.5)
  assert.ok(Math.abs(speed(down, 0) - speed(run, 1)) < 0.5)
})
test('a move needs time', () => assert.throws(() => track(0).to(1, 0)))

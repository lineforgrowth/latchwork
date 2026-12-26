import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { openLibrary } from '../runtime/latchwork.js'
import { createStage, T } from './stage.js'
import { createSound } from './sound.js'

const $ = (id) => document.getElementById(id)
const icon = { play: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2l12 7-12 7z"/></svg>', pause: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 2h4v14H3zM11 2h4v14h-4z"/></svg>' }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
const SIDE = 5.9

const library = await openLibrary('./library')
const { groups, objects } = library.catalog
const canvas = $('canvas')
const fail = (text) => { $('problem').textContent = text; $('problem').hidden = false }

let stage
try { stage = createStage(canvas) } catch (e) { fail('This page needs WebGL 2. Turn on hardware acceleration in your browser settings, then reload.'); throw e }
const orbit = new OrbitControls(stage.camera, canvas)
Object.assign(orbit, { enableDamping: !calm, dampingFactor: 0.09, enablePan: false, minDistance: 2.4, maxDistance: 11, maxPolarAngle: Math.PI / 2 - 0.02 })
const sound = createSound((name) => library.url(`sounds/${name}.wav`))

let object, entry, request = 0, dirty = true, demoAt = 0, plays = new Map(), hand = null, rewind = false
const kept = new Map()

// Library
const cards = new Map()
for (const g of groups) {
  const ul = make('ul')
  for (const o of objects.filter((x) => x.group === g)) {
    const a = make('a', { href: `#${o.id}` }, make('img', { src: `./thumbs/${o.id}.jpg`, alt: '', loading: 'lazy', width: 300, height: 240 }), o.name)
    cards.set(o.id, a)
    ul.append(make('li', {}, a))
  }
  $('list').append(make('section', {}, make('h2', { textContent: g }), ul))
}
const none = make('p', { id: 'none', hidden: true })
$('list').append(none)
$('search').oninput = () => {
  const q = $('search').value.trim().toLowerCase()
  let shown = 0
  for (const o of objects) {
    const hit = !q || [o.name, o.group, o.note, ...o.clips.map((c) => c.label)].join(' ').toLowerCase().includes(q)
    cards.get(o.id).parentElement.hidden = !hit
    shown += hit
  }
  for (const s of $('list').querySelectorAll('section')) s.hidden = !s.querySelector('li:not([hidden])')
  none.hidden = shown > 0
  none.textContent = `Nothing matches “${$('search').value.trim()}”. Try door, lock or lever.`
}
const drawer = (open) => { $('library').classList.toggle('open', open); $('browse').setAttribute('aria-expanded', open); if (open) $('shut').focus(); else if (getComputedStyle($('browse')).display !== 'none') $('browse').focus() }
$('browse').onclick = () => drawer(true)
$('shut').onclick = () => drawer(false)
$('list').onclick = (e) => { if (e.target.closest('a') && $('library').classList.contains('open')) drawer(false) }

function frame() {
  const aspect = stage.camera.aspect, yaw = (entry.view.yaw * Math.PI) / 180, pitch = (entry.view.pitch * Math.PI) / 180
  const d = SIDE * Math.max(1.06, 1.42 / aspect), y = stage.current.height * (entry.view.lift ?? 0.47) - 0.02
  orbit.target.set(0, y, 0)
  stage.camera.position.set(Math.sin(yaw) * Math.cos(pitch) * d, y + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d)
  orbit.update()
}

async function open(id) {
  const mine = ++request
  entry = objects.find((o) => o.id === id) ?? objects.find((o) => o.id === 'vault')
  $('name').textContent = entry.name
  $('note').textContent = entry.note
  document.title = `${entry.name} in Latchwork`
  canvas.setAttribute('aria-label', `${entry.name}, 3D model`)
  for (const [k, a] of cards) k === entry.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')
  cards.get(entry.id).scrollIntoView({ block: 'nearest' })
  try {
    const next = kept.get(entry.id) ?? (await library.load(entry.id))
    if (mine !== request) return kept.has(next.entry.id) || next.dispose()
    kept.delete(entry.id)
    kept.set(entry.id, next)
    for (const [k, o] of kept) { if (kept.size <= 5) break; if (o !== next) { kept.delete(k); o.dispose() } }
    $('problem').hidden = true
    object = next
    object.cancel()
    object.setState(entry.start)
    if (!object.heard) { object.heard = true; object.on('event', heard); object.on('state', refresh); object.on('end', () => { demoAt = performance.now() + 750; refresh() }) }
    stage.show(object.root, entry)
    hand = null
    rewind = false
    plays = new Map()
    demoAt = performance.now() + 700
    frame()
    refresh()
  } catch (e) {
    console.error(e)
    if (mine === request) fail(`${entry.name} did not load. Check your connection and choose it again.`)
  }
}
function heard(e) {
  if (!e.sound || !byHand) return say(e.label)
  sound.play(e.sound, e.gain)
  say(e.label)
}
let hush
function say(text) {
  $('said').textContent = text
  $('said').classList.add('on')
  clearTimeout(hush)
  hush = setTimeout(() => $('said').classList.remove('on'), 60)
}

// Controls
let byHand = false
const nice = (s) => s[0].toUpperCase() + s.slice(1)
function refresh() {
  dirty = true
  const free = !object.clip || object.clip.loop
  $('states').replaceChildren(...entry.states.map((s) => { const li = make('li', { textContent: nice(s) }); if (s === object.state) li.setAttribute('aria-current', 'true'); return li }))
  const had = document.activeElement?.parentElement === $('actions') ? document.activeElement.dataset.clip : null
  const list = object.available.filter((c) => !c.loop)
  $('actions').replaceChildren(...list.map((c) => {
    const b = make('button', { textContent: c.label, title: c.note, onclick: () => press(c.id) })
    b.dataset.clip = c.id
    b.setAttribute('aria-disabled', !free)
    return b
  }))
  if (had) ($('actions').querySelector(`[data-clip="${had}"]`) ?? $('actions').firstChild)?.focus()
  const c = object.clip
  $('ticks').replaceChildren(...(c?.events ?? []).map((e) => { const i = make('i', { title: e.label }); i.style.left = `${(e.time / c.duration) * 100}%`; return i }))
  $('scrub').disabled = !c
  $('back').setAttribute('aria-disabled', !c)
}
function touch() {
  byHand = true
  $('demo').checked = false
  $('hint').classList.add('done')
  sound.wake()
}
function press(id) {
  touch()
  if (rewind || (object.clip && !object.clip.loop)) return
  object.play(id)
  refresh()
}
$('play').onclick = () => {
  touch()
  if (object.clip) object.playing = !object.playing
  else { const c = object.available.find((x) => !x.loop); if (c) object.play(c.id) }
  refresh()
}
// Moves one frame at a time. From rest, a step forward begins the first available clip.
function step(way) {
  if (!object || rewind || hand) return
  touch()
  if (!object.clip) {
    const c = way > 0 && object.available[0]
    if (!c || !object.play(c.id)) return
  }
  object.playing = false
  const { duration } = object.clip, f = Math.round(object.time * 60) + way
  // Past the last frame the clip lands on its state as usual.
  if (f / 60 >= duration - 1e-4) { object.seek(duration); object.playing = true }
  else object.seek(Math.max(0, f / 60), { silent: way < 0 })
  refresh()
}
$('back').onclick = () => step(-1)
$('next').onclick = () => step(1)
$('home').onclick = () => { if (object) { frame(); dirty = true } }
$('full').hidden = !document.fullscreenEnabled
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})
document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; $('full').setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen'); $('full').title = on ? 'Leave full screen (F)' : 'Full screen (F)' })
$('scrub').oninput = () => { touch(); if (object.clip) { object.playing = false; object.seek((($('scrub').value / 1000) * object.clip.duration), { silent: true }); dirty = true } }
$('demo').checked = !calm
$('demo').onchange = () => { byHand = false; demoAt = 0; if (object?.clip) object.playing = true }
$('sound').onchange = () => { sound.enabled = $('sound').checked; sound.wake() }

// Working the object by hand: a drag scrubs its first available clip.
const caster = new T.Raycaster(), spot = new T.Vector2()
function reaches(e) {
  if (!object) return false
  const r = canvas.getBoundingClientRect()
  spot.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2)
  caster.setFromCamera(spot, stage.camera)
  return caster.intersectObject(object.root, true).length > 0
}
canvas.addEventListener('pointerdown', (e) => {
  if (e.button || hand || !reaches(e) || rewind) return
  const c = object.clip
  if (c && !c.loop && object.playing && !$('demo').checked) return
  e.stopImmediatePropagation()
  touch()
  if (c && !c.loop) object.cancel()
  hand = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, clip: null, was: 0 }
  canvas.setPointerCapture(e.pointerId)
  refresh()
}, { capture: true })
canvas.addEventListener('pointermove', (e) => {
  if (!hand) { if (e.pointerType === 'mouse' && !e.buttons) canvas.classList.toggle('reach', reaches(e)); return }
  if (e.pointerId !== hand.id) return
  hand.far = Math.hypot(e.clientX - hand.x, e.clientY - hand.y)
  if (hand.far > 6 && !hand.clip) {
    const c = object.available.find((x) => !x.loop)
    if (c && object.play(c.id)) { hand.clip = c; if (object.clip === c) object.playing = false; refresh() }
  }
  if (hand.clip && object.clip === hand.clip) { object.seek((Math.max(0, hand.far - 6) / Math.min(420, canvas.clientHeight * 0.6)) * hand.clip.duration); dirty = true }
})
function letGo(e) {
  if (!hand || e.pointerId !== hand.id) return
  const h = hand
  hand = null
  if (!h.clip) { if (e.type === 'pointerup' && h.far <= 6) { const c = object.available.find((x) => !x.loop); if (c) object.play(c.id); refresh() } return }
  if (object.clip !== h.clip) return
  if (object.time / h.clip.duration > 0.22) object.playing = true
  else rewind = true
  refresh()
}
canvas.addEventListener('pointerup', letGo)
canvas.addEventListener('pointercancel', letGo)
canvas.addEventListener('dblclick', (e) => { if (!reaches(e)) frame() })
orbit.addEventListener('start', () => $('hint').classList.add('done'))
orbit.addEventListener('change', () => (dirty = true))

addEventListener('keydown', (e) => {
  if (e.target.matches?.('input:not([type=checkbox]):not([type=range]), dialog *') || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key === 'Escape' && $('library').classList.contains('open')) return drawer(false)
  if (e.key === ' ' && !e.target.closest('button, a, input')) { e.preventDefault(); $('play').click() }
  const tap = { ',': 'back', '.': 'next', r: 'home', f: 'full' }[e.key.toLowerCase()]
  if (tap && !$('dialog').open) $(tap).click()
  if (/^[1-9]$/.test(e.key)) $('actions').children[e.key - 1]?.click()
  if (e.target === canvas && e.key.startsWith('Arrow')) {
    e.preventDefault()
    const s = new T.Spherical().setFromVector3(stage.camera.position.clone().sub(orbit.target))
    s.theta += e.key === 'ArrowLeft' ? -0.12 : e.key === 'ArrowRight' ? 0.12 : 0
    s.phi = Math.min(1.55, Math.max(0.15, s.phi + (e.key === 'ArrowUp' ? -0.1 : e.key === 'ArrowDown' ? 0.1 : 0)))
    stage.camera.position.setFromSpherical(s).add(orbit.target)
    orbit.update()
  }
})

// Downloads
const size = (n) => (n > 1e6 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`)
let jsonUrl
$('export').onclick = () => {
  if (!entry) return
  URL.revokeObjectURL(jsonUrl)
  const { rate, units, up, front } = library.catalog
  const text = JSON.stringify({ schema: 'latchwork/1', rate, units, up, front, ...entry }, null, 2)
  jsonUrl = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const used = [...new Set(entry.clips.flatMap((c) => c.events.map((e) => e.sound).filter(Boolean)))].sort()
  const file = (href, name, label, detail) => make('a', { className: 'file', href, download: name }, label, make('span', { textContent: detail }))
  const [w, h, d] = [0, 1, 2].map((i) => (entry.bounds[1][i] - entry.bounds[0][i]).toFixed(2))
  $('dialogName').textContent = `Download the ${entry.name.toLowerCase()}`
  $('files').replaceChildren(
    file(library.url(entry.file), entry.file, `Model with ${entry.clips.length} clips`, `GLB, ${size(entry.bytes)}`),
    file(jsonUrl, `${entry.id}.json`, 'States, events and colliders', `JSON, ${size(text.length)}`),
    make('p', { textContent: `${entry.triangles.toLocaleString('en')} triangles, ${entry.parts.length} parts. Real size in meters, ${w} × ${h} × ${d} across all states. MIT license.` }),
    make('h3', { textContent: 'Sounds for this object' }), make('div', { className: 'wavs' }, ...used.map((s) => make('a', { href: library.url(`sounds/${s}.wav`), download: `${s}.wav`, textContent: `${s}.wav` }))),
    make('h3', { textContent: 'Use it in three.js' }), make('pre', { tabIndex: 0, textContent: `const library = await openLibrary('/latchwork/library')\nconst object = await library.load('${entry.id}')\nscene.add(object.root)\nobject.play('${entry.clips[0].id}') // ${entry.clips[0].from} to ${entry.clips[0].to}\nobject.on('event', (e) => playSound(e.sound))\n// each frame: object.update(delta)` })
  )
  $('dialog').showModal()
}
$('dialog').onclick = (e) => e.target === $('dialog') && $('dialog').close()

// Frame loop. Nothing renders while nothing moves.
let ratio = Math.min(devicePixelRatio, 2), slowFrames = 0
const fit = () => {
  const w = $('stage').clientWidth, h = $('stage').clientHeight
  // On wide screens the object sits right of center, clear of the title.
  if (w > 760) stage.camera.setViewOffset(w, h, -w * 0.075, 0, w, h)
  else stage.camera.clearViewOffset()
  stage.resize(w, h, ratio)
  dirty = true
}
new ResizeObserver(() => { const a = stage.camera.aspect; fit(); if (object && Math.abs(stage.camera.aspect - a) > 0.05) frame() }).observe($('stage'))
fit()
let last = performance.now(), shown = ''
function tick(now) {
  requestAnimationFrame(tick)
  const real = (now - last) / 1000, dt = Math.min(0.05, real)
  last = now
  if (!object) return
  if ($('demo').checked && !hand && !document.hidden && !$('dialog').open && now > demoAt && (!object.clip || object.clip.loop)) {
    const c = object.available.filter((x) => !x.loop).sort((a, b) => (plays.get(a.id) ?? 0) - (plays.get(b.id) ?? 0))[0]
    if (c && (!object.clip || now > demoAt + 4200)) { plays.set(c.id, (plays.get(c.id) ?? 0) + 1); object.play(c.id); demoAt = now + 750; refresh() }
  }
  const before = object.clip, t = object.time
  if (rewind) { if (object.time < 0.01) { rewind = false; object.cancel(); refresh() } else { object.seek(object.time - Math.max(0.6, object.time * 6) * dt, { silent: true }); dirty = true } }
  object.speed = +document.querySelector('[name=speed]:checked').value
  object.update(dt)
  if (object.clip !== before) refresh()
  if (object.time !== t) dirty = true
  orbit.update()
  const c = object.clip, at = c ? object.time / c.duration : 0
  if (c && document.activeElement !== $('scrub') || !c) $('scrub').value = at * 1000
  $('scrub').style.setProperty('--at', `${at * 100}%`)
  $('clock').textContent = c ? `${object.time.toFixed(2)} of ${c.duration.toFixed(2)} s` : 'Ready'
  const face = c && object.playing ? 'pause' : 'play'
  if (face !== shown) { shown = face; $('play').innerHTML = icon[face]; $('play').setAttribute('aria-label', nice(face)) }
  if (!dirty) return
  dirty = false
  stage.render()
  // Trade sharpness for smoothness on slower machines.
  slowFrames = real > 0.03 && real < 0.2 ? slowFrames + 1 : Math.max(0, slowFrames - 0.5)
  if (slowFrames > 40 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); slowFrames = 0; fit() }
}
requestAnimationFrame(tick)
addEventListener('hashchange', () => open(location.hash.slice(1)))
await open(location.hash.slice(1) || 'vault')

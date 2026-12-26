// Latchwork for three.js. Loads an object, tracks its state and reports events as clips play.
import { AnimationClip, AnimationMixer, Group, LoopOnce } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

/** Wraps a loaded glTF and its catalog entry in a small state machine. */
export class LatchworkObject {
  #mixer
  #actions = new Map()
  #handlers = { event: new Set(), state: new Set(), end: new Set() }
  #next = null

  constructor(gltf, entry) {
    this.entry = entry
    this.root = new Group()
    this.root.name = entry.id
    this.root.add(gltf.scene)
    this.scene = gltf.scene
    this.state = entry.start
    this.clip = null
    this.time = 0
    this.speed = 1
    this.playing = false
    this.#mixer = new AnimationMixer(gltf.scene)
    for (const c of entry.clips) {
      const clip = AnimationClip.findByName(gltf.animations, c.id)
      if (!clip) throw new Error(`${entry.id}.glb has no clip named ${c.id}`)
      const action = this.#mixer.clipAction(clip)
      action.setLoop(LoopOnce)
      action.clampWhenFinished = true
      this.#actions.set(c.id, action)
    }
  }

  /** Listens for 'event', 'state' or 'end'. Returns a function that stops listening. */
  on(type, handler) {
    const set = this.#handlers[type]
    if (!set) throw new Error(`Unknown listener type: ${type}`)
    set.add(handler)
    return () => set.delete(handler)
  }
  #emit(type, value) {
    for (const h of this.#handlers[type]) h(value)
  }

  /** Clips that can start from the current state. */
  get available() {
    return this.entry.clips.filter((c) => c.from === this.state)
  }

  /**
   * Starts a clip. Returns false when the object is busy or in the wrong state.
   * A looping clip finishes its turn first, so the hand-over has no seam.
   */
  play(id) {
    const clip = this.entry.clips.find((c) => c.id === id)
    if (!clip) throw new Error(`${this.entry.id} has no clip named ${id}`)
    if (clip.from !== this.state) return false
    if (this.clip) {
      if (!this.clip.loop || this.clip.id === id) return false
      this.#next = id
      return true
    }
    this.#begin(clip)
    return true
  }
  #begin(clip, time = 0) {
    this.#pose(clip, time)
    this.clip = clip
    this.time = time
    this.playing = true
  }
  #pose(clip, time) {
    const action = this.#actions.get(clip.id)
    if (this.clip?.id !== clip.id) this.#mixer.stopAllAction()
    action.enabled = true
    action.paused = false
    action.play()
    action.time = Math.min(time, action.getClip().duration)
    this.#mixer.update(0)
  }

  /** Moves the current clip to a time in seconds. Events in between fire only when moving forward. */
  seek(time, { silent = false } = {}) {
    if (!this.clip) return
    const before = this.time
    this.time = Math.min(this.clip.duration, Math.max(0, time))
    this.#pose(this.clip, this.time)
    if (!silent) for (const e of this.clip.events) if (e.time >= before && e.time < this.time) this.#emit('event', { ...e, clip: this.clip.id })
  }

  /** Abandons the current clip and returns to the state it started from. */
  cancel() {
    if (!this.clip) return
    this.#pose(this.clip, 0)
    this.clip = null
    this.time = 0
    this.playing = false
    this.#next = null
  }

  /** Jumps to a named state without playing anything. */
  setState(name) {
    if (!this.entry.states.includes(name)) throw new Error(`${this.entry.id} has no state named ${name}`)
    const into = this.entry.clips.find((c) => c.to === name)
    const clip = into ?? this.entry.clips.find((c) => c.from === name)
    this.#pose(clip, into ? clip.duration : 0)
    this.clip = null
    this.time = 0
    this.playing = false
    this.#next = null
    this.#enter(name)
  }
  #enter(name) {
    if (this.state !== name) {
      this.state = name
      this.#emit('state', name)
    }
    const idle = this.entry.clips.find((c) => c.loop && c.from === name)
    if (idle && !this.clip) this.#begin(idle)
  }

  /** Call once per frame with the elapsed seconds. */
  update(delta) {
    let left = this.playing ? delta * this.speed : 0
    for (let guard = 0; left > 0 && this.clip && this.playing && guard < 8; guard++) {
      const clip = this.clip,
        step = Math.min(left, clip.duration - this.time)
      this.seek(this.time + step)
      left -= step
      if (this.time < clip.duration - 1e-6) break
      const next = this.#next && this.entry.clips.find((c) => c.id === this.#next)
      this.#next = null
      if (clip.loop && !next) {
        this.time = 0
        this.#pose(clip, 0)
        continue
      }
      this.clip = null
      this.time = 0
      this.playing = false
      if (next) this.#begin(next)
      else {
        this.#enter(clip.to)
        this.#emit('end', clip.id)
      }
    }
  }

  /** Frees geometry, materials and textures. */
  dispose() {
    this.#mixer.stopAllAction()
    this.root.removeFromParent()
    this.scene.traverse((m) => {
      if (!m.isMesh) return
      m.geometry.dispose()
      for (const v of Object.values(m.material)) if (v?.isTexture) v.dispose()
      m.material.dispose()
    })
  }
}

/** Reads the catalog and returns a loader for objects in the same folder. */
export async function openLibrary(base) {
  const root = String(base).replace(/\/?$/, '/')
  const reply = await fetch(root + 'catalog.json')
  if (!reply.ok) throw new Error(`Could not read ${root}catalog.json (${reply.status})`)
  const catalog = await reply.json(),
    loader = new GLTFLoader()
  return {
    catalog,
    url: (file) => root + file,
    async load(id) {
      const entry = catalog.objects.find((o) => o.id === id)
      if (!entry) throw new Error(`No object named ${id}`)
      return new LatchworkObject(await loader.loadAsync(root + entry.file), entry)
    }
  }
}

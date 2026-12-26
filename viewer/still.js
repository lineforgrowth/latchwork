import { createStage, T } from './stage.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const loader = new GLTFLoader()
const canvas = document.querySelector('canvas'), stage = createStage(canvas, { preserve: true })
let mixer
// Renders one frame: { file, view, clip, time, w, h, zoom, lift }
window.shoot = async (o) => {
  stage.resize(o.w, o.h, 1)
  const gltf = await loader.loadAsync(o.file), it = stage.show(gltf.scene, o)
  mixer = new T.AnimationMixer(gltf.scene)
  if (o.clip) {
    const a = mixer.clipAction(T.AnimationClip.findByName(gltf.animations, o.clip))
    a.setLoop(T.LoopOnce)
    a.clampWhenFinished = true
    a.play()
    mixer.setTime(Math.min(o.time, a.getClip().duration - 1e-4))
  }
  const yaw = (o.view.yaw * Math.PI) / 180, pitch = (o.view.pitch * Math.PI) / 180, d = (o.view.distance ?? 1) * 6.1 / (o.zoom ?? 1), y = it.height * (o.view.lift ?? 0.47)
  stage.camera.position.set(Math.sin(yaw) * Math.cos(pitch) * d + (o.shift ?? 0), y + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d)
  stage.camera.lookAt(o.shift ?? 0, y, 0)
  stage.render()
  return canvas.toDataURL(o.type ?? 'image/jpeg', 0.92)
}
// Renders a clip sequence from one loaded object: { file, view, bounds, w, h, fps, plan: [[clip, hold], ...] }
window.film = async (o) => {
  stage.resize(o.w, o.h, 1)
  const gltf = await loader.loadAsync(o.file), it = stage.show(gltf.scene, o), m = new T.AnimationMixer(gltf.scene), out = []
  const yaw = (o.view.yaw * Math.PI) / 180, pitch = (o.view.pitch * Math.PI) / 180, d = 6.1 / 1.22, y = it.height * (o.view.lift ?? 0.47)
  stage.camera.position.set(Math.sin(yaw) * Math.cos(pitch) * d, y + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d)
  stage.camera.lookAt(0, y, 0)
  for (const [name, hold] of o.plan) {
    m.stopAllAction()
    const a = m.clipAction(T.AnimationClip.findByName(gltf.animations, name)), length = a.getClip().duration
    a.setLoop(T.LoopOnce)
    a.clampWhenFinished = true
    a.play()
    for (let t = 0; t < length + hold; t += 1 / o.fps) {
      a.time = Math.min(t, length - 1e-4)
      m.update(0)
      stage.render()
      out.push(canvas.toDataURL('image/jpeg', 0.9))
    }
  }
  return out
}
// Arranges several objects at chosen scales: [id, x, z, height, yaw, clip, time]
const cast = [
  ['vault', 0.1, -1.9, 2.05, 6, 'open', 1.5], ['drawbridge', -3.1, -2.9, 2.6, 24, 'lower', 2.3], ['blast_door', 3.15, -2.7, 2.1, -22, 'open', 1.05],
  ['scissor_lift', 2.0, -0.7, 1.55, -26, 'raise', 9], ['chest', -0.95, 0.5, 0.98, 20, 'open', 9], ['lever', 0.42, 0.75, 0.92, 14, 'pull', 0.42], ['padlock', -2.25, 0.75, 0.86, 30, 'unlock', 9],
  ['combination_lock', 1.42, 1.15, 0.6, -20, 'enter', 9], ['gear_engine', -2.0, -0.85, 1.0, 22, 'run', 0.4], ['guarded_button', -0.15, 1.75, 0.36, 24, 'lift', 9], ['valve', 3.15, 0.15, 0.9, -34, 'open', 2]
]
async function gather(objects) {
  if (stage.current) stage.holder.clear()
  for (const [id, x, z, height, yaw, clip, time] of cast) {
    const o = objects.find((v) => v.id === id), gltf = await loader.loadAsync(`/library/${o.file}`), root = new T.Group()
    const m = new T.AnimationMixer(gltf.scene), a = m.clipAction(T.AnimationClip.findByName(gltf.animations, clip))
    a.play()
    m.setTime(Math.min(time, a.getClip().duration - 1e-4))
    gltf.scene.traverse((n) => { if (n.isMesh) n.castShadow = n.receiveShadow = true })
    gltf.scene.updateMatrixWorld(true)
    const b = new T.Box3().setFromObject(gltf.scene, true), s = height / (b.max.y - b.min.y), c = b.getCenter(new T.Vector3())
    gltf.scene.position.set(-c.x, -b.min.y, -c.z)
    root.add(gltf.scene)
    root.scale.setScalar(s)
    root.rotation.y = (yaw * Math.PI) / 180
    root.position.set(x, 0, z)
    stage.holder.add(root)
  }
  stage.wide()
  stage.camera.fov = 24
}
window.cover = async (objects) => {
  stage.resize(1800, 945, 1)
  await gather(objects)
  stage.camera.position.set(0.1, 2.3, 10.1)
  stage.camera.lookAt(0.1, 0.8, 0)
  stage.camera.updateProjectionMatrix()
  stage.render()
  return canvas.toDataURL('image/png')
}
// Trailer shots are drawn on a second canvas so captions sit on top of the picture.
const sheet = document.createElement('canvas'), pen = sheet.getContext('2d')
let shot, lettered = false
const ease = (x) => x * x * (3 - 2 * x), mix = (a, b, x) => a + (b - a) * x, clamp = (x) => Math.min(1, Math.max(0, x))
window.openShot = async (o) => {
  if (!lettered) document.fonts.add(await new FontFace('Archivo', 'url(/node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2)', { weight: '100 900', stretch: '62% 125%' }).load())
  lettered = true
  sheet.width = o.w
  sheet.height = o.h
  stage.resize(o.w, o.h, 1)
  if (o.finale) { stage.camera.clearViewOffset(); await gather(o.objects); shot = { o }; return }
  const gltf = await loader.loadAsync(o.file), it = stage.show(gltf.scene, o), m = new T.AnimationMixer(gltf.scene)
  // Objects sit right of center, clear of the captions.
  stage.camera.setViewOffset(o.w, o.h, -o.w * 0.075, 0, o.w, o.h)
  shot = { o, it, m, clip: (name) => { const a = m.clipAction(T.AnimationClip.findByName(gltf.animations, name)); a.setLoop(T.LoopOnce); a.clampWhenFinished = true; return a } }
}
const words = (text, x, y, size, weight, stretch, color = '#15231d') => { pen.font = `${weight} ${size}px Archivo`; pen.fontStretch = stretch; pen.fillStyle = color; pen.fillText(text, x, y) }
window.shotFrames = (from, to) => {
  const { o, it, m, clip } = shot, out = []
  for (let f = from; f < to; f++) {
    const t = f / o.fps, k = t / o.seconds
    if (o.finale) {
      stage.camera.position.set(mix(-0.5, 0.1, ease(k)), 2.3, mix(12, 11.1, ease(k)))
      stage.camera.lookAt(0.1, 0.68, 0)
    } else {
      const now = o.plan.findLast((p) => t >= p.at) ?? o.plan[0], a = clip(now.clip)
      if (!a.isRunning() || shot.name !== now.clip) { m.stopAllAction(); a.play(); shot.name = now.clip }
      const at = now.start + Math.max(0, t - now.at)
      a.enabled = true
      a.paused = false
      a.time = now.loop ? at % now.duration : Math.min(at, now.duration - 1e-4)
      m.update(0)
      const yaw = (mix(o.yaw[0], o.yaw[1], ease(k)) * Math.PI) / 180, pitch = (o.pitch * Math.PI) / 180, d = 6.1 / mix(o.zoom[0], o.zoom[1], ease(k)), y = it.height * o.lift
      stage.camera.position.set(Math.sin(yaw) * Math.cos(pitch) * d, y + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d)
      stage.camera.lookAt(0, y, 0)
      shot.state = !now.loop && at >= now.lands ? now.to : now.from
    }
    stage.render()
    pen.globalAlpha = 1
    pen.drawImage(canvas, 0, 0, o.w, o.h)
    const u = o.w / 1920
    if (o.title) { pen.globalAlpha = ease(clamp((t - 0.35) / 0.3)); words('Latchwork', 96 * u, 190 * u, 128 * u, 760, 'expanded'); words('24 animated objects for games', 102 * u, 250 * u, 40 * u, 480, 'normal'); pen.globalAlpha = 1 }
    if (o.finale) {
      pen.globalAlpha = ease(clamp((t - 0.25) / 0.35))
      words('Latchwork', 96 * u, 1000 * u, 104 * u, 760, 'expanded')
      pen.textAlign = 'right'
      words('Free for any game', 1824 * u, 952 * u, 40 * u, 680, 'normal')
      words('lineforgrowth.github.io/latchwork', 1824 * u, 1000 * u, 34 * u, 460, 'normal')
      pen.textAlign = 'left'
    } else {
      words(o.name, 96 * u, 962 * u, 40 * u, 480, 'normal')
      words(shot.state[0].toUpperCase() + shot.state.slice(1), 94 * u, 1022 * u, 62 * u, 760, 'expanded')
    }
    pen.globalAlpha = 1
    out.push(sheet.toDataURL('image/jpeg', 0.94))
  }
  return out
}
window.ready = true

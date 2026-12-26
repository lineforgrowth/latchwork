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
window.cover = async (objects) => {
  stage.resize(1800, 945, 1)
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
  stage.camera.position.set(0.1, 2.3, 10.1)
  stage.camera.lookAt(0.1, 0.8, 0)
  stage.camera.updateProjectionMatrix()
  stage.render()
  return canvas.toDataURL('image/png')
}
window.ready = true

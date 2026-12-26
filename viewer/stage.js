import * as T from 'three'
import { createOcclusion } from './occlusion.js'
export { T }

function studioLight(renderer) {
  const room = new T.Scene(), pm = new T.PMREMGenerator(renderer)
  room.background = new T.Color(0.34, 0.39, 0.37)
  const card = (color, power, at, w, h) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }))
    m.position.set(...at)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  card('#fff3df', 7, [-4, 5, 3], 5, 3)
  card('#ffffff', 5, [5, 2.5, 2.5], 1.1, 6)
  card('#dff2ff', 6, [2, 4, -5], 6, 1.6)
  card('#ffe2b8', 3.5, [-5, 0.5, -2], 1, 5)
  card('#f4fff9', 2.2, [0, 1.5, 6.5], 4, 1)
  card('#2f4a41', 1, [0, -5, 0], 14, 14)
  const env = pm.fromScene(room, 0.03).texture
  pm.dispose()
  return env
}
function backdrop() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 640
  const g = c.getContext('2d'), f = g.createRadialGradient(540, 270, 30, 512, 330, 720)
  for (const [p, color] of [[0, '#b4cbbf'], [0.35, '#9cb8ab'], [0.7, '#7d9e90'], [1, '#5f8173']]) f.addColorStop(p, color)
  g.fillStyle = f
  g.fillRect(0, 0, 1024, 640)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}

export function createStage(canvas, { preserve = false, quality = true } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: !quality, powerPreference: 'high-performance', preserveDrawingBuffer: preserve })
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, 0.5, 40)
  scene.environment = studioLight(renderer)
  scene.environmentIntensity = 0.92
  const key = new T.DirectionalLight('#fff0d8', 3.1)
  key.position.set(-3.2, 5.4, 4.2)
  key.castShadow = true
  key.shadow.mapSize.setScalar(2048)
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 14 })
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.012
  key.shadow.radius = 5
  const rim = new T.DirectionalLight('#cfeaff', 1.7)
  rim.position.set(4, 3.2, -4.5)
  scene.add(key, rim)
  const floor = new T.Mesh(new T.CircleGeometry(14, 48), new T.ShadowMaterial({ color: '#0d1f18', opacity: 0.4 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  const holder = new T.Group()
  scene.add(holder)
  const occlusion = quality ? createOcclusion(renderer) : null
  scene.background = backdrop()
  scene.backgroundIntensity = 0.98
  let current
  return {
    renderer, scene, camera, holder,
    get current() { return current },
    show(model, entry) {
      if (current) holder.remove(current.root)
      const root = new T.Group()
      root.add(model)
      model.traverse((m) => {
        if (!m.isMesh) return
        m.castShadow = m.receiveShadow = true
        m.frustumCulled = false
        for (const map of [m.material.map, m.material.normalMap, m.material.roughnessMap]) if (map) map.anisotropy = 8
        if (m.material.emissive?.r + m.material.emissive?.g > 0.1) m.material.emissiveIntensity = 1.5
      })
      root.updateMatrixWorld(true)
      const box = new T.Box3(new T.Vector3(...entry.bounds[0]), new T.Vector3(...entry.bounds[1])), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3())
      const scale = 1.95 / Math.max(size.y * 1.08, Math.hypot(size.x, size.z) * 0.8)
      root.scale.setScalar(scale)
      root.position.set(-mid.x * scale, -box.min.y * scale, -mid.z * scale)
      holder.add(root)
      current = { root, entry, size, height: size.y * scale, scale }
      return current
    },
    // Widens the shadow area for scenes with several objects.
    wide() {
      Object.assign(key.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 0.1, far: 18 })
      key.shadow.camera.updateProjectionMatrix()
      key.position.multiplyScalar(1.3)
    },
    resize(w, h, ratio = 1) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
      occlusion?.setSize(Math.round(w * ratio), Math.round(h * ratio))
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    },
    render: () => (occlusion ? occlusion.render(scene, camera) : renderer.render(scene, camera))
  }
}

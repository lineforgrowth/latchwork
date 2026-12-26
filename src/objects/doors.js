import { arc, around, bolt, box, circle, cyl, extrude, lathe, rect, rivet, row, signal, torus, tube, link } from '../kit.js'
import { layChain } from '../model.js'

const TAU = Math.PI * 2
const vault = {
  id: 'vault', name: 'Vault door', group: 'Doors', texel: 0.8,
  note: 'The wheel draws eight bolts. The door rolls clear of its seat on a carriage before two tonnes start to swing.',
  states: { locked: {}, unlocked: { wheel: -450 }, open: { wheel: -450, roll: 0.42, swing: -108 } },
  build(k) {
    const Y = 1.3
    k.part('frame', null, [0, 0, 0],
      extrude('charcoal', rect(2.9, 2.6, 0, 0, 0.05), 0.4, [0, Y, 0], { holes: [circle(0.99, 64)], c: 0.02 }),
      lathe('steel', [[0.99, 0.2], [1.12, 0.2], [1.14, 0.215], [1.13, 0.235], [1.0, 0.235], [0.975, 0.21], [0.975, -0.2]], [0, Y, 0], { seg: 64, rot: [90, 0, 0] }),
      around(24, (a) => bolt('steel', 0.022, [Math.cos(a) * 1.21, Y + Math.sin(a) * 1.21, 0.2]), 7.5),
      [-1, 1].flatMap((x) => [-1, 1].map((y) => [box('gunmetal', 0.3, 0.3, 0.02, [x * 1.27, Y + y * 1.12, 0.208]), bolt('steel', 0.034, [x * 1.27, Y + y * 1.12, 0.218])])),
      [-0.62, 0.62].map((y) => [cyl('steel', 0.042, 0.62, [-1.29, Y + y, 0.49], { axis: 'z' }), cyl('gunmetal', 0.085, 0.05, [-1.29, Y + y, 0.225], { axis: 'z' }), cyl('gunmetal', 0.062, 0.03, [-1.29, Y + y, 0.8], { axis: 'z' })]))
    k.part('carriage', null, [-1.29, Y, 0.36],
      cyl('gunmetal', 0.06, 1.72, [0, 0, 0], { seg: 20 }),
      [-0.62, 0.62].map((y) => box('gunmetal', 0.17, 0.17, 0.17, [0, y, 0], { c: 0.02 })))
    k.part('door', 'carriage', [0, 0, 0],
      lathe('gunmetal', [[0, -0.42], [0.86, -0.42], [0.88, -0.4], [0.88, -0.27], [0.92, -0.25], [0.92, -0.12], [1.06, -0.12], [1.08, -0.1], [1.08, -0.04], [1.05, -0.01], [0.8, -0.01], [0.77, 0.02], [0.44, 0.02], [0.42, 0.045], [0, 0.045]], [1.29, 0, 0], { seg: 64, rot: [90, 0, 0] }),
      lathe('brass', [[0.775, -0.012], [0.79, 0.006], [0.83, 0.006], [0.845, -0.012]], [1.29, 0, 0], { seg: 64, rot: [90, 0, 0], edge: [1] }),
      around(16, (a) => bolt('steel', 0.03, [1.29 + Math.cos(a) * 0.95, Math.sin(a) * 0.95, -0.01]), 11.25),
      around(8, (a) => box('charcoal', 0.27, 0.12, 0.016, [1.29 + Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.026], { rot: [0, 0, (a * 180) / Math.PI], c: 0.006 }), 22.5),
      around(8, (a) => [-0.09, 0.09].map((d) => bolt('steel', 0.013, [1.29 + Math.cos(a) * (0.6 + d), Math.sin(a) * (0.6 + d), 0.033])), 22.5),
      [-0.4, 0.4].map((y) => [box('gunmetal', 0.72, 0.13, 0.05, [0.4, y, 0.035], { c: 0.014 }), cyl('gunmetal', 0.1, 0.2, [0, y, 0], {}), [0.52, 0.66].map((x) => bolt('steel', 0.024, [x, y, 0.06]))]),
      cyl('steel', 0.13, 0.05, [1.29, 0, 0.068], { axis: 'z', c: 0.012 }))
    k.part('wheel', 'door', [1.29, 0, 0.17],
      torus('steel', 0.3, 0.022, [0, 0, 0.02], { seg: 48, tubeSeg: 12 }),
      cyl('steel', 0.035, 0.16, [0, 0, -0.03], { axis: 'z' }), cyl('brass', 0.075, 0.07, [0, 0, 0.02], { axis: 'z', c: 0.012 }), cyl('steel', 0.032, 0.03, [0, 0, 0.065], { axis: 'z' }),
      around(5, (a) => [tube('steel', [[Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.02], [Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0.03], [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.02]], 0.015, undefined, { steps: 6 }),
        cyl('steel', 0.021, 0.12, [Math.cos(a) * 0.37, Math.sin(a) * 0.37, 0.02], { rot: [0, 0, (a * 180) / Math.PI - 90], c: 0.008 })], 90))
    for (let i = 0; i < 8; i++) k.part(`bolt_${i + 1}`, 'door', [0, 0, 0], cyl('steel', 0.05, 0.24, [0, 0, 0], { c: 0.012 }))
    k.joint('roll', 'carriage', 'tz')
    k.joint('swing', 'door', 'ry')
    k.joint('wheel', 'wheel', 'rz')
  },
  pose(j, get) {
    const r = 0.885 - 0.13 * Math.min(1, -j.wheel / 430)
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TAU, o = get(`bolt_${i + 1}`)
      o.t = [1.29 + Math.cos(a) * r, Math.sin(a) * r, -0.185]
      o.r = [0, 0, (a * 180) / Math.PI - 90]
    }
  },
  rules: [{ when: (j) => j.roll > 0.001, need: (j) => j.wheel <= -430, say: 'bolts are drawn before the door rolls' }, { when: (j) => j.swing < -0.5, need: (j) => j.roll > 0.4, say: 'the plug is clear before the door swings' }],
  touch: [['bolt_', 'frame'], ['bolt_', 'door'], ['wheel', 'door'], ['carriage', 'frame'], ['carriage', 'door']],
  solid: { frame: [[0.46, 2.6, 0.4, [-1.22, 1.3, 0]], [0.46, 2.6, 0.4, [1.22, 1.3, 0]], [2, 0.31, 0.4, [0, 2.445, 0]], [2, 0.31, 0.4, [0, 0.155, 0]]], door: 'box' },
  view: { yaw: 24, pitch: 8 },
  clips: [
    { id: 'unlock', label: 'Unlock', from: 'locked', to: 'unlocked', note: 'The wheel sticks, then spins freely.',
      tracks: { wheel: (t) => t.to(-14, 0.22, 'out').to(-10, 0.14).to(-446, 1.7, 'smooth').to(-450, 0.1).settle(3, 0.4, 5, 7) },
      events: [[0.05, 'Wheel sticks', 'clank', 0.5], [0.5, 'Bolts draw', 'slideMetal'], [2.05, 'Bolts stop', 'thudMetal', 0.8]] },
    { id: 'open', label: 'Swing open', from: 'unlocked', to: 'open', note: 'Slow to start and slow to stop.',
      tracks: { roll: (t) => t.to(0.42, 1.1, 'smooth'), swing: (t) => t.wait(1.05).to(-107, 2.7, 'smooth').to(-109, 0.25, 'out').to(-108, 0.3) },
      events: [[0.05, 'Seal breaks', 'hiss'], [0.3, 'Carriage rolls', 'motor', 0.6], [1.15, 'Door swings', 'groan', 0.8], [2.6, 'Way is clear', null], [3.8, 'Door settles', 'thudMetal', 0.6]] },
    { id: 'close', label: 'Swing shut', from: 'open', to: 'unlocked', note: 'Swings home, then seats.',
      tracks: { swing: (t) => t.to(0, 2.6, 'smooth'), roll: (t) => t.wait(2.6).to(0.03, 0.9, 'smooth').fall(0, 0.09, 0.1, 1) },
      events: [[0.1, 'Door swings', 'groan', 0.8], [2.62, 'Carriage rolls', 'motor', 0.6], [3.58, 'Door seats', 'thudMetal']] },
    { id: 'lock', label: 'Lock', from: 'unlocked', to: 'locked', note: 'Spun hard, stops dead.',
      tracks: { wheel: (t) => t.to(-4, 1.15, 'smooth').to(0, 0.1).settle(2.5, 0.4, 5, 7) },
      events: [[0.2, 'Bolts throw', 'slideMetal'], [1.18, 'Bolts seat', 'thudMetal']] },
    { id: 'locked', label: 'Try the wheel', from: 'locked', to: 'locked', note: 'Two hard pulls against the bolts.',
      tracks: { wheel: (t) => t.to(-9, 0.12, 'out').settle(3, 0.24, 9, 9).to(-13, 0.12, 'out').to(0, 0.3).settle(1.5, 0.3, 8, 8) },
      events: [[0.12, 'Wheel jams', 'clank'], [0.48, 'Wheel jams again', 'clank']] }
  ]
}

const plank = {
  id: 'door', name: 'Plank door', group: 'Doors', texel: 0.9,
  note: 'The ring lifts a drop latch off its keeper, then the leaf drags on its straps.',
  states: { closed: {}, open: { swing: -104 } },
  build(k) {
    k.part('frame', null, [0, 0, 0],
      [-1, 1].map((x) => box('walnut', 0.13, 2.12, 0.16, [x * 0.567, 1.06, -0.075], { c: 0.012 })),
      box('walnut', 1.42, 0.16, 0.18, [0, 2.2, -0.075], { c: 0.014 }),
      box('stone', 1.4, 0.035, 0.3, [0, 0.0175, -0.075], { c: 0.01 }),
      [-0.62, 0.62].map((x) => cyl('oak', 0.018, 0.04, [x * 0.91, 2.2, 0.02], { axis: 'z', seg: 10 })),
      [-0.62, 0.62].flatMap((x) => [0.5, 1.6].map((y) => cyl('oak', 0.016, 0.03, [x * 0.92, y, 0.008], { axis: 'z', seg: 10 }))),
      [0.42, 1.72].map((y) => box('iron', 0.09, 0.16, 0.014, [-0.553, y, 0.012])),
      box('iron', 0.05, 0.13, 0.01, [0.545, 1.04, 0.01]), box('iron', 0.018, 0.075, 0.034, [0.545, 1.035, 0.03]), box('iron', 0.018, 0.028, 0.014, [0.545, 1.066, 0.05]))
    const strap = [[0.03, -0.032], [0.6, -0.018], [0.66, -0.036], [0.74, 0], [0.66, 0.036], [0.6, 0.018], [0.03, 0.032]]
    k.part('leaf', 'frame', [-0.49, 0.045, 0.022],
      row(5, (i) => box('oak', 0.192, 2.04, 0.045, [0.104 + i * 0.194, 1.02, -0.046], { c: 0.006 })),
      [0.25, 1.02, 1.8].map((y) => box('walnut', 0.9, 0.13, 0.026, [0.49, y, -0.081])),
      [0.375, 1.675].map((y) => [extrude('iron', strap, 0.01, [0, y, -0.018]), cyl('iron', 0.017, 0.12, [0, y, 0], { seg: 14 }), [0.09, 0.27, 0.45, 0.62].map((x) => rivet('iron', 0.013, [x, y, -0.013]))]),
      row(5, (i) => [0.25, 1.02, 1.8].map((y) => rivet('iron', 0.009, [0.104 + i * 0.194, y, -0.0235]))),
      extrude('iron', rect(0.075, 0.24, 0.85, 0.99, 0.03), 0.01, [0, 0, -0.018]), [0.9, 1.08].map((y) => rivet('iron', 0.009, [0.85, y, -0.013])),
      cyl('iron', 0.02, 0.026, [0.85, 0.99, -0.005], { axis: 'z' }))
    k.part('ring', 'leaf', [0.85, 0.99, 0.008], torus('iron', 0.052, 0.0085, [0, -0.05, 0.004]), cyl('iron', 0.012, 0.03, [0, 0, 0], { axis: 'z', seg: 12 }))
    k.part('latch', 'leaf', [0.72, 1.02, 0.003], cyl('iron', 0.015, 0.024, [0, 0, 0], { axis: 'z', seg: 12 }), extrude('iron', [[0, -0.014], [0.34, -0.009], [0.34, 0.009], [0, 0.014]], 0.01, [0, 0, 0.003]))
    k.joint('swing', 'leaf', 'ry')
    k.joint('ring', 'ring', 'rz')
    k.joint('latch', 'latch', 'rz')
  },
  rules: [{ when: (j) => j.swing < -0.4, need: (j) => j.latch > 6 || j.swing < -10, say: 'the latch is lifted while the leaf leaves the frame' }],
  solid: { frame: [[0.13, 2.28, 0.16, [-0.567, 1.14, -0.075]], [0.13, 2.28, 0.16, [0.567, 1.14, -0.075]], [1.0, 0.16, 0.16, [0, 2.2, -0.075]]], leaf: 'box' },
  view: { yaw: 22, pitch: 7 },
  clips: [
    { id: 'open', label: 'Open', from: 'closed', to: 'open', note: 'Lift, ease, swing.',
      tracks: { ring: (t) => t.to(38, 0.2, 'out').wait(0.3).to(0, 0.25).settle(-9, 0.6, 3, 5), latch: (t) => t.wait(0.05).to(11, 0.17, 'out').wait(0.75).fall(0, 0.09, 0.25, 1), swing: (t) => t.wait(0.24).to(-3, 0.22, 'in').grind(-101, 1.35, 3, 0.4).to(-105, 0.16, 'out').to(-104, 0.2) },
      events: [[0.12, 'Latch lifts', 'latch'], [0.3, 'Hinges creak', 'creak'], [1.1, 'Way is clear', null], [1.96, 'Leaf stops', 'thudWood', 0.35]] },
    { id: 'close', label: 'Close', from: 'open', to: 'closed', note: 'Swings home and latches.',
      tracks: { swing: (t) => t.to(-12, 0.95, 'inout').to(1.2, 0.17, 'linear').to(0, 0.1), latch: (t) => t.wait(0.6).to(10, 0.12).wait(0.44).fall(0, 0.08, 0.3, 2) },
      events: [[0.05, 'Hinges creak', 'creak', 0.5], [1.12, 'Leaf meets the frame', 'thudWood'], [1.24, 'Latch drops', 'latch']] },
    { id: 'locked', label: 'Try the ring', from: 'closed', to: 'closed', note: 'Barred from the other side.',
      tracks: { ring: (t) => t.to(30, 0.12, 'out').to(8, 0.12).to(32, 0.1, 'out').to(0, 0.2).settle(-8, 0.5, 3, 5), swing: (t) => t.wait(0.1).to(-0.3, 0.05).to(0, 0.05).wait(0.14).to(-0.34, 0.05).to(0, 0.05) },
      events: [[0.12, 'Door holds', 'rattle'], [0.34, 'Door holds again', 'rattle']] },
    { id: 'kick', label: 'Kick in', from: 'closed', to: 'open', note: 'The latch jumps and the leaf hits the wall.',
      tracks: { latch: (t) => t.to(24, 0.06, 'out').wait(0.12).fall(0, 0.2, 0.4, 2), swing: (t) => t.wait(0.02).to(-114, 0.3, 'out').to(-96, 0.26, 'smooth').to(-106, 0.24).to(-104, 0.2), ring: (t) => t.wait(0.05).settle(40, 1, 3, 4) },
      events: [[0.02, 'Latch breaks loose', 'thudWood'], [0.32, 'Leaf hits the wall', 'thudWood', 0.8]] }
  ]
}

const blast = {
  id: 'blast_door', name: 'Blast door', group: 'Doors', texel: 0.8,
  note: 'The rotor unlocks the halves, both leaves back off their seal, then they run into the walls.',
  states: { closed: {}, open: { rotor: 90, slide: 0.86, light: 180 } },
  build(k) {
    const H = 2.16, stripe = (x, y, w, h, z) => row(5, (i) => extrude(i % 2 ? 'ink' : 'yellow', [[i * w / 5, 0], [(i + 1) * w / 5, 0], [(i + 1) * w / 5 + h * 0.55, h], [i * w / 5 + h * 0.55, h]].map(([a, b]) => [a + x, b + y]), 0.006, [0, 0, z], { c: 0.001 }))
    const bezel = signal(k, 'light', null, [0, 2.43, 0.235], 0.045)
    k.part('frame', null, [0, 0, 0],
      [-1, 1].map((s) => [
        [-1, 1].map((z) => extrude('cream', [[0.89, 0], [1.86, 0], [1.86, 2.5], [1.76, 2.6], [0.89, 2.6]].map(([x, y]) => [x * s, y]), 0.07, [0, 0, z * 0.165], { c: 0.012 })),
        box('gunmetal', 0.06, 2.6, 0.27, [s * 1.83, 1.3, 0]),
        [-1, 1].map((z) => [box('gunmetal', 0.045, 2.2, 0.05, [s * 0.895, 1.1, z * 0.2], { c: 0.01 }), box('gunmetal', 0.6, 0.5, 0.02, [s * 1.36, 1.85, z * 0.205]), row(4, (i) => box('ink', 0.46, 0.035, 0.012, [s * 1.36, 1.69 + i * 0.105, z * 0.214])), box('gunmetal', 0.6, 0.9, 0.018, [s * 1.36, 0.75, z * 0.204]), [-1, 1].flatMap((a) => [0.36, 1.14].map((y) => bolt('steel', 0.016, [s * 1.36 + a * 0.25, y, z * 0.212], [z * 90, 0, 0])))])
      ]),
      [-1, 1].map((z) => box('cream', 1.8, 0.44, 0.07, [0, 2.38, z * 0.165], { c: 0.012 })), box('gunmetal', 3.7, 0.05, 0.3, [0, 2.6, 0]),
      box('gunmetal', 0.5, 0.2, 0.03, [0, 2.43, 0.21], { c: 0.01 }), bezel.place([0, 2.43, 0.235]),
      box('gunmetal', 3.72, 0.05, 0.42, [0, -0.025, 0]), box('steel', 3.4, 0.006, 0.02, [0, 0.002, 0]))
    const edge = [[0, 0.02], [0, 0.55], [0.13, 0.68], [0.13, 0.98], [0, 1.11], [0, 1.2], [0, 1.6], [-0.13, 1.73], [-0.13, 1.96], [-0.02, 2.07], [-0.02, H]]
    for (const s of [-1, 1]) {
      const line = edge.map(([x, y]) => [x + s * 0.0025, y]), out = s < 0 ? [[-0.94, H], [-0.94, 0.02]] : [[0.94, H], [0.94, 0.02]]
      k.part(s < 0 ? 'leaf_l' : 'leaf_r', null, [0, 0, 0],
        extrude('charcoal', [...line, ...out], 0.13, [0, 0, 0], { c: 0.012 }),
        [-1, 1].map((z) => [box('gunmetal', 0.52, 0.42, 0.018, [s * 0.58, 1.72, z * 0.068]), box('gunmetal', 0.52, 0.3, 0.018, [s * 0.58, 0.72, z * 0.068]), [-1, 1].flatMap((a) => [0.62, 0.82, 1.56, 1.88].map((y) => bolt('steel', 0.013, [s * 0.58 + a * 0.22, y, z * 0.076], [z * 90, 0, 0]))), stripe(s < 0 ? -0.86 : 0.18, 0.2, 0.55, 0.13, z * 0.067)]))
    }
    k.part('rotor', 'leaf_l', [0.0, 1.29, 0.066],
      cyl('gunmetal', 0.17, 0.03, [0, 0, 0.012], { axis: 'z', seg: 36, c: 0.008 }), torus('steel', 0.145, 0.011, [0, 0, 0.026], { seg: 40 }),
      box('yellow', 0.25, 0.05, 0.022, [0, 0, 0.034]), cyl('steel', 0.036, 0.03, [0, 0, 0.038], { axis: 'z' }), around(4, (a) => bolt('steel', 0.011, [Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0.027]), 45))
    k.joint('left', 'leaf_l', 'tx')
    k.joint('right', 'leaf_r', 'tx')
    k.joint('slide', 'leaf_r', 'sz', 0)
    k.joint('rotor', 'rotor', 'rz')
  },
  drive: (j) => ({ left: -j.slide, right: j.slide }),
  rules: [{ when: (j) => j.slide > 0.001, need: (j) => j.rotor > 88, say: 'the rotor is turned before the leaves part' }],
  solid: { frame: [[0.97, 2.6, 0.4, [-1.375, 1.3, 0]], [0.97, 2.6, 0.4, [1.375, 1.3, 0]], [1.78, 0.44, 0.4, [0, 2.38, 0]]], leaf_l: 'box', leaf_r: 'box' },
  view: { yaw: 20, pitch: 6 },
  clips: [
    { id: 'open', label: 'Open', from: 'closed', to: 'open', note: 'Turn, crack, run.',
      tracks: { rotor: (t) => t.wait(0.1).to(94, 0.32, 'inout').to(90, 0.1), light: (t) => t.wait(0.4).to(180, 0.14), slide: (t) => t.wait(0.56).to(0.03, 0.09, 'out').wait(0.2).to(0.868, 0.72, 'inout').to(0.86, 0.1) },
      events: [[0.12, 'Rotor turns', 'servo'], [0.44, 'Signal turns green', 'beep'], [0.57, 'Seal breaks', 'hiss'], [0.88, 'Leaves run', 'whoosh'], [1.25, 'Way is clear', null], [1.56, 'Leaves stop', 'thudMetal', 0.7]] },
    { id: 'close', label: 'Close', from: 'open', to: 'closed', note: 'Shuts hard and locks.',
      tracks: { light: (t) => t.to(0, 0.14), slide: (t) => t.wait(0.18).to(0.02, 0.66, 'in').to(0, 0.05, 'linear').to(0.004, 0.05).to(0, 0.05), rotor: (t) => t.wait(1.08).to(-4, 0.3, 'inout').to(0, 0.1) },
      events: [[0.02, 'Signal turns red', 'deny', 0.7], [0.2, 'Leaves run', 'whoosh'], [0.86, 'Leaves meet', 'thudMetal'], [1.1, 'Rotor locks', 'servo']] },
    { id: 'denied', label: 'Access denied', from: 'closed', to: 'closed', note: 'The rotor tries and returns.',
      tracks: { rotor: (t) => t.to(16, 0.12, 'out').to(0, 0.14).wait(0.1).to(16, 0.12, 'out').to(0, 0.14).settle(-2, 0.3, 8, 8) },
      events: [[0.05, 'Access denied', 'deny'], [0.13, 'Rotor jams', 'clank', 0.6], [0.5, 'Rotor jams again', 'clank', 0.6]] },
    { id: 'emergency', label: 'Emergency shut', from: 'open', to: 'closed', note: 'A third of the time, with rebound.',
      tracks: { light: (t) => t.to(0, 0.08), slide: (t) => t.wait(0.05).fall(0, 0.24, 0.16, 2), rotor: (t) => t.wait(0.42).to(0, 0.12, 'in').settle(3, 0.3, 9, 8) },
      events: [[0.02, 'Signal turns red', 'deny'], [0.29, 'Leaves slam', 'thudMetal'], [0.54, 'Rotor locks', 'clank']] }
  ]
}

const LIFT = 1.72, PULLEY = [3.86, -0.24, 0.24], GATE = 1.98
const portcullis = {
  id: 'portcullis', name: 'Portcullis', group: 'Doors', texel: 0.6,
  note: 'Two counterweights and a pair of chains. It climbs in hauls and comes down all at once.',
  states: { down: {}, up: { lift: LIFT } },
  build(k) {
    k.part('gatehouse', null, [0, 0, 0],
      [-1, 1].map((s) => [
        row(4, (i) => [box('stone', 0.52 + (i % 2) * 0.04, 0.478, 0.62 + (i % 2) * 0.03, [s * 1.33, 0.24 + i * 0.48, 0], { c: 0.022 }), [-1, 1].map((z) => box('stone', 0.17, 0.478, 0.2, [s * 0.985, 0.24 + i * 0.48, z * 0.2], { c: 0.018 }))]),
        box('stone', 0.5, 0.42, 0.6, [s * 1.33, 2.135, 0], { c: 0.022 }),
        box('walnut', 0.15, 1.72, 0.17, [s * 1.27, 3.2, -0.24], { c: 0.014 }),
        box('walnut', 0.1, 0.75, 0.1, [s * 1.02, 3.72, -0.24], { c: 0.01, rot: [0, 0, s * 43] })
      ]),
      [-1, 1].map((z) => row(5, (i) => box('stone', 0.424, 0.42, 0.21, [(i - 2) * 0.432, 2.135, z * 0.195], { c: 0.02 }))),
      box('walnut', 2.9, 0.17, 0.19, [0, 4.14, -0.24], { c: 0.016 }),
      [-0.62, 0.62].map((x) => [[-0.06, 0.06].map((d) => box('iron', 0.016, 0.34, 0.1, [x + d, 3.93, -0.24])), cyl('steel', 0.02, 0.17, [x, PULLEY[0], -0.24], { axis: 'x', seg: 12 })]))
    const xs = [-0.84, -0.56, -0.28, 0, 0.28, 0.56, 0.84]
    k.part('gate', null, [0, 0, 0],
      xs.map((x) => [box('oak', 0.075, 1.78, 0.07, [x, 1.06, 0], { c: 0.008 }), lathe('iron', [[0, 0.0], [0.045, 0.15], [0.05, 0.19], [0.05, 0.24], [0, 0.24]], [x, 0, 0], { seg: 4, rot: [0, 45, 0] })]),
      [0.42, 0.86, 1.3, 1.74].map((y) => [-1, 1].map((z) => [box('iron', 1.86, 0.06, 0.014, [0, y, z * 0.043]), xs.map((x) => rivet('iron', 0.014, [x, y, z * 0.05], [z * 90, 0, 0]))])),
      box('oak', 1.86, 0.1, 0.09, [0, 1.92, 0], { c: 0.01 }), [-0.62, 0.62].map((x) => box('iron', 0.09, 0.12, 0.11, [x, 1.92, 0])))
    k.joint('lift', 'gate', 'ty')
    ;[-0.62, 0.62].forEach((x, i) => {
      const n = 'lr'[i]
      k.part(`pulley_${n}`, null, [x, PULLEY[0], PULLEY[1]], lathe('iron', [[0.03, -0.045], [0.245, -0.045], [0.25, -0.03], [0.215, -0.012], [0.215, 0.012], [0.25, 0.03], [0.245, 0.045], [0.03, 0.045]], undefined, { seg: 32, rot: [0, 0, 90] }), around(4, (a) => cyl('steel', 0.022, 0.094, [0, Math.cos(a) * 0.13, Math.sin(a) * 0.13], { axis: 'x', seg: 10 })))
      k.joint(`pulley_${n}`, `pulley_${n}`, 'rx')
      k.part(`weight_${n}`, null, [x, 3.2, -0.48], cyl('iron', 0.12, 0.42, [0, -0.29, 0], { c: 0.02, seg: 20 }), torus('iron', 0.04, 0.012, [0, -0.045, 0], { seg: 16 }))
      k.joint(`weight_${n}`, `weight_${n}`, 'ty')
      for (let c = 0; c < 27; c++) c ? k.copies('chain_l_0', `chain_${n}_${c}`, null, [x, 0, 0]) : i ? k.copies('chain_l_0', 'chain_r_0', null, [x, 0, 0]) : k.part('chain_l_0', null, [x, 0, 0], link('iron', 0.158, 0.075, 0.0125))
    })
  },
  drive: (j) => ({ pulley_l: (-j.lift / 0.24) * 57.2958, pulley_r: (-j.lift / 0.24) * 57.2958, weight_l: -j.lift, weight_r: -j.lift }),
  pose(j, get) {
    const [cy, cz, r] = PULLEY, up = cy - GATE
    ;[-0.62, 0.62].forEach((x, i) => {
      const path = (s) => {
        if (s < up) return [x, GATE + s, cz + r]
        const a = (s - up) / r
        if (a < Math.PI) return [x, cy + Math.sin(a) * r, cz + Math.cos(a) * r]
        return [x, cy - (s - up - Math.PI * r), cz - r]
      }
      layChain(get, Array.from({ length: 27 }, (_, c) => `chain_${'lr'[i]}_${c}`), path, 0.06 + j.lift, 0.1205)
    })
  },
  solid: { gatehouse: [[0.72, 2.34, 0.62, [-1.24, 1.17, 0]], [0.72, 2.34, 0.62, [1.24, 1.17, 0]], [1.8, 0.42, 0.62, [0, 2.135, 0]]], gate: 'box' },
  view: { yaw: 27, pitch: 6 },
  clips: [
    { id: 'raise', label: 'Raise', from: 'down', to: 'up', note: 'Four hauls on the winch.',
      tracks: { lift: (t) => { for (let i = 1; i <= 4; i++) t.to((LIFT * i) / 4 + 0.012, 0.52, 'inout').to((LIFT * i) / 4, 0.12).wait(i < 4 ? 0.1 : 0.05); return t } },
      events: [[0.05, 'Chains take the load', 'chain'], [0.78, 'Second haul', 'chain'], [1.52, 'Third haul', 'chain'], [1.6, 'Way is clear', null], [2.26, 'Last haul', 'chain'], [2.86, 'Gate holds', 'clank']] },
    { id: 'drop', label: 'Drop', from: 'up', to: 'down', note: 'Free fall with two bounces.',
      tracks: { lift: (t) => t.wait(0.08).fall(0, 0.6, 0.17, 2) },
      events: [[0.05, 'Chains let go', 'chain'], [0.68, 'Spikes hit stone', 'thudStone']] },
    { id: 'lower', label: 'Lower', from: 'up', to: 'down', note: 'A controlled descent.',
      tracks: { lift: (t) => t.grind(0.02, 2.6, 5, 0.5).fall(0, 0.08, 0.1, 1) },
      events: [[0.05, 'Chains run', 'chain'], [1.3, 'Chains run on', 'chain', 0.7], [2.68, 'Spikes touch down', 'thudStone', 0.5]] },
    { id: 'shake', label: 'Shake', from: 'down', to: 'down', note: 'Someone tests it from below.',
      tracks: { lift: (t) => t.to(0.035, 0.09, 'out').fall(0, 0.08, 0.2, 1).wait(0.08).to(0.05, 0.1, 'out').fall(0, 0.1, 0.25, 2) },
      events: [[0.17, 'Gate knocks', 'rattle'], [0.48, 'Gate knocks again', 'thudStone', 0.4]] }
  ]
}

const hatch = {
  id: 'hatch', name: 'Cellar hatch', group: 'Doors', texel: 1.1,
  note: 'Hauled up by the ring, tipped past vertical and caught by a stay.',
  states: { closed: {}, open: { lid: -106 } },
  build(k) {
    k.part('curb', null, [0, 0, 0],
      [-1, 1].map((s) => [row(3, (i) => box('stone', 0.446, 0.24, 0.17, [(i - 1) * 0.452, 0.12, s * 0.594], { c: 0.018 })), row(2, (i) => box('stone', 0.17, 0.24, 0.5, [s * 0.594, 0.12, (i - 0.5) * 0.506], { c: 0.018 }))]),
      [-1, 1].map((s) => [box('walnut', 1.02, 0.05, 0.05, [0, 0.215, s * 0.487]), box('walnut', 0.05, 0.05, 0.925, [s * 0.487, 0.215, 0])]),
      box('ink', 1.03, 0.004, 1.03, [0, 0.004, 0], { c: 0.001 }),
      [-0.17, 0.17].map((x) => box('oak', 0.05, 0.05, 0.62, [x, 0.13, 0.16], { rot: [-13, 0, 0] })), row(3, (i) => cyl('oak', 0.018, 0.36, [0, 0.085 + i * 0.045, 0.0 + i * 0.19], { axis: 'x', seg: 10 })))
    k.part('lid', 'curb', [0, 0.262, -0.49],
      row(6, (i) => box('oak', 0.158, 0.036, 0.985, [(i - 2.5) * 0.162, 0.002, 0.497])),
      [0.2, 0.8].map((z) => box('walnut', 0.88, 0.028, 0.09, [0, -0.031, z])),
      [-0.32, 0.32].map((x) => [box('iron', 0.055, 0.009, 0.8, [x, 0.024, 0.41]), cyl('iron', 0.015, 0.1, [x, 0.022, 0], { axis: 'x', seg: 12 }), [0.12, 0.35, 0.58, 0.76].map((z) => rivet('iron', 0.012, [x, 0.028, z], [0, 0, 0]))]),
      box('iron', 0.12, 0.008, 0.09, [0, 0.023, 0.86]), cyl('iron', 0.014, 0.05, [0, 0.032, 0.86], { axis: 'x', seg: 12 }))
    k.part('ring', 'lid', [0, 0.034, 0.86], torus('iron', 0.055, 0.008, [0, 0, 0.055], { rot: [90, 0, 0] }))
    k.joint('lid', 'lid', 'rx')
    k.joint('ring', 'ring', 'rx')
  },
  solid: { curb: [[1.36, 0.24, 0.17, [0, 0.12, 0.594]], [1.36, 0.24, 0.17, [0, 0.12, -0.594]], [0.17, 0.24, 1.02, [0.594, 0.12, 0]], [0.17, 0.24, 1.02, [-0.594, 0.12, 0]]], lid: 'box' },
  view: { yaw: 32, pitch: 24 },
  clips: [
    { id: 'open', label: 'Open', from: 'closed', to: 'open', note: 'Heavy first, weightless at the top.',
      tracks: { ring: (t) => t.to(-95, 0.2, 'out').wait(0.95).to(0, 0.5).settle(-14, 0.6, 3, 4), lid: (t) => t.wait(0.22).to(-6, 0.28, 'in').grind(-84, 0.85, 3, 0.35).to(-108, 0.24, 'in').to(-103, 0.12, 'out').to(-106, 0.12) },
      events: [[0.05, 'Ring lifts', 'clank', 0.4], [0.26, 'Boards part', 'creak'], [1.1, 'Way is clear', null], [1.6, 'Stay catches', 'thudWood', 0.6]] },
    { id: 'close', label: 'Close', from: 'open', to: 'closed', note: 'Let go at the top.',
      tracks: { lid: (t) => t.to(-85, 0.34, 'in').fall(0, 0.46, 0.17, 2), ring: (t) => t.wait(0.76).to(-34, 0.08, 'out').fall(0, 0.13, 0.35, 2) },
      events: [[0.05, 'Hinges turn', 'creak', 0.4], [0.8, 'Hatch slams', 'thudWood'], [0.98, 'Ring drops', 'clank', 0.4]] },
    { id: 'knock', label: 'Knock from below', from: 'closed', to: 'closed', note: 'Three blows, each harder.',
      tracks: { lid: (t) => { for (const a of [2, 3.2, 7]) t.wait(0.16).to(-a, 0.05 + a * 0.008, 'out').fall(0, 0.05 + a * 0.012, 0.25, 1); return t.wait(0.1) }, ring: (t) => t.wait(0.18).to(-9, 0.07, 'out').fall(0, 0.09, 0.2, 1).wait(0.1).to(-16, 0.08, 'out').fall(0, 0.11, 0.2, 1).wait(0.14).to(-36, 0.11, 'out').fall(0, 0.14, 0.35, 2) },
      events: [[0.17, 'First knock', 'thudWood', 0.4], [0.46, 'Second knock', 'thudWood', 0.6], [0.82, 'Third knock', 'thudWood']] }
  ]
}
export default [plank, vault, blast, portcullis, hatch]

import { arc, around, box, circle, cyl, extrude, lathe, rect, rivet, bolt, ball, row, signal, torus, tube } from '../kit.js'
import { aim } from '../model.js'

const half = (r, n = 18) => Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * Math.PI) * r, Math.sin((i / n) * Math.PI) * r])
const scatter = (n, f) => row(n, (i) => f((i * 0.618034) % 1, (i * 0.754878) % 1, (i * 0.569841) % 1))

const chest = {
  id: 'chest', name: 'Treasure chest', group: 'Containers', texel: 1.5,
  note: 'The hasp flips clear first. The barrel lid drags on dry hinges, overruns and rocks back onto its stay.',
  states: { closed: {}, open: { hasp: -128, lid: -104 } },
  build(k) {
    const R = 0.27, W = 0.88
    k.part('body', null, [0, 0, 0],
      row(3, (i) => [box('oak', W, 0.118, 0.026, [0, 0.105 + i * 0.121, 0.257]), box('oak', W, 0.118, 0.026, [0, 0.105 + i * 0.121, -0.257])]),
      [-1, 1].map((s) => row(3, (i) => box('oak', 0.026, 0.118, 0.488, [s * 0.427, 0.105 + i * 0.121, 0]))),
      box('walnut', 0.84, 0.03, 0.49, [0, 0.058, 0]),
      [-1, 1].flatMap((x) => [-1, 1].map((z) => [
        box('iron', 0.09, 0.4, 0.012, [x * 0.41, 0.222, z * 0.276]), box('iron', 0.012, 0.4, 0.09, [x * 0.446, 0.222, z * 0.237]),
        box('iron', 0.11, 0.05, 0.11, [x * 0.408, 0.025, z * 0.237], { c: 0.01 }),
        row(3, (i) => [rivet('iron', 0.011, [x * 0.41, 0.09 + i * 0.13, z * 0.282], [z * 90, 0, 0]), rivet('iron', 0.011, [x * 0.452, 0.09 + i * 0.13, z * 0.237], [0, 0, -x * 90])])
      ])),
      [-0.2, 0.2].map((x) => [box('iron', 0.05, 0.372, 0.01, [x, 0.225, 0.274]), box('iron', 0.05, 0.372, 0.01, [x, 0.225, -0.274]), row(3, (i) => rivet('iron', 0.009, [x, 0.09 + i * 0.13, 0.279]))]),
      box('iron', W + 0.024, 0.026, 0.012, [0, 0.4, 0.275]),
      extrude('brass', [[-0.062, -0.075], [0.062, -0.075], [0.07, 0.03], [0.04, 0.062], [-0.04, 0.062], [-0.07, 0.03]], 0.012, [0, 0.318, 0.276]),
      torus('iron', 0.017, 0.006, [0, 0.318, 0.292], { rot: [0, 90, 0], seg: 14 }),
      [[-0.048, -0.06], [0.048, -0.06], [-0.052, 0.024], [0.052, 0.024]].map(([x, y]) => rivet('brass', 0.007, [x, 0.318 + y, 0.281])),
      [-1, 1].map((s) => [box('iron', 0.014, 0.06, 0.18, [s * 0.446, 0.27, 0]), tube('iron', [[0, 0.02, -0.065], [s * 0.03, -0.015, -0.06], [s * 0.036, -0.05, 0], [s * 0.03, -0.015, 0.06], [0, 0.02, 0.065]], 0.009, [s * 0.452, 0.27, 0], { steps: 18 })])
    )
    k.part('loot', 'body', [0, 0.135, 0],
      lathe('gold', [[0.405, 0], [0.33, 0.12], [0.2, 0.185], [0.08, 0.215], [0, 0.22]], [0, 0, 0], { seg: 18 }).place([0, 0, 0]),
      scatter(54, (a, b, c) => {
        const t = a * 6.283, r = 0.06 + 0.19 * Math.sqrt(b), y = 0.235 - 0.45 * r * r * 3.1
        return cyl('gold', 0.025, 0.006, [Math.cos(t) * r * 1.45, y, Math.sin(t) * r * 0.86], { seg: 12, c: 0.0015, rot: [c * 46 - 23, a * 90, b * 46 - 23] })
      })
    )
    // The mound is round, so squeeze it into the box.
    for (const p of k.last().pieces.slice(0, 1)) for (let i = 2; i < p.v.length; i += 9) p.v[i] *= 0.56
    k.part('lid', 'body', [0, 0.416, -0.276],
      row(9, (i) => {
        const a = ((i + 0.5) / 9) * Math.PI
        return box('oak', W, 0.024, 0.0915, [0, Math.sin(a) * (R - 0.012), 0.276 + Math.cos(a) * (R - 0.012)], { rot: [90 - (a * 180) / Math.PI, 0, 0], grain: 0 })
      }),
      [-1, 1].map((s) => extrude('oak', half(R - 0.026), 0.022, [s * 0.427, 0, 0.276], { rot: [0, 90, 0] })),
      [-0.435, -0.2, 0.2, 0.435].map((x) => [
        arc('iron', R - 0.002, R + 0.01, x * x > 0.1 ? 0.034 : 0.05, 0, 180, [x, 0, 0.276], { rot: [0, 90, 0], seg: 20 }),
        row(5, (i) => { const a = ((i + 0.7) / 5.4) * Math.PI; return rivet('iron', 0.009, [x, Math.sin(a) * (R + 0.01), 0.276 + Math.cos(a) * (R + 0.01)], [90 - (a * 180) / Math.PI, 0, 0]) })
      ]),
      [-0.2, 0.2].map((x) => cyl('iron', 0.012, 0.075, [x, 0, -0.004], { axis: 'x', seg: 12 }))
    )
    k.part('hasp', 'lid', [0, 0.046, 0.558],
      cyl('brass', 0.011, 0.09, [0, 0, 0], { axis: 'x', seg: 12 }),
      extrude('brass', rect(0.062, 0.166, 0, -0.088, 0.02), 0.009, [0, 0, 0.006], { holes: [rect(0.018, 0.045, 0, -0.144, 0.008)] }))
    k.joint('lid', 'lid', 'rx')
    k.joint('hasp', 'hasp', 'rx')
  },
  solid: { body: [[0.9, 0.42, 0.03, [0, 0.21, 0.262]], [0.9, 0.42, 0.03, [0, 0.21, -0.262]], [0.03, 0.42, 0.5, [0.435, 0.21, 0]], [0.03, 0.42, 0.5, [-0.435, 0.21, 0]], [0.86, 0.2, 0.5, [0, 0.1, 0]]], lid: 'box' },
  view: { yaw: 28, pitch: 20 },
  clips: [
    { id: 'open', label: 'Open', from: 'closed', to: 'open', note: 'A slow, heavy lift.',
      tracks: { hasp: (t) => t.to(-140, 0.24, 'out').to(-128, 0.16), lid: (t) => t.wait(0.34).to(-9, 0.24, 'in').grind(-101, 1.05, 4, 0.55).to(-107, 0.13, 'out').to(-104, 0.18).settle(1.2, 0.5, 5, 7) },
      events: [[0.02, 'Hasp lifts', 'latch'], [0.36, 'Lid breaks free', 'creak'], [1.68, 'Lid lands on its stay', 'thudWood', 0.7]] },
    { id: 'close', label: 'Close', from: 'open', to: 'closed', note: 'Tips past balance and drops.',
      tracks: { lid: (t) => t.to(-78, 0.42, 'in').fall(0, 0.44, 0.2, 2), hasp: (t) => t.wait(0.8).to(-150, 0.12, 'out').fall(0, 0.2, 0.25, 2) },
      events: [[0.05, 'Lid tips', 'creak', 0.5], [0.86, 'Lid slams', 'thudWood'], [1.12, 'Hasp drops', 'clank', 0.6]] },
    { id: 'locked', label: 'Try the lid', from: 'closed', to: 'closed', note: 'The lid jumps against the hasp twice.',
      tracks: { lid: (t) => t.wait(0.05).to(-2.4, 0.07, 'out').fall(0, 0.07, 0.3, 1).wait(0.1).to(-3, 0.07, 'out').fall(0, 0.08, 0.35, 2), hasp: (t) => t.wait(0.06).to(-7, 0.06, 'out').fall(0, 0.08, 0.3, 1).wait(0.09).to(-9, 0.06, 'out').fall(0, 0.09, 0.35, 2) },
      events: [[0.12, 'Hasp catches', 'rattle'], [0.44, 'Hasp catches again', 'rattle']] },
    { id: 'burst', label: 'Burst open', from: 'closed', to: 'open', note: 'A reward opening with a fast lid.',
      tracks: { hasp: (t) => t.to(-150, 0.1, 'out').to(-128, 0.2), lid: (t) => t.wait(0.06).to(-112, 0.24, 'out').to(-101, 0.14).to(-104, 0.12).settle(2, 0.5, 6, 6) },
      events: [[0.02, 'Hasp flies up', 'latch'], [0.3, 'Lid hits its stay', 'thudWood']] }
  ]
}

const safe = {
  id: 'safe', name: 'Dial safe', group: 'Containers', texel: 1.5,
  note: 'Three turns on the dial, a pull on the handle, and four bolts leave the frame.',
  states: { locked: {}, unlocked: { dial: -205, handle: -80 }, open: { dial: -205, handle: -80, door: -112 } },
  build(k) {
    k.part('body', null, [0, 0, 0],
      [-1, 1].map((s) => [box('navy', 0.055, 0.68, 0.5, [s * 0.2725, 0.4, 0], { c: 0.01 }), box('navy', 0.49, 0.055, 0.5, [0, 0.4 + s * 0.3125, 0], { c: 0.01 }), [-1, 1].map((z) => cyl('steel', 0.028, 0.06, [s * 0.23, 0.03, z * 0.19], { c: 0.008 }))]),
      box('navy', 0.49, 0.57, 0.04, [0, 0.4, -0.23]), box('steel', 0.488, 0.012, 0.4, [0, 0.41, -0.01]),
      [0.2, 0.6].map((y) => [cyl('steel', 0.016, 0.07, [-0.304, y, 0.268], { seg: 14 }), box('steel', 0.012, 0.07, 0.03, [-0.305, y, 0.24])]))
    const bar = (x, y, z, r = 0) => extrude('gold', [[-0.034, 0], [0.034, 0], [0.026, 0.03], [-0.026, 0.03]], 0.15, [x, y, z], { rot: [0, r, 0], c: 0.004 })
    k.part('loot', 'body', [0, 0, 0],
      row(4, (i) => bar(-0.13 + i * 0.078, 0.121, 0.02)), row(3, (i) => bar(-0.09 + i * 0.078, 0.152, 0.02)), bar(-0.05, 0.183, 0.02, 14),
      row(4, (i) => box('cream', 0.13, 0.016, 0.19, [-0.11, 0.425 + i * 0.0172, 0.02], { rot: [0, i * 5 - 7, 0], c: 0.002 })), row(7, (i) => cyl('gold', 0.022, 0.005, [0.1 + (i % 2) * 0.002, 0.419 + i * 0.0052, 0.06], { seg: 18, c: 0.001 })))
    k.part('door', 'body', [-0.304, 0.4, 0.268],
      box('navy', 0.588, 0.68, 0.045, [0.304, 0, 0.008], { c: 0.01 }), box('brass', 0.52, 0.6, 0.006, [0.304, 0, 0.0315], { c: 0.002 }), box('navy', 0.496, 0.576, 0.01, [0.304, 0, 0.0325], { c: 0.003 }),
      box('steel', 0.41, 0.53, 0.05, [0.3, 0, -0.038], { c: 0.008 }),
      lathe('steel', [[0.1, 0.037], [0.1, 0.046], [0.094, 0.052], [0, 0.052]], [0.304, 0.12, 0], { seg: 40, rot: [90, 0, 0] }),
      extrude('red', [[-0.007, 0.014], [0.007, 0.014], [0, 0]], 0.004, [0.304, 0.206, 0.053], { c: 0.001 }),
      cyl('steel', 0.034, 0.02, [0.304, -0.11, 0.044], { axis: 'z' }))
    k.part('dial', 'door', [0.304, 0.12, 0.054],
      cyl('ink', 0.082, 0.014, [0, 0, 0.007], { axis: 'z', seg: 40, c: 0.004 }), lathe('steel', [[0.042, 0.012], [0.042, 0.036], [0.036, 0.042], [0, 0.042]], undefined, { seg: 20, rot: [90, 0, 0] }),
      around(20, (a, i) => box('ivory', i % 5 ? 0.0024 : 0.004, i % 5 ? 0.01 : 0.019, 0.001, [Math.sin(a) * (i % 5 ? 0.073 : 0.068), Math.cos(a) * (i % 5 ? 0.073 : 0.068), 0.0145], { rot: [0, 0, (-a * 180) / Math.PI], c: 0.0002 })), around(16, (a) => cyl('steel', 0.004, 0.024, [Math.cos(a) * 0.042, Math.sin(a) * 0.042, 0.025], { axis: 'z', seg: 6 })))
    k.part('handle', 'door', [0.304, -0.11, 0.054], cyl('steel', 0.023, 0.03, [0, 0, 0.012], { axis: 'z' }), around(3, (a) => [cyl('steel', 0.009, 0.09, [Math.sin(a) * 0.055, Math.cos(a) * 0.055, 0.02], { rot: [0, 0, (-a * 180) / Math.PI], seg: 12 }), ball('brass', 0.017, [Math.sin(a) * 0.106, Math.cos(a) * 0.106, 0.02], { seg: 14 })]))
    k.part('bolts', 'door', [0, 0, 0], [-0.2, -0.07, 0.07, 0.2].map((y) => cyl('steel', 0.016, 0.1, [0.492, y, -0.038], { axis: 'x', seg: 16 })))
    k.joint('door', 'door', 'ry')
    k.joint('dial', 'dial', 'rz')
    k.joint('handle', 'handle', 'rz')
    k.joint('bolts', 'bolts', 'tx')
  },
  drive: (j) => ({ bolts: -0.044 * Math.min(1, Math.max(0, -j.handle / 74)) }),
  rules: [{ when: (j) => j.door < -0.3, need: (j) => j.bolts < -0.04, say: 'the bolts are drawn before the door opens' }],
  solid: { body: [[0.055, 0.68, 0.5, [-0.2725, 0.4, 0]], [0.055, 0.68, 0.5, [0.2725, 0.4, 0]], [0.6, 0.055, 0.5, [0, 0.0875, 0]], [0.6, 0.055, 0.5, [0, 0.7125, 0]], [0.6, 0.68, 0.04, [0, 0.4, -0.23]]], door: 'box' },
  view: { yaw: 26, pitch: 10 },
  clips: [
    { id: 'unlock', label: 'Dial the code', from: 'locked', to: 'unlocked', note: 'Right, left, right, then the handle.',
      tracks: { dial: (t) => t.to(-430, 0.8).wait(0.12).to(-120, 0.7).wait(0.12).to(-205, 0.42).wait(0.1), handle: (t) => t.wait(2.4).to(-86, 0.32, 'inout').to(-80, 0.12) },
      events: [[0.05, 'Dial turns right', 'ratchet'], [0.95, 'Dial turns left', 'ratchet', 0.8], [1.75, 'Dial finds the number', 'click'], [2.3, 'Lock drops in', 'latch'], [2.68, 'Bolts draw', 'clank']] },
    { id: 'open', label: 'Open', from: 'unlocked', to: 'open', note: 'A dense, quiet door.',
      tracks: { door: (t) => t.to(-111, 1.25, 'smooth').to(-113, 0.12, 'out').to(-112, 0.15) },
      events: [[0.08, 'Seal parts', 'hiss', 0.4], [1.3, 'Door stops', 'thudMetal', 0.4]] },
    { id: 'close', label: 'Close', from: 'open', to: 'unlocked', note: 'Pushed shut.',
      tracks: { door: (t) => t.to(-4, 0.85, 'inout').fall(0, 0.09, 0.12, 1) }, events: [[0.94, 'Door seats', 'thudMetal']] },
    { id: 'lock', label: 'Lock', from: 'unlocked', to: 'locked', note: 'Handle up, dial spun away.',
      tracks: { handle: (t) => t.to(3, 0.26, 'inout').to(0, 0.1), dial: (t) => t.wait(0.4).to(-720, 0.9, 'soft') },
      events: [[0.22, 'Bolts throw', 'clank'], [0.44, 'Dial spins', 'ratchet']] },
    { id: 'wrong', label: 'Wrong code', from: 'locked', to: 'locked', note: 'The handle will not move.',
      tracks: { dial: (t) => t.to(-200, 0.5).wait(0.1).to(0, 0.45), handle: (t) => t.wait(1.1).to(-7, 0.07, 'out').to(0, 0.1).to(-8, 0.07, 'out').to(0, 0.1).settle(-1.5, 0.3, 9, 8) },
      events: [[0.05, 'Dial turns', 'ratchet'], [1.16, 'Handle holds', 'rattle'], [1.33, 'Handle holds again', 'rattle']] }
  ]
}

const crate = {
  id: 'supply_crate', name: 'Supply crate', group: 'Containers', texel: 1.4,
  note: 'Clamps spring down, gas struts take the lid, and the tray rises to meet you.',
  states: { closed: {}, open: { clamps: 128, lid: -82, tray: 0.135 } },
  build(k) {
    k.part('body', null, [0, 0, 0],
      box('teal', 0.96, 0.04, 0.56, [0, 0.06, 0]), [-1, 1].map((s) => [box('teal', 0.96, 0.34, 0.035, [0, 0.24, s * 0.2625]), box('teal', 0.035, 0.34, 0.49, [s * 0.4625, 0.24, 0]), box('gunmetal', 0.99, 0.03, 0.03, [0, 0.4, s * 0.274]), box('gunmetal', 0.03, 0.03, 0.55, [s * 0.4825, 0.4, 0]),
        row(4, (i) => box('teal', 0.05, 0.27, 0.016, [(i - 1.5) * 0.17, 0.225, s * 0.287], { c: 0.005 })),
        [-1, 1].map((z) => [box('charcoal', 0.1, 0.36, 0.1, [s * 0.446, 0.22, z * 0.246], { c: 0.016 }), box('rubber', 0.12, 0.05, 0.12, [s * 0.44, 0.025, z * 0.24], { c: 0.012 })]),
        box('charcoal', 0.012, 0.09, 0.22, [s * 0.486, 0.27, 0]), tube('rubber', [[0, 0, -0.075], [s * 0.032, 0, -0.06], [s * 0.032, 0, 0.06], [0, 0, 0.075]], 0.011, [s * 0.49, 0.285, 0], { steps: 14 })]),
      [-0.3, 0.3].map((x) => box('steel', 0.08, 0.1, 0.014, [x, 0.33, 0.293])),
      box('yellow', 0.13, 0.09, 0.004, [0, 0.27, 0.297], { c: 0.001 }), extrude('ink', [[-0.032, -0.026], [0.032, -0.026], [0, 0.03]], 0.002, [0, 0.27, 0.3], { c: 0.0004, holes: [[[-0.017, -0.018], [0.017, -0.018], [0, 0.014]]] }))
    k.part('lid', 'body', [0, 0.42, -0.277],
      box('teal', 0.96, 0.03, 0.56, [0, 0.075, 0.277]), [-1, 1].map((s) => [box('teal', 0.96, 0.085, 0.035, [0, 0.0425, 0.277 + s * 0.2625]), box('teal', 0.035, 0.085, 0.49, [s * 0.4625, 0.0425, 0.277]), box('charcoal', 0.1, 0.105, 0.58, [s * 0.446, 0.0525, 0.277], { c: 0.016 }), cyl('gunmetal', 0.014, 0.12, [s * 0.3, -0.002, -0.006], { axis: 'x', seg: 12 })]),
      row(3, (i) => box('teal', 0.62, 0.014, 0.06, [0, 0.094, 0.137 + i * 0.14], { c: 0.005 })), [-0.3, 0.3].map((x) => box('steel', 0.07, 0.022, 0.02, [x, 0.03, 0.565])), box('rubber', 0.8, 0.01, 0.4, [0, 0.057, 0.277]))
    k.part('clamps', 'body', [0, 0.335, 0.306], [-0.3, 0.3].map((x) => [cyl('steel', 0.008, 0.085, [x, 0, 0], { axis: 'x', seg: 12 }), extrude('yellow', rect(0.062, 0.115, x, 0.062, 0.008), 0.009, [0, 0, 0.004]), box('steel', 0.05, 0.014, 0.022, [x, 0.114, -0.004], { c: 0.003 })]))
    k.part('tray', 'body', [0, 0.2, 0], box('rubber', 0.84, 0.1, 0.42, [0, 0, 0], { c: 0.012 }), row(4, (i) => { const x = (i - 1.5) * 0.19; return [cyl('steel', 0.062, 0.016, [x, 0.056, 0]), cyl('glowCyan', 0.047, 0.1, [x, 0.112, 0]), cyl('steel', 0.055, 0.024, [x, 0.172, 0]), cyl('charcoal', 0.03, 0.02, [x, 0.193, 0]), around(3, (a) => cyl('steel', 0.0055, 0.11, [x + Math.cos(a) * 0.052, 0.112, Math.sin(a) * 0.052], { seg: 8 }))] }))
    for (const s of ['l', 'r']) { k.part(`strut_${s}`, 'body', [0, 0, 0], cyl('charcoal', 0.011, 0.2, [0, 0.1, 0], { seg: 12 })); k.part(`rod_${s}`, 'body', [0, 0, 0], cyl('steel', 0.006, 0.2, [0, 0.1, 0], { seg: 10 }), ball('steel', 0.011, [0, 0, 0], { seg: 10 })) }
    k.joint('lid', 'lid', 'rx')
    k.joint('clamps', 'clamps', 'rx')
    k.joint('tray', 'tray', 'ty')
  },
  pose(j, get) {
    const a = (j.lid * Math.PI) / 180, y = 0.03, z = 0.24
    ;[-0.435, 0.435].forEach((x, i) => {
      const top = [x, 0.42 + y * Math.cos(a) - z * Math.sin(a), -0.277 + y * Math.sin(a) + z * Math.cos(a)], foot = [x, 0.215, -0.06]
      aim(get(`strut_${'lr'[i]}`), foot, top)
      aim(get(`rod_${'lr'[i]}`), top, foot)
    })
  },
  rules: [{ when: (j) => j.lid < -0.5, need: (j) => j.clamps > 60, say: 'the clamps are off before the lid lifts' }, { when: (j) => j.tray > 0.01, need: (j) => j.lid < -28, say: 'the tray waits for the lid' }],
  solid: { body: [[0.98, 0.42, 0.58, [0, 0.21, 0]]], lid: 'box' },
  view: { yaw: 30, pitch: 19 },
  clips: [
    { id: 'open', label: 'Open', from: 'closed', to: 'open', note: 'Clamps, lid, tray.',
      tracks: { clamps: (t) => t.to(140, 0.16, 'in').to(122, 0.1).to(128, 0.1), lid: (t) => t.wait(0.3).to(-5, 0.14, 'in').to(-82, 0.95, 'soft'), tray: (t) => t.wait(0.86).to(0.138, 0.6, 'smooth').to(0.135, 0.12) },
      events: [[0.14, 'Clamps drop', 'clank'], [0.32, 'Struts push', 'hiss'], [0.88, 'Tray rises', 'servo'], [1.46, 'Supplies ready', 'beep']] },
    { id: 'close', label: 'Close', from: 'open', to: 'closed', note: 'Pressed down against the struts.',
      tracks: { tray: (t) => t.to(0, 0.4), lid: (t) => t.wait(0.26).to(-6, 0.62, 'inout').fall(0, 0.08, 0.1, 1), clamps: (t) => t.wait(1.05).to(0, 0.17, 'in').wait(0.07) },
      events: [[0.02, 'Tray sinks', 'servo', 0.7], [0.96, 'Lid seals', 'thudMetal', 0.6], [1.22, 'Clamps bite', 'latch']] },
    { id: 'pop', label: 'Pop open', from: 'closed', to: 'open', note: 'Dropped from orbit, opened in a hurry.',
      tracks: { clamps: (t) => t.to(150, 0.08, 'out').to(118, 0.1).to(128, 0.1), lid: (t) => t.wait(0.09).to(-90, 0.24, 'out').to(-79, 0.16).to(-82, 0.16), tray: (t) => t.wait(0.22).to(0.155, 0.2, 'out').to(0.135, 0.18) },
      events: [[0.04, 'Clamps fly off', 'clank'], [0.1, 'Lid bursts up', 'hiss'], [0.33, 'Lid hits its stop', 'thudMetal', 0.6]] }
  ]
}

const drawers = {
  id: 'drawers', name: 'Drawer cabinet', group: 'Containers', texel: 1.2,
  note: 'Wood on wood. Each drawer sticks, comes free and knocks against its stop.',
  states: { closed: {}, open: { middle: 0.27 }, ransacked: { top: 0.3, middle: 0.2, bottom: 0.33 } },
  build(k) {
    k.part('cabinet', null, [0, 0, 0],
      [-1, 1].map((s) => [box('walnut', 0.03, 0.84, 0.46, [s * 0.365, 0.49, 0]), [-1, 1].map((z) => lathe('walnut', [[0, 0], [0.016, 0], [0.019, 0.03], [0.028, 0.07], [0, 0.075]], [s * 0.335, 0, z * 0.185], { seg: 14 }))]),
      box('walnut', 0.8, 0.032, 0.52, [0, 0.922, 0.008], { c: 0.01 }), box('walnut', 0.76, 0.03, 0.48, [0, 0.085, 0], { c: 0.008 }), box('walnut', 0.7, 0.81, 0.014, [0, 0.5, -0.221]), [0.361, 0.632].map((y) => box('walnut', 0.7, 0.018, 0.43, [0, y, 0.008])))
    ;['bottom', 'middle', 'top'].forEach((name, i) => {
      const y = 0.231 + i * 0.27
      k.part(name, 'cabinet', [0, y, 0],
        box('oak', 0.692, 0.244, 0.024, [0, 0, 0.234], { c: 0.006, grain: 0 }), extrude('oak', rect(0.6, 0.162), 0.008, [0, 0, 0.249], { holes: [rect(0.56, 0.122)], c: 0.003 }),
        [-1, 1].map((s) => box('oak', 0.014, 0.17, 0.42, [s * 0.325, -0.024, 0.012])), box('oak', 0.64, 0.17, 0.014, [0, -0.024, -0.193]), box('oak', 0.64, 0.01, 0.41, [0, -0.104, 0.012]),
        [-0.17, 0.17].map((x) => [extrude('brass', rect(0.1, 0.034, x, 0, 0.012), 0.005, [0, 0, 0.2485]), tube('brass', [[x - 0.04, 0, 0], [x - 0.036, -0.012, 0.022], [x + 0.036, -0.012, 0.022], [x + 0.04, 0, 0]], 0.0045, [0, 0, 0.25], { steps: 16 })]), cyl('brass', 0.013, 0.004, [0, 0.045, 0.248], { axis: 'z' }),
        i === 2 ? [box('red', 0.17, 0.035, 0.23, [-0.17, -0.08, 0.02], { rot: [0, 12, 0] }), box('cream', 0.16, 0.026, 0.215, [-0.166, -0.08, 0.024], { rot: [0, 12, 0] }), cyl('cream', 0.02, 0.26, [0.13, -0.078, 0.03], { rot: [90, 20, 0], seg: 14 }), cyl('velvet', 0.0212, 0.02, [0.13, -0.078, 0.03], { rot: [90, 20, 0], seg: 14 })]
          : i === 1 ? [box('velvet', 0.6, 0.02, 0.38, [0, -0.09, 0.012]), cyl('brass', 0.04, 0.012, [0.1, -0.074, 0.05], { seg: 24 }), torus('brass', 0.018, 0.003, [0.1, -0.074, 0.1], { rot: [90, 0, 0], seg: 14 }), row(3, (n) => cyl('gold', 0.02, 0.004, [-0.12 + n * 0.035, -0.078, 0.02 + n * 0.02], { seg: 14, c: 0.001 }))]
            : [row(4, (n) => box(['cream', 'navy', 'cream', 'teal'][n], 0.12, 0.09 + (n % 2) * 0.012, 0.3, [-0.22 + n * 0.14, -0.05, 0.01]))])
      k.joint(name, name, 'tz')
    })
  },
  solid: { cabinet: [[0.76, 0.94, 0.48, [0, 0.47, 0]]], top: 'box', middle: 'box', bottom: 'box' },
  view: { yaw: 30, pitch: 17 },
  clips: [
    { id: 'open', label: 'Open middle', from: 'closed', to: 'open', note: 'Sticks once, then slides.',
      tracks: { middle: (t) => t.to(0.012, 0.09, 'out').wait(0.07).grind(0.272, 0.62, 2, 0.6).to(0.27, 0.08) },
      events: [[0.05, 'Drawer sticks', 'knock', 0.5], [0.2, 'Drawer slides', 'slideWood'], [0.78, 'Drawer meets its stop', 'knock']] },
    { id: 'close', label: 'Close middle', from: 'open', to: 'closed', note: 'One push.',
      tracks: { middle: (t) => t.to(0.01, 0.4, 'inout').fall(0, 0.05, 0.2, 1) }, events: [[0.04, 'Drawer slides', 'slideWood', 0.7], [0.45, 'Drawer closes', 'thudWood', 0.6]] },
    { id: 'ransack', label: 'Ransack', from: 'closed', to: 'ransacked', note: 'All three, badly.',
      tracks: { bottom: (t) => t.to(0.35, 0.24, 'out').to(0.33, 0.1), top: (t) => t.wait(0.34).to(0.32, 0.22, 'out').to(0.3, 0.1), middle: (t) => t.wait(0.62).to(0.225, 0.2, 'out').to(0.2, 0.1) },
      events: [[0.22, 'Bottom drawer hits its stop', 'knock'], [0.54, 'Top drawer hits its stop', 'knock'], [0.8, 'Middle drawer hits its stop', 'knock']] },
    { id: 'tidy', label: 'Tidy up', from: 'ransacked', to: 'closed', note: 'Closed one at a time.',
      tracks: { bottom: (t) => t.to(0, 0.42, 'in').to(0.006, 0.05).to(0, 0.05), middle: (t) => t.wait(0.35).to(0, 0.36, 'in').to(0.005, 0.05).to(0, 0.05), top: (t) => t.wait(0.65).to(0, 0.4, 'in').to(0.006, 0.05).to(0, 0.05) },
      events: [[0.42, 'Bottom drawer closes', 'thudWood', 0.6], [0.71, 'Middle drawer closes', 'thudWood', 0.5], [1.05, 'Top drawer closes', 'thudWood', 0.6]] }
  ]
}

const tomb = {
  id: 'sarcophagus', name: 'Sarcophagus', group: 'Containers', texel: 0.7,
  note: 'Stone on stone in three shoves. The lid ends up skewed and overhanging.',
  states: { sealed: {}, open: { slide: 0.98, skew: -7 } },
  build(k) {
    const coffin = (w, d, i = 0) => [[-w / 2 + i, -d * 0.32 + i * 0.6], [-w * 0.24, -d / 2 + i], [w / 2 - i, -d * 0.36 + i * 0.6], [w / 2 - i, d * 0.36 - i * 0.6], [-w * 0.24, d / 2 - i], [-w / 2 + i, d * 0.32 - i * 0.6]]
    k.part('tomb', null, [0, 0, 0],
      extrude('sandstone', coffin(2.36, 1.08), 0.13, [0, 0.065, 0], { rot: [90, 0, 0], c: 0.025 }),
      extrude('sandstone', coffin(2.16, 0.9), 0.58, [0, 0.42, 0], { rot: [90, 0, 0], c: 0.012, holes: [coffin(2.16, 0.9, 0.11)] }), extrude('ink', coffin(1.98, 0.74), 0.02, [0, 0.14, 0], { rot: [90, 0, 0], c: 0.001 }))
    k.part('relic', 'tomb', [0, 0, 0],
      extrude('velvet', coffin(1.86, 0.62), 0.05, [0, 0.27, 0], { rot: [90, 0, 0], c: 0.02 }),
      extrude('steel', [[-0.62, 0], [-0.52, -0.032], [0.32, -0.034], [0.32, 0.034], [-0.52, 0.032]], 0.012, [0, 0.312, 0], { rot: [90, 0, 0], c: 0.005 }), box('gold', 0.045, 0.03, 0.26, [0.335, 0.315, 0]), cyl('velvet', 0.015, 0.18, [0.44, 0.315, 0], { axis: 'x', seg: 12 }), ball('gold', 0.03, [0.55, 0.318, 0], { seg: 14 }))
    k.part('lid', 'tomb', [0, 0.712, 0],
      extrude('sandstone', coffin(2.26, 1.0), 0.09, [0, 0.045, 0], { rot: [90, 0, 0], c: 0.02 }), extrude('sandstone', coffin(2.02, 0.8), 0.06, [0, 0.118, 0], { rot: [90, 0, 0], c: 0.022 }),
      extrude('stone', coffin(1.84, 0.64), 0.02, [0, 0.155, 0], { rot: [90, 0, 0], c: 0.008, holes: [coffin(1.72, 0.54)] }),
      extrude('stone', [[-0.6, 0.035], [-0.3, 0.035], [-0.3, 0.17], [-0.23, 0.17], [-0.23, 0.035], [0.62, 0.028], [0.7, 0], [0.62, -0.028], [-0.23, -0.035], [-0.23, -0.17], [-0.3, -0.17], [-0.3, -0.035], [-0.6, -0.035]], 0.04, [0, 0.165, 0], { rot: [90, 0, 0], c: 0.012 }), cyl('stone', 0.075, 0.045, [-0.265, 0.17, 0], { seg: 24 }))
    k.joint('slide', 'lid', 'tx')
    k.joint('skew', 'lid', 'ry')
    k.joint('hop', 'lid', 'ty')
  },
  solid: { tomb: [[2.3, 0.71, 0.95, [0, 0.355, 0]]], lid: 'box' },
  view: { yaw: -30, pitch: 23 },
  clips: [
    { id: 'open', label: 'Push open', from: 'sealed', to: 'open', note: 'Three shoves.',
      tracks: { slide: (t) => t.grind(0.2, 0.7, 2, 0.8).wait(0.22).grind(0.56, 0.75, 2, 0.7).wait(0.2).grind(0.98, 0.7, 2, 0.6), skew: (t) => t.wait(0.1).to(-2, 0.6).wait(0.22).to(-3.5, 0.75).wait(0.2).to(-7, 0.7) },
      events: [[0.02, 'Lid grinds', 'grind'], [0.94, 'Second shove', 'grind'], [1.9, 'Third shove', 'grind'], [2.58, 'Lid rests', 'thudStone', 0.6]] },
    { id: 'close', label: 'Seal', from: 'open', to: 'sealed', note: 'One long push home.',
      tracks: { slide: (t) => t.grind(0, 2, 4, 0.6), skew: (t) => t.wait(0.3).to(0, 1.6) }, events: [[0.02, 'Lid grinds', 'grind'], [1, 'Lid grinds on', 'grind', 0.8], [2, 'Lid seats', 'thudStone']] },
    { id: 'stir', label: 'Something stirs', from: 'sealed', to: 'sealed', note: 'Struck from inside. The lid hops.',
      tracks: { hop: (t) => t.wait(0.1).to(0.018, 0.06, 'out').fall(0, 0.06, 0.2, 1).wait(0.42).to(0.05, 0.1, 'out').fall(0, 0.1, 0.25, 2), skew: (t) => t.wait(0.1).settle(0.5, 0.3, 6, 7).wait(0.28).settle(-1.2, 0.5, 5, 7) },
      events: [[0.12, 'A blow from inside', 'thudStone', 0.5], [0.88, 'A harder blow', 'thudStone']] }
  ]
}
export default [chest, safe, crate, drawers, tomb]

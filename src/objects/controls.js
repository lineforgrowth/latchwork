import { arc, around, bolt, box, circle, cyl, ball, extrude, lathe, rect, rivet, row, signal, torus, tube } from '../kit.js'

const lever = {
  id: 'lever', name: 'Floor lever', group: 'Controls', texel: 1.5,
  note: 'A signal-box lever. The hand catch has to lift before the notch lets go.',
  states: { off: { swing: 32 }, on: { swing: -32 } },
  build(k) {
    const notch = (a) => { const r = 0.292, t = (a * Math.PI) / 180, d = 0.034; return [[-d, 0.006], [-d * 0.8, -0.02], [d * 0.8, -0.02], [d, 0.006]].map(([s, h]) => [Math.cos(t - s) * (r + h), Math.sin(t - s) * (r + h)]) }
    const top = []
    for (let a = 30; a <= 150; a += 5) {
      if (a === 60 || a === 120) top.push(...notch(a).reverse())
      else top.push([Math.cos((a * Math.PI) / 180) * 0.298, Math.sin((a * Math.PI) / 180) * 0.298])
    }
    const plate = [...top, [-0.24, 0], [0.24, 0]]
    k.part('base', null, [0, 0, 0],
      box('iron', 0.62, 0.035, 0.32, [0, 0.0175, 0], { c: 0.008 }),
      [-1, 1].flatMap((x) => [-1, 1].map((z) => bolt('steel', 0.02, [x * 0.265, 0.035, z * 0.12], [0, 15, 0]))),
      [-1, 1].map((z) => [extrude('red', plate, 0.018, [0, 0.03, z * 0.05], { crease: 0.9, holes: [[[-0.13, 0.17], [-0.17, 0.09], [-0.06, 0.09], [-0.05, 0.17]], [[0.05, 0.17], [0.06, 0.09], [0.17, 0.09], [0.13, 0.17]]] }), box('iron', 0.46, 0.05, 0.03, [0, 0.055, z * 0.072])]),
      cyl('steel', 0.026, 0.17, [0, 0.105, 0], { axis: 'z' }),
      [-1, 1].map((z) => bolt('steel', 0.026, [0, 0.105, z * 0.085], [z * 90, 0, 0])))
    k.part('arm', 'base', [0, 0.105, 0],
      cyl('steel', 0.052, 0.07, [0, 0, 0], { axis: 'z', bore: 0.026 }),
      extrude('steel', [[-0.027, 0.03], [0.027, 0.03], [0.017, 0.62], [-0.017, 0.62]], 0.026, [0, 0, 0], { c: 0.004, grain: 1 }),
      cyl('steel', 0.013, 0.1, [0, 0.66, 0]),
      lathe('walnut', [[0, 0.655], [0.021, 0.655], [0.026, 0.665], [0.023, 0.7], [0.027, 0.76], [0.029, 0.8], [0.024, 0.845], [0.012, 0.862], [0, 0.865]], undefined, { seg: 20 }),
      cyl('brass', 0.027, 0.022, [0, 0.648, 0], { c: 0.005 }),
      [0.3, 0.52].map((y) => box('brass', 0.03, 0.022, 0.046, [0.027, y, 0], { c: 0.004 })))
    k.part('catch', 'arm', [0.034, 0.19, 0],
      cyl('steel', 0.006, 0.385, [0, 0.1925, 0], { seg: 10 }), box('steel', 0.026, 0.05, 0.12, [-0.034, 0.005, 0], { c: 0.006 }), box('steel', 0.034, 0.016, 0.02, [-0.015, 0.022, 0]))
    k.part('grip', 'arm', [0.03, 0.635, 0], tube('steel', [[0, 0, 0], [0.034, 0.025, 0], [0.043, 0.08, 0], [0.038, 0.17, 0]], 0.0075, undefined, { steps: 14 }), cyl('brass', 0.011, 0.05, [0, 0, 0], { axis: 'z' }))
    k.joint('swing', 'arm', 'rz')
    k.joint('lift', 'catch', 'ty')
    k.joint('squeeze', 'grip', 'rz')
  },
  drive: (j) => ({ squeeze: j.lift * 420 }),
  rules: [{ when: (j) => Math.abs(j.swing) < 26, need: (j) => j.lift > 0.02, say: 'the catch stays lifted between notches' }],
  touch: [['catch', 'base'], ['grip', 'arm'], ['catch', 'arm'], ['arm', 'base']],
  solid: { base: 'box', arm: 'box' },
  view: { yaw: 26, pitch: 12 },
  clips: ['on', 'off'].map((to) => {
    const s = to === 'on' ? -1 : 1
    return { id: to === 'on' ? 'pull' : 'push', label: to === 'on' ? 'Pull' : 'Push back', from: to === 'on' ? 'off' : 'on', to, note: 'Squeeze, throw, drop into the notch.',
      tracks: { lift: (t) => t.to(0.03, 0.18, 'out').wait(0.58).fall(0, 0.09, 0.3, 2), swing: (t) => t.wait(0.16).to(-s * 29, 0.14, 'in').to(s * 34, 0.42, 'inout').to(s * 32, 0.1).settle(s * 1.6, 0.45, 9, 8) },
      events: [[0.02, 'Catch lifts', 'click'], [0.2, 'Arm leaves the notch', 'creak', 0.4], [0.72, 'Arm hits the stop', 'clank'], [0.85, 'Catch drops in', 'latch']] }
  }).concat([
    { id: 'stuck', label: 'Jam', from: 'off', to: 'off', note: 'Pulled without lifting the catch.',
      tracks: { swing: (t) => t.to(30.2, 0.07, 'out').to(32, 0.09).wait(0.08).to(29.8, 0.07, 'out').to(32, 0.1).settle(0.8, 0.35, 11, 8) },
      events: [[0.07, 'Catch holds', 'rattle'], [0.31, 'Catch holds again', 'rattle']] }
  ])
}

const button = {
  id: 'guarded_button', name: 'Guarded button', group: 'Controls', texel: 3,
  note: 'The guard snaps over center. The button bottoms out, clicks and returns slower than it fell.',
  states: { covered: {}, ready: { guard: -112 } },
  build(k) {
    const bezel = signal(k, 'light', null, [0, 0.032, 0.103], 0.0085)
    k.part('base', null, [0, 0, 0],
      box('charcoal', 0.2, 0.05, 0.2, [0, 0.031, 0], { c: 0.008 }), [-1, 1].flatMap((x) => [-1, 1].map((z) => [cyl('rubber', 0.014, 0.008, [x * 0.078, 0.004, z * 0.078]), bolt('steel', 0.006, [x * 0.086, 0.0595, z * 0.086], [0, 0, 0])])),
      box('yellow', 0.186, 0.006, 0.186, [0, 0.0575, 0], { c: 0.002 }), row(4, (i) => [-1, 1].map((s) => extrude('ink', [[-0.011, -0.011], [0.005, -0.011], [0.011, 0.011], [-0.005, 0.011]], 0.0012, [(i - 1.5) * 0.036, 0.0608, s * 0.078], { rot: [-90, 0, 0], c: 0.0002 }))),
      cyl('steel', 0.05, 0.012, [0, 0.066, 0], { bore: 0.036, seg: 36, c: 0.003 }), [-1, 1].map((x) => box('steel', 0.012, 0.022, 0.018, [x * 0.071, 0.07, -0.07], { c: 0.003 })), bezel.place([0, 0.032, 0.103]))
    k.part('button', 'base', [0, 0.066, 0], cyl('steel', 0.024, 0.03, [0, 0.004, 0]), lathe('red', [[0.024, 0.018], [0.034, 0.018], [0.0355, 0.021], [0.0355, 0.029], [0.032, 0.0345], [0.02, 0.038], [0, 0.0392]], undefined, { seg: 36 }))
    k.part('guard', 'base', [0, 0.074, -0.07],
      cyl('steel', 0.0045, 0.156, [0, 0, 0], { axis: 'x', seg: 12 }),
      [-1, 1].map((x) => extrude('red', [[-0.006, -0.006], [-0.128, -0.009], [-0.132, 0.0], [-0.122, 0.052], [-0.018, 0.052], [0.006, 0.01]], 0.005, [x * 0.057, 0, 0], { rot: [0, 90, 0], c: 0.0015 })),
      box('red', 0.119, 0.005, 0.03, [0, 0.0505, 0.034], { c: 0.0015 }), box('red', 0.119, 0.005, 0.028, [0, 0.0505, 0.108], { c: 0.0015 }), [-0.043, 0, 0.043].map((x) => box('red', 0.013, 0.005, 0.05, [x, 0.0505, 0.07], { c: 0.0015 })), box('red', 0.119, 0.05, 0.005, [0, 0.021, 0.129], { c: 0.0015, rot: [-10, 0, 0] }))
    k.joint('guard', 'guard', 'rx')
    k.joint('press', 'button', 'ty')
  },
  rules: [{ when: (j) => j.press < -0.001, need: (j) => j.guard < -100, say: 'the guard is open before the button moves' }],
  // The stem and the signal ball sit in bores in the base.
  touch: [['button', 'base'], ['light', 'base']],
  solid: { base: 'box' }, view: { yaw: 28, pitch: 24 },
  clips: [
    { id: 'lift', label: 'Lift guard', from: 'covered', to: 'ready', note: 'Snaps over center.', tracks: { guard: (t) => t.to(-48, 0.18, 'in').to(-116, 0.12, 'linear').to(-109, 0.07).to(-112, 0.07) }, events: [[0.3, 'Guard snaps open', 'click']] },
    { id: 'press', label: 'Press', from: 'ready', to: 'ready', note: 'Down fast, up slow.', tracks: { press: (t) => t.to(-0.012, 0.07, 'in').wait(0.16).to(0.0012, 0.15).to(0, 0.08), light: (t) => t.wait(0.07).to(180, 0.08).wait(0.9).to(360, 0.12), guard: (t) => t.wait(0.07).settle(-1.2, 0.3, 11, 9) }, wraps: ['light'], events: [[0.07, 'Button fires', 'button'], [0.14, 'Signal turns green', 'beep'], [1.1, 'Signal resets', null]] },
    { id: 'cover', label: 'Close guard', from: 'ready', to: 'covered', note: 'Flicked shut.', tracks: { guard: (t) => t.to(-70, 0.12, 'in').fall(0, 0.13, 0.22, 2) }, events: [[0.25, 'Guard snaps shut', 'click']] }
  ]
}

const TURN = 900
const valve = {
  id: 'valve', name: 'Valve wheel', group: 'Controls', texel: 1.6,
  note: 'Breaks loose with a jerk. The stem climbs with the thread and the gauge follows late.',
  states: { shut: {}, open: { wheel: TURN, pressure: -200 } },
  build(k) {
    const Y = 0.42
    k.part('pipe', null, [0, 0, 0],
      cyl('gunmetal', 0.085, 1.0, [0, Y, 0], { axis: 'x', seg: 32 }), [-0.5, -0.2, 0.2, 0.5].map((x) => [cyl('gunmetal', 0.135, 0.032, [x, Y, 0], { axis: 'x', seg: 32 }), around(8, (a) => bolt('steel', 0.013, [x + (x === -0.5 || x === 0.2 ? 0.016 : -0.016), Y + Math.cos(a) * 0.112, Math.sin(a) * 0.112], [0, 0, x === -0.5 || x === 0.2 ? -90 : 90]), 22.5)]),
      ball('teal', 0.15, [0, Y, 0], { seg: 28 }), cyl('teal', 0.095, 0.1, [0, Y, 0.14], { axis: 'z' }), cyl('teal', 0.12, 0.024, [0, Y, 0.195], { axis: 'z', seg: 28 }), around(6, (a) => bolt('steel', 0.011, [Math.cos(a) * 0.1, Y + Math.sin(a) * 0.1, 0.207])),
      [-1, 1].map((s) => tube('teal', [[s * 0.07, Y, 0.2], [s * 0.062, Y, 0.26], [s * 0.03, Y, 0.31]], 0.013, undefined, { steps: 10 })), cyl('teal', 0.038, 0.035, [0, Y, 0.312], { axis: 'z', bore: 0.017 }),
      [-0.35, 0.35].map((x) => [box('charcoal', 0.09, 0.29, 0.12, [x, 0.19, 0], { c: 0.012 }), box('charcoal', 0.15, 0.03, 0.26, [x, 0.015, 0]), cyl('charcoal', 0.098, 0.06, [x, Y, 0], { axis: 'x', seg: 32 }), [-0.1, 0.1].map((z) => bolt('steel', 0.012, [x, 0.03, z], [0, 0, 0]))]),
      cyl('brass', 0.014, 0.1, [0.1, Y + 0.17, 0]), cyl('brass', 0.022, 0.02, [0.1, Y + 0.15, 0], { seg: 6 }), cyl('brass', 0.075, 0.036, [0.1, Y + 0.285, 0], { axis: 'z', seg: 36 }), cyl('ivory', 0.066, 0.004, [0.1, Y + 0.285, 0.0185], { axis: 'z', seg: 36, c: 0.001 }),
      row(11, (i) => { const a = ((210 - i * 24) * Math.PI) / 180; return box(i > 7 ? 'red' : 'ink', i % 5 ? 0.008 : 0.013, 0.0025, 0.001, [0.1 + Math.cos(a) * 0.055, Y + 0.285 + Math.sin(a) * 0.055, 0.0212], { rot: [0, 0, 210 - i * 24], c: 0.0002 }) }), torus('brass', 0.07, 0.006, [0.1, Y + 0.285, 0.02], { seg: 36 }))
    k.part('needle', 'pipe', [0.1, Y + 0.285, 0.024], extrude('ink', [[-0.014, -0.0028], [0.052, -0.0008], [0.052, 0.0008], [-0.014, 0.0028]], 0.002, undefined, { c: 0.0004, rot: [0, 0, 210] }), cyl('brass', 0.006, 0.005, [0, 0, 0.001], { axis: 'z', seg: 14 }))
    k.part('wheel', 'pipe', [0, Y, 0.35], cyl('steel', 0.016, 0.3, [0, 0, -0.1], { axis: 'z' }), cyl('red', 0.036, 0.04, [0, 0, 0.02], { axis: 'z' }), bolt('brass', 0.018, [0, 0, 0.04]), torus('red', 0.17, 0.0145, [0, 0, 0.012], { seg: 48, tubeSeg: 10 }),
      around(5, (a) => tube('red', [[Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.02], [Math.cos(a + 0.16) * 0.1, Math.sin(a + 0.16) * 0.1, 0.03], [Math.cos(a) * 0.168, Math.sin(a) * 0.168, 0.012]], 0.0105, undefined, { steps: 9 })), around(10, (a) => ball('red', 0.0185, [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.012], { seg: 10 }), 18))
    k.joint('wheel', 'wheel', 'rz')
    k.joint('stem', 'wheel', 'tz')
    k.joint('pressure', 'needle', 'rz')
  },
  drive: (j) => ({ stem: (j.wheel / 360) * 0.02 }),
  solid: { pipe: [[1.04, 0.3, 0.3, [0, 0.42, 0]], [0.9, 0.3, 0.2, [0, 0.15, 0]]], wheel: 'box' }, view: { yaw: 26, pitch: 11 },
  clips: [
    { id: 'open', label: 'Open', from: 'shut', to: 'open', note: 'Two and a half turns.',
      tracks: { wheel: (t) => t.to(7, 0.3, 'out').to(5, 0.12).to(34, 0.12, 'out').wait(0.08).to(360, 0.75, 'inout').wait(0.06).to(640, 0.6, 'inout').wait(0.06).to(TURN - 3, 0.55, 'inout').to(TURN, 0.1), pressure: (t) => t.wait(0.75).to(-150, 1.1, 'smooth').to(-214, 0.45, 'out').to(-194, 0.25).to(-200, 0.25).settle(3, 0.6, 9, 4) },
      events: [[0.1, 'Wheel strains', 'squeak', 0.6], [0.44, 'Thread breaks loose', 'clank'], [0.7, 'Pressure builds', 'hiss'], [1.5, 'Second turn', 'squeak', 0.4], [2.7, 'Wheel stops', 'click']] },
    { id: 'close', label: 'Close', from: 'open', to: 'shut', note: 'Wound down and pinched.',
      tracks: { wheel: (t) => t.to(560, 0.55, 'inout').wait(0.05).to(230, 0.55, 'inout').wait(0.05).to(8, 0.5, 'inout').to(0, 0.35, 'out'), pressure: (t) => t.wait(0.4).to(0, 1.75, 'smooth').settle(-2, 0.4, 9, 6) },
      events: [[0.1, 'Wheel turns', 'squeak', 0.5], [1.2, 'Flow slows', 'hiss', 0.5], [1.75, 'Seat pinches', 'squeak', 0.7]] },
    { id: 'seized', label: 'Seized', from: 'shut', to: 'shut', note: 'Rusted solid today.',
      tracks: { wheel: (t) => t.to(5, 0.22, 'out').settle(0.8, 0.3, 14, 5).to(0, 0.16).to(8, 0.24, 'out').settle(1, 0.35, 14, 5).to(0, 0.2) }, events: [[0.12, 'Wheel strains', 'squeak', 0.6], [0.9, 'Wheel strains harder', 'squeak']] }
  ]
}

const plate = {
  id: 'pressure_plate', name: 'Pressure plate', group: 'Controls', texel: 1.1,
  note: 'The slab sinks around a ring of light that was there all along.',
  states: { up: {}, down: { sink: -0.045 } },
  build(k) {
    k.part('frame', null, [0, 0, 0],
      [-1, 1].map((s) => [box('stone', 0.876, 0.12, 0.14, [0, 0.06, s * 0.512], { c: 0.014 }), box('stone', 0.14, 0.12, 0.876, [s * 0.512, 0.06, 0], { c: 0.014 }), [-1, 1].map((z) => box('sandstone', 0.15, 0.134, 0.15, [s * 0.514, 0.067, z * 0.514], { c: 0.016 }))]), box('slate', 0.9, 0.02, 0.9, [0, 0.01, 0]),
      cyl('glowAmber', 0.29, 0.106, [0, 0.053, 0], { bore: 0.262, seg: 48, c: 0.002 }), around(8, (a) => box('glowAmber', 0.018, 0.106, 0.075, [Math.sin(a) * 0.335, 0.053, Math.cos(a) * 0.335], { rot: [0, (a * 180) / Math.PI, 0], c: 0.002 })))
    k.part('slab', 'frame', [0, 0, 0],
      extrude('slate', rect(0.86, 0.86), 0.1, [0, 0.09, 0], { rot: [90, 0, 0], c: 0.014, holes: [circle(0.302, 48), ...around(8, (a) => [[[-0.0135, 0.309], [0.0135, 0.309], [0.0135, 0.378], [-0.0135, 0.378]].map(([x, y]) => [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)])])] }),
      cyl('slate', 0.25, 0.1, [0, 0.09, 0], { seg: 48, c: 0.012 }), cyl('brass', 0.075, 0.012, [0, 0.142, 0], { seg: 32 }), cyl('slate', 0.045, 0.014, [0, 0.144, 0], { seg: 24 }),
      [-1, 1].flatMap((x) => [-1, 1].map((z) => cyl('brass', 0.02, 0.012, [x * 0.375, 0.142, z * 0.375], { seg: 14 }))))
    k.joint('sink', 'slab', 'ty')
    k.joint('tilt', 'slab', 'rz')
  },
  solid: { frame: [[1.16, 0.1, 1.16, [0, 0.05, 0]]], slab: 'box' }, view: { yaw: 32, pitch: 30, lift: 0.4 },
  clips: [
    { id: 'press', label: 'Step on', from: 'up', to: 'down', note: 'Gives, catches, drops.', tracks: { sink: (t) => t.to(-0.012, 0.09, 'out').wait(0.07).fall(-0.045, 0.13, 0.18, 1), tilt: (t) => t.to(0.7, 0.09, 'out').wait(0.07).to(0, 0.13) }, events: [[0.05, 'Slab gives', 'grind', 0.4], [0.29, 'Trigger clicks', 'thudStone']] },
    { id: 'release', label: 'Step off', from: 'down', to: 'up', note: 'Rises on a counterweight.', tracks: { sink: (t) => t.wait(0.08).grind(0, 0.85, 3, 0.7), tilt: (t) => t.settle(-0.4, 0.4, 4, 7) }, events: [[0.1, 'Slab rises', 'grind', 0.6], [0.92, 'Slab levels', 'click', 0.6]] },
    { id: 'light_step', label: 'Light step', from: 'up', to: 'up', note: 'Not heavy enough.', tracks: { sink: (t) => t.to(-0.014, 0.12, 'out').wait(0.18).to(0, 0.34), tilt: (t) => t.to(-0.8, 0.12, 'out').wait(0.18).to(0, 0.34) }, events: [[0.06, 'Slab gives', 'grind', 0.35], [0.6, 'Slab returns', 'click', 0.4]] }
  ]
}

const knife = {
  id: 'knife_switch', name: 'Knife switch', group: 'Controls', texel: 2.2,
  note: 'Two copper blades, two spring jaws. They grip on the way in and snap on the way out.',
  states: { off: { arm: 68 }, on: { light: 180 } },
  build(k) {
    const bezel = signal(k, 'light', null, [0, 0.46, 0.026], 0.014, { metal: 'brass' })
    const jaw = (x, y) => [box('copper', 0.05, 0.075, 0.012, [x, y, 0.03]), [-1, 1].map((s) => box('copper', 0.0045, 0.05, 0.036, [x + s * 0.0085, y, 0.053], { c: 0.001 })), [-1, 1].map((s) => bolt('brass', 0.007, [x + s * 0.0165, y - 0.026, 0.036]))]
    k.part('panel', null, [0, 0, 0],
      box('slate', 0.32, 0.5, 0.025, [0, 0.27, 0.0125], { c: 0.006 }), box('walnut', 0.38, 0.03, 0.18, [0, 0.015, -0.01], { c: 0.008 }), box('walnut', 0.34, 0.5, 0.02, [0, 0.28, -0.011], { c: 0.005 }),
      [-1, 1].flatMap((x) => [0.05, 0.49].map((y) => bolt('brass', 0.009, [x * 0.14, y, 0.025]))), [-0.07, 0.07].map((x) => [jaw(x, 0.34), jaw(x, 0.155), tube('copper', [[x, 0.12, 0.034], [x, 0.09, 0.036], [x * 1.05, 0.03, 0.03]], 0.007, undefined, { steps: 8 }), tube('copper', [[x, 0.375, 0.034], [x * 1.1, 0.42, 0.036], [x * 1.5, 0.49, 0.03]], 0.007, undefined, { steps: 8 })]), bezel.place([0, 0.46, 0.026]))
    k.part('arm', 'panel', [0, 0.155, 0.056],
      [-0.07, 0.07].map((x) => [box('copper', 0.006, 0.225, 0.024, [x, 0.1, 0], { c: 0.001 }), cyl('brass', 0.006, 0.036, [x, 0, 0], { axis: 'x', seg: 12 })]),
      box('ink', 0.18, 0.026, 0.022, [0, 0.224, 0.006], { c: 0.005 }), cyl('brass', 0.007, 0.05, [0, 0.224, 0.034], { axis: 'z', seg: 12 }), lathe('red', [[0, 0], [0.012, 0], [0.013, 0.012], [0.0165, 0.045], [0.015, 0.072], [0.006, 0.083], [0, 0.084]], [0, 0.224, 0.05], { rot: [90, 0, 0], seg: 20 }))
    k.joint('arm', 'arm', 'rx')
  },
  solid: { panel: [[0.34, 0.53, 0.05, [0, 0.265, 0]]] }, view: { yaw: 30, pitch: 10 },
  clips: [
    { id: 'throw', label: 'Throw', from: 'off', to: 'on', note: 'Slams through the jaws.', tracks: { arm: (t) => t.to(74, 0.1, 'out').to(9, 0.2, 'in').to(0, 0.05, 'linear').settle(0.9, 0.3, 14, 10), light: (t) => t.wait(0.36).to(180, 0.08) }, events: [[0.33, 'Blades bite', 'clank'], [0.4, 'Power on', 'hum']] },
    { id: 'pull', label: 'Pull', from: 'on', to: 'off', note: 'The jaws hold, then let go.', tracks: { arm: (t) => t.to(5, 0.2, 'out').to(76, 0.17, 'out').to(68, 0.16), light: (t) => t.wait(0.2).to(0, 0.08) }, events: [[0.21, 'Blades snap free', 'latch'], [0.22, 'Power off', 'thudMetal', 0.4]] },
    { id: 'trip', label: 'Trip', from: 'on', to: 'off', note: 'Overload throws it open.', tracks: { arm: (t) => t.to(84, 0.09, 'out').to(60, 0.12).to(72, 0.12).to(68, 0.1), light: (t) => t.to(0, 0.04) }, events: [[0.02, 'Breaker trips', 'clank'], [0.09, 'Power off', 'thudMetal', 0.6]] }
  ]
}
export default [lever, button, valve, plate, knife]

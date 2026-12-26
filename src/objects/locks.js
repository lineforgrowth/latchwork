import { around, ball, bolt, box, circle, cyl, digit, extrude, lathe, rect, rivet, row, signal, torus, tube } from '../kit.js'

const ramp = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
// Shaft along +Z, blade below the shaft, bow facing the viewer.
const key = (mat, len, s) => [
  cyl(mat, 0.0042 * s, len, [0, 0, len / 2], { axis: 'z', seg: 14 }), torus(mat, 0.0135 * s, 0.0036 * s, [0, 0, len + 0.013 * s], { rot: [0, 90, 0], seg: 28 }),
  [-0.7, 0.7].map((d) => torus(mat, 0.0082 * s, 0.003 * s, [0, d * 0.0165 * s, len + 0.021 * s], { rot: [0, 90, 0], seg: 18 })), cyl(mat, 0.0068 * s, 0.004 * s, [0, 0, len - 0.004 * s], { axis: 'z', seg: 16 }), cyl(mat, 0.0058 * s, 0.003 * s, [0, 0, len - 0.012 * s], { axis: 'z', seg: 16 })
]

const padlock = {
  id: 'padlock', name: 'Padlock', group: 'Locks', texel: 5,
  note: 'The key goes home, a quarter turn frees the shackle, and the spring throws it up.',
  states: { locked: {}, open: { insert: -0.052, turn: 90, rise: 0.013, swing: -118 } },
  build(k) {
    const shape = [[-0.036, 0], [0.036, 0], [0.04, 0.006], [0.04, 0.05], [0.033, 0.06], [-0.033, 0.06], [-0.04, 0.05], [-0.04, 0.006]]
    k.part('body', null, [0, 0.014, 0],
      extrude('brass', shape, 0.026, undefined, { c: 0.003 }), extrude('gunmetal', shape.map(([x, y]) => [x * 0.86, 0.031 + (y - 0.031) * 0.84]), 0.0295, undefined, { c: 0.0015 }), extrude('brass', shape.map(([x, y]) => [x * 0.78, 0.031 + (y - 0.031) * 0.74]), 0.031, undefined, { c: 0.001 }),
      [-1, 1].flatMap((x) => [0.012, 0.05].map((y) => rivet('steel', 0.0024, [x * 0.0265, y, 0.0154]))), cyl('steel', 0.0115, 0.004, [0, 0.027, 0.0155], { axis: 'z', seg: 28, c: 0.001 }), cyl('ink', 0.0047, 0.0006, [0, 0.0285, 0.0177], { axis: 'z', seg: 16, c: 0.0001 }), box('ink', 0.0034, 0.0095, 0.0006, [0, 0.0235, 0.0177], { c: 0.0001 }),
      [-0.0215, 0.0215].map((x) => cyl('steel', 0.0078, 0.003, [x, 0.0605, 0], { bore: 0.0056, seg: 20, c: 0.0006 })), box('slate', 0.13, 0.014, 0.07, [0, -0.007, 0], { c: 0.003 }))
    k.part('shackle', 'body', [-0.0215, 0.06, 0], tube('steel', [[0, -0.03, 0], [0, 0, 0], [0, 0.022, 0], [0.0065, 0.0375, 0], [0.0215, 0.044, 0], [0.0365, 0.0375, 0], [0.043, 0.022, 0], [0.043, 0, 0], [0.043, -0.011, 0]], 0.005, undefined, { steps: 40, seg: 14 }))
    k.part('key', 'body', [0, 0.027, 0.0745], key('steel', 0.036, 1), box('steel', 0.0022, 0.009, 0.0085, [0, -0.0066, 0.006], { c: 0.0004 }), box('steel', 0.0022, 0.004, 0.0025, [0, -0.0115, 0.0035], { c: 0.0003 }))
    k.joint('insert', 'key', 'tz')
    k.joint('turn', 'key', 'rz')
    k.joint('rise', 'shackle', 'ty')
    k.joint('swing', 'shackle', 'ry')
  },
  rules: [{ when: (j) => j.rise > 0.0005, need: (j) => j.turn > 80, say: 'the key is turned before the shackle rises' }, { when: (j) => j.swing < -1, need: (j) => j.rise > 0.0119, say: 'the short leg is clear before the shackle swings' }, { when: (j) => j.turn > 1, need: (j) => j.insert < -0.05, say: 'the key is home before it turns' }],
  solid: { body: [[0.08, 0.06, 0.03, [0, 0.03, 0]]] }, view: { yaw: 28, pitch: 14 },
  clips: [
    { id: 'unlock', label: 'Unlock', from: 'locked', to: 'open', note: 'In, turn, pop, swing.',
      tracks: { insert: (t) => t.to(-0.024, 0.28, 'inout').to(-0.052, 0.26, 'inout'), turn: (t) => t.wait(0.64).to(24, 0.14, 'out').to(94, 0.2, 'inout').to(90, 0.08), rise: (t) => t.wait(0.98).to(0.0145, 0.06, 'out').to(0.0125, 0.06).to(0.013, 0.06), swing: (t) => t.wait(1.24).to(-122, 0.5, 'inout').to(-118, 0.16) },
      events: [[0.3, 'Key finds the pins', 'click', 0.5], [0.54, 'Key goes home', 'click'], [0.95, 'Lock turns', 'latch'], [1.02, 'Shackle pops', 'clank', 0.6]] },
    { id: 'lock', label: 'Lock', from: 'open', to: 'locked', note: 'Swing back, press down, key out.',
      tracks: { swing: (t) => t.to(0, 0.42, 'inout'), rise: (t) => t.wait(0.46).to(0, 0.1, 'in'), turn: (t) => t.wait(0.66).to(0, 0.24, 'inout'), insert: (t) => t.wait(0.98).to(0, 0.42, 'inout') },
      events: [[0.55, 'Shackle clicks home', 'latch'], [0.86, 'Lock turns back', 'click'], [1.02, 'Key slides out', 'click', 0.4]] },
    { id: 'wrong_key', label: 'Wrong key', from: 'locked', to: 'locked', note: 'Goes in. Will not turn.',
      tracks: { insert: (t) => t.to(-0.052, 0.42, 'inout').wait(0.75).to(0, 0.4, 'inout'), turn: (t) => t.wait(0.52).to(9, 0.08, 'out').to(0, 0.1).to(12, 0.08, 'out').to(0, 0.1).wait(0.1) },
      events: [[0.4, 'Key goes home', 'click'], [0.6, 'Key jams', 'rattle', 0.6], [0.78, 'Key jams again', 'rattle', 0.6]] }
  ]
}

const cutaway = {
  id: 'lever_lock', name: 'Lever lock', group: 'Locks', texel: 3,
  note: 'A cutaway. One turn of the key lifts the levers, throws the bolt and lets the levers fall.',
  states: { locked: {}, unlocked: { key: 360 } },
  build(k) {
    k.part('case', null, [0, 0, 0],
      box('walnut', 0.36, 0.022, 0.12, [0.03, 0.011, 0], { c: 0.005 }), box('steel', 0.21, 0.17, 0.006, [0, 0.112, -0.012]),
      [-1, 1].map((s) => box('gunmetal', 0.214, 0.006, 0.034, [0, 0.112 + s * 0.086, 0.002])), box('gunmetal', 0.006, 0.17, 0.034, [-0.105, 0.112, 0.002]), [[0.112 + 0.057, 0.06], [0.112 - 0.0485, 0.077]].map(([y, h]) => box('gunmetal', 0.006, h, 0.034, [0.105, y, 0.002])),
      [-1, 1].flatMap((x) => [-1, 1].map((y) => [cyl('brass', 0.0065, 0.034, [x * 0.092, 0.112 + y * 0.073, 0.002], { axis: 'z', seg: 14 }), bolt('steel', 0.0045, [x * 0.092, 0.112 + y * 0.073, 0.019])])),
      cyl('brass', 0.01, 0.012, [-0.02, 0.066, -0.006], { axis: 'z', seg: 20 }), cyl('steel', 0.0065, 0.03, [-0.078, 0.124, 0.002], { axis: 'z', seg: 14 }),
      box('walnut', 0.05, 0.17, 0.06, [0.175, 0.107, 0]), [0.103, 0.152].map((y) => box('steel', 0.004, 0.02, 0.05, [0.149, y + (y > 0.12 ? 0.006 : -0.006), 0])), box('steel', 0.004, 0.07, 0.012, [0.149, 0.127, 0.022]), box('steel', 0.004, 0.07, 0.012, [0.149, 0.127, -0.022]))
    k.part('bolt', 'case', [0, 0.127, -0.002],
      extrude('brass', [[-0.05, -0.009], [-0.024, -0.009], [-0.0215, -0.0345], [-0.0145, -0.0345], [-0.0145, -0.026], [-0.0072, -0.026], [-0.0072, -0.0345], [-0.0002, -0.0345], [0.0025, -0.009], [0.05, -0.009], [0.05, -0.0155], [0.163, -0.0155], [0.163, 0.0155], [0.05, 0.0155], [0.05, 0.007], [-0.05, 0.007]], 0.011, undefined, { c: 0.0015 }), cyl('steel', 0.004, 0.018, [0.02, 0, 0.007], { axis: 'z', seg: 12 }))
    ;[0, 1, 2].forEach((i) => k.part(`lever_${i + 1}`, 'case', [-0.078, 0.124, 0.0066 + i * 0.0038],
      extrude(i === 1 ? 'copper' : 'steel', [[-0.009, -0.007], [0.03, -0.019], [0.06, -0.0275], [0.091, -0.0262], [0.0935, -0.0205], [0.0855, -0.019], [0.0735, -0.0185], [0.0735, 0.0085], [0.0855, 0.0085], [0.0855, -0.0055], [0.0935, -0.007], [0.095, 0.017], [0.075, 0.022], [0.02, 0.013], [-0.007, 0.009]], 0.003, undefined, { c: 0.0005, holes: [circle(0.0068, 14)] }),
      tube('steel', [[-0.002, 0.008, 0], [0.004, 0.03, 0], [0.022, 0.044, 0], [0.05, 0.05 + i * 0.002, 0]], 0.0009, undefined, { steps: 14, seg: 6 })))
    k.part('key', 'case', [-0.02, 0.066, 0], key('brass', 0.082, 1.5), box('brass', 0.004, 0.021, 0.018, [0, -0.0145, 0.0068], { c: 0.0006 }), box('brass', 0.004, 0.006, 0.0045, [0, -0.027, 0.0]), box('brass', 0.004, 0.0045, 0.0045, [0, -0.0262, 0.0115]))
    k.joint('key', 'key', 'rz')
    k.joint('bolt', 'bolt', 'tx')
    for (const i of [1, 2, 3]) k.joint(`lever_${i}`, `lever_${i}`, 'rz')
  },
  // The mechanism follows the key, so scrubbing or stopping halfway stays truthful.
  drive: (j) => { const lift = ramp(j.key, 112, 158) * (1 - ramp(j.key, 206, 250)); return { bolt: -0.018 * ramp(j.key, 161, 199), lever_1: 9.7 * lift, lever_2: 10.3 * lift, lever_3: 10 * lift } },
  // The bolt runs through the case wall into the socket in the post.
  touch: [['bolt', 'case']],
  solid: { case: [[0.36, 0.2, 0.06, [0.03, 0.1, 0]]] }, view: { yaw: 24, pitch: 10 },
  clips: [
    { id: 'unlock', label: 'Unlock', from: 'locked', to: 'unlocked', note: 'One full turn.', tracks: { key: (t) => t.to(108, 0.42, 'in').to(132, 0.24, 'out').to(216, 0.26, 'inout').to(360, 0.5, 'out') }, events: [[0.42, 'Levers lift', 'click', 0.6], [0.84, 'Bolt draws', 'latch'], [0.98, 'Levers fall', 'click']] },
    { id: 'lock', label: 'Lock', from: 'unlocked', to: 'locked', note: 'The same turn, backwards.', tracks: { key: (t) => t.to(252, 0.42, 'in').to(228, 0.2, 'out').to(146, 0.22, 'inout').to(0, 0.5, 'out') }, events: [[0.42, 'Levers lift', 'click', 0.6], [0.78, 'Bolt throws', 'latch'], [0.92, 'Levers fall', 'click']] },
    { id: 'blocked', label: 'Wrong key', from: 'locked', to: 'locked', note: 'Stopped by the first lever.', tracks: { key: (t) => t.to(110, 0.36, 'inout').settle(-4, 0.22, 10, 7).to(96, 0.1).to(110, 0.08, 'in').settle(-3, 0.2, 10, 7).to(0, 0.42, 'inout') }, events: [[0.36, 'Key hits a lever', 'clank', 0.4], [0.76, 'Key hits it again', 'clank', 0.4]] }
  ]
}

const CODE = [4, 8, 2, 7], REST = [1, 5, 9, 3]
const face = (n) => -36 * n
const combo = {
  id: 'combination_lock', name: 'Combination lock', group: 'Locks', texel: 5,
  note: 'Four wheels, ten detents each. The code that ships is 4827.',
  states: { locked: Object.fromEntries(REST.map((n, i) => [`wheel_${i + 1}`, face(n)])), open: { ...Object.fromEntries(CODE.map((n, i) => [`wheel_${i + 1}`, face(n)])), rise: 0.013, swing: 104 } },
  build(k) {
    k.part('body', null, [0, 0.038, 0],
      [-0.0405, 0.0405].map((x) => box('charcoal', 0.0165, 0.05, 0.036, [x, 0, 0], { c: 0.003 })), box('charcoal', 0.074, 0.008, 0.034, [0, 0.0205, -0.001], { c: 0.002 }), box('charcoal', 0.074, 0.008, 0.032, [0, -0.0205, -0.002], { c: 0.002 }), cyl('steel', 0.004, 0.066, [0, 0, 0], { axis: 'x', seg: 12 }),
      [-1, 1].map((s) => extrude('glowAmber', [[0, 0.0026], [0, -0.0026], [-s * 0.004, 0]], 0.0006, [s * 0.0385, 0, 0.0182], { c: 0.0001 })), box('slate', 0.13, 0.014, 0.07, [0, -0.031, 0], { c: 0.003 }), [-0.0405, 0.0405].map((x) => cyl('steel', 0.0074, 0.003, [x, 0.0253, 0], { bore: 0.0049, seg: 20, c: 0.0006 })))
    for (let i = 0; i < 4; i++) {
      k.part(`wheel_${i + 1}`, 'body', [(i - 1.5) * 0.0153, 0, 0],
        lathe('ivory', [[0.0042, -0.0066], [0.0146, -0.0066], [0.0156, -0.0056], [0.0156, 0.0056], [0.0146, 0.0066], [0.0042, 0.0066]], undefined, { seg: 40, rot: [0, 0, 90], edge: [1, 3] }), around(10, (a) => box('ink', 0.0128, 0.0007, 0.0012, [0, Math.cos(a) * 0.0154, Math.sin(a) * 0.0154], { rot: [(a * 180) / Math.PI, 0, 0], c: 0.0001 })),
        row(10, (n) => { const a = n * 36, r = (a * Math.PI) / 180; return digit('ink', n, 0.0068, [0, Math.sin(r) * 0.01575, Math.cos(r) * 0.01575], { rot: [-a, 0, 0] }) }))
      k.joint(`wheel_${i + 1}`, `wheel_${i + 1}`, 'rx', -1)
    }
    k.part('shackle', 'body', [-0.0405, 0.0245, 0], tube('steel', [[0, -0.032, 0], [0, 0, 0], [0, 0.02, 0], [0.0115, 0.044, 0], [0.0405, 0.056, 0], [0.0695, 0.044, 0], [0.081, 0.02, 0], [0.081, 0, 0], [0.081, -0.011, 0]], 0.0045, undefined, { steps: 40, seg: 14 }))
    k.joint('rise', 'shackle', 'ty')
    k.joint('swing', 'shackle', 'ry')
  },
  rules: [{ when: (j) => j.rise > 0.004, need: (j) => CODE.every((n, i) => Math.abs(j[`wheel_${i + 1}`] - face(n)) < 1), say: 'all four digits match before the shackle rises' }],
  solid: { body: [[0.098, 0.05, 0.036, [0, 0, 0]]] }, view: { yaw: 22, pitch: 14 },
  clips: [
    { id: 'enter', label: 'Enter 4827', from: 'locked', to: 'open', note: 'Each wheel clicks per digit.',
      tracks: { ...Object.fromEntries(CODE.map((n, i) => [`wheel_${i + 1}`, (t) => t.wait(0.01 + i * 0.52).clicks(face(n), 0.42, Math.abs(n - REST[i]))])), rise: (t) => t.wait(2.2).to(0.0145, 0.06, 'out').to(0.0125, 0.06).to(0.013, 0.06), swing: (t) => t.wait(2.46).to(108, 0.42, 'inout').to(104, 0.14) },
      events: [[0.05, 'First wheel', 'ratchet', 0.5], [0.55, 'Second wheel', 'ratchet', 0.5], [1.06, 'Third wheel', 'ratchet', 0.5], [1.58, 'Fourth wheel', 'ratchet', 0.5], [2.22, 'Shackle pops', 'latch']] },
    { id: 'scramble', label: 'Lock and scramble', from: 'open', to: 'locked', note: 'Pressed shut, thumbed away.',
      tracks: { swing: (t) => t.to(0, 0.36, 'inout'), rise: (t) => t.wait(0.4).to(0, 0.09, 'in'), ...Object.fromEntries(REST.map((n, i) => [`wheel_${i + 1}`, (t) => t.wait(0.64 + i * 0.07).clicks(face(n), 0.5, Math.abs(n - CODE[i]))])) },
      events: [[0.48, 'Shackle clicks home', 'latch'], [0.68, 'Wheels scramble', 'ratchet']] },
    { id: 'tug', label: 'Tug', from: 'locked', to: 'locked', note: 'Slack, but no give.', tracks: { rise: (t) => t.to(0.0022, 0.05, 'out').to(0, 0.07).wait(0.08).to(0.0026, 0.05, 'out').to(0, 0.08) }, events: [[0.05, 'Shackle holds', 'rattle'], [0.25, 'Shackle holds again', 'rattle']] }
  ]
}

const slide = {
  id: 'slide_bolt', name: 'Slide bolt', group: 'Locks', texel: 2.6,
  note: 'Lift the knob, run the bolt home, let the knob fall.',
  states: { shut: {}, open: { slide: -0.105 } },
  build(k) {
    k.part('boards', null, [0, 0, 0],
      row(3, (i) => box('oak', 0.128, 0.36, 0.03, [-0.215 + i * 0.131, 0.2, -0.018], { c: 0.004 })), box('walnut', 0.12, 0.4, 0.05, [0.196, 0.2, -0.026], { c: 0.006 }), box('walnut', 0.62, 0.026, 0.14, [-0.01, 0.013, -0.02], { c: 0.006 }),
      box('iron', 0.24, 0.066, 0.005, [-0.09, 0.22, -0.001]), [-0.2, 0.02].flatMap((x) => [-0.024, 0.024].map((y) => rivet('iron', 0.0065, [x, 0.22 + y, 0.0015]))),
      [-0.184, -0.005].map((x) => [box('iron', 0.022, 0.006, 0.028, [x, 0.22 + 0.0165, 0.014], { c: 0.0015 }), box('iron', 0.022, 0.006, 0.028, [x, 0.22 - 0.0165, 0.014], { c: 0.0015 }), box('iron', 0.022, 0.039, 0.006, [x, 0.22, 0.031], { c: 0.0015 })]),
      box('iron', 0.06, 0.066, 0.005, [0.18, 0.22, 0.0015]), box('iron', 0.026, 0.006, 0.028, [0.176, 0.2365, 0.014], { c: 0.0015 }), box('iron', 0.026, 0.006, 0.028, [0.176, 0.2035, 0.014], { c: 0.0015 }), box('iron', 0.026, 0.039, 0.006, [0.176, 0.22, 0.031], { c: 0.0015 }), [-0.026, 0.026].map((y) => rivet('iron', 0.0055, [0.203, 0.22 + y, 0.004])))
    k.part('bolt', 'boards', [0, 0.22, 0.0145], lathe('steel', [[0, -0.21], [0.0098, -0.21], [0.0118, -0.207], [0.0118, 0.194], [0.0085, 0.203], [0, 0.205]], undefined, { seg: 20, rot: [0, 0, -90] }), cyl('steel', 0.0058, 0.05, [-0.045, -0.028, 0.017], { rot: [-32, 0, 0], seg: 12 }), ball('brass', 0.0125, [-0.045, -0.05, 0.031], { seg: 16 }))
    k.joint('slide', 'bolt', 'tx')
    k.joint('lift', 'bolt', 'rx')
  },
  rules: [{ when: (j) => j.slide < -0.004 && j.slide > -0.1, need: (j) => j.lift < -30, say: 'the knob is lifted while the bolt travels' }],
  solid: { boards: [[0.62, 0.4, 0.06, [-0.01, 0.2, -0.025]]] }, view: { yaw: 24, pitch: 12 },
  clips: [
    { id: 'draw', label: 'Draw', from: 'shut', to: 'open', note: 'A dry start, then free.', tracks: { lift: (t) => t.to(-58, 0.16, 'out').wait(0.42).fall(0, 0.13, 0.25, 2), slide: (t) => t.wait(0.15).grind(-0.105, 0.42, 2, 0.6) }, events: [[0.05, 'Knob lifts', 'click', 0.6], [0.18, 'Bolt slides', 'slideMetal', 0.7], [0.72, 'Knob drops', 'latch']] },
    { id: 'shoot', label: 'Shoot', from: 'open', to: 'shut', note: 'Slapped across.', tracks: { lift: (t) => t.to(-58, 0.1, 'out').wait(0.17).fall(0, 0.1, 0.28, 2), slide: (t) => t.wait(0.09).to(0.001, 0.15, 'in').to(0, 0.05) }, events: [[0.1, 'Bolt slides', 'slideMetal', 0.5], [0.24, 'Bolt lands', 'clank'], [0.37, 'Knob drops', 'click']] },
    { id: 'rattle', label: 'Rattle', from: 'shut', to: 'shut', note: 'Play in the keeps, nothing more.', tracks: { slide: (t) => t.settle(-0.0022, 0.7, 9, 2.5), lift: (t) => t.settle(-7, 0.7, 7, 3) }, events: [[0.03, 'Bolt holds', 'rattle'], [0.26, 'Bolt holds again', 'rattle', 0.7]] }
  ]
}

const PRESS = [5, 9, 1, 6], BAD = [2, 3, 8, 0]
const pad = {
  id: 'keypad', name: 'Keypad', group: 'Locks', texel: 4,
  note: 'Real key travel, four progress lamps and a signal that turns green. The code is 5916.',
  states: { locked: {}, unlocked: { lamp_1: 180, lamp_2: 180, lamp_3: 180, lamp_4: 180, light: 180 } },
  build(k) {
    const tilt = -14
    const panel = k.part('panel', null, [0, 0.014, 0.004],
      box('charcoal', 0.13, 0.21, 0.028, [0, 0.108, 0], { c: 0.006 }), extrude('gunmetal', rect(0.112, 0.124, 0, 0.074), 0.007, [0, 0, 0.0172], { c: 0.001, holes: row(12, (i) => [rect(0.0305, 0.0255, ((i % 3) - 1) * 0.0345, 0.1185 - Math.floor(i / 3) * 0.0295)]) }), box('ink', 0.112, 0.042, 0.003, [0, 0.176, 0.0145], { c: 0.001 }), [-1, 1].flatMap((x) => [0.012, 0.204].map((y) => bolt('steel', 0.0032, [x * 0.057, y, 0.014]))))
    panel.rot = [tilt, 0, 0]
    k.part('stand', null, [0, 0, 0], box('steel', 0.15, 0.014, 0.12, [0, 0.007, -0.02], { c: 0.003 }), box('steel', 0.09, 0.012, 0.09, [0, 0.055, -0.05], { rot: [48, 0, 0], c: 0.002 }))
    const bezel = signal(k, 'light', 'panel', [0.037, 0.176, 0.0175], 0.0072)
    panel.pieces.push(bezel.place([0.037, 0.176, 0.0175]))
    for (let i = 0; i < 4; i++) {
      panel.pieces.push(...[-1, 1].map((s) => box('gunmetal', 0.0135, 0.0015, 0.01, [-0.043 + i * 0.0165, 0.176 + s * 0.0082, 0.021], { c: 0.0003 })))
      k.part(`lamp_${i + 1}`, 'panel', [-0.043 + i * 0.0165, 0.176, 0.0229], box('gunmetal', 0.0115, 0.0115, 0.003, [0, 0, 0], { c: 0.0005 }), box('glowAmber', 0.009, 0.009, 0.0012, [0, 0, -0.0014], { c: 0.0003 }))
      k.joint(`lamp_${i + 1}`, `lamp_${i + 1}`, 'rx')
    }
    ;[[1, 2, 3], [4, 5, 6], [7, 8, 9], ['*', 0, '#']].forEach((line, r) => line.forEach((n, c) => {
      const name = `key_${n === '*' ? 'clear' : n === '#' ? 'enter' : n}`
      k.part(name, 'panel', [(c - 1) * 0.0345, 0.1185 - r * 0.0295, 0.0236],
        box(n === '#' ? 'glowGreen' : n === '*' ? 'red' : 'ivory', 0.0285, 0.0235, 0.009, [0, 0, 0], { c: 0.0022 }), n === '#' ? [] : digit(n === '*' ? 'ivory' : 'ink', n, 0.0115, [0, 0, 0.00465]))
      k.joint(name, name, 'tz')
    }))
  },
  // The signal ball sits in a socket in the panel.
  touch: [['light', 'panel']],
  solid: { panel: 'box', stand: 'box' }, view: { yaw: 24, pitch: 18 },
  clips: [
    { id: 'enter', label: 'Enter 5916', from: 'locked', to: 'unlocked', note: 'Four keys, four lamps, one signal.',
      tracks: { ...presses(PRESS), key_enter: (t) => t.wait(1.44).to(-0.0036, 0.05, 'in').wait(0.05).to(0, 0.09), ...Object.fromEntries(PRESS.map((_, i) => [`lamp_${i + 1}`, (t) => t.wait(0.12 + i * 0.32).to(180, 0.1)])), light: (t) => t.wait(1.62).to(180, 0.12) },
      events: [...PRESS.map((n, i) => [0.1 + i * 0.32, `Key ${n}`, 'key', 0.8]), [1.49, 'Enter', 'key'], [1.66, 'Access granted', 'beep']] },
    { id: 'wrong', label: 'Wrong code', from: 'locked', to: 'locked', note: 'Lamps blink out together.',
      tracks: { ...presses(BAD), key_enter: (t) => t.wait(1.44).to(-0.0036, 0.05, 'in').wait(0.05).to(0, 0.09), ...Object.fromEntries(BAD.map((_, i) => [`lamp_${i + 1}`, (t) => t.wait(0.12 + i * 0.32).to(180, 0.1).until(1.66).to(0, 0.07).wait(0.08).to(180, 0.07).wait(0.08).to(0, 0.07)])) },
      events: [...BAD.map((n, i) => [0.1 + i * 0.32, `Key ${n}`, 'key', 0.8]), [1.49, 'Enter', 'key'], [1.66, 'Access denied', 'deny']] },
    { id: 'relock', label: 'Lock', from: 'unlocked', to: 'locked', note: 'One press clears it.', tracks: { key_clear: (t) => t.to(-0.0036, 0.05, 'in').wait(0.05).to(0, 0.09), light: (t) => t.wait(0.12).to(0, 0.1), ...Object.fromEntries([4, 3, 2, 1].map((n, i) => [`lamp_${n}`, (t) => t.wait(0.12 + i * 0.05).to(0, 0.09)])) }, events: [[0.05, 'Clear', 'key'], [0.16, 'Locked', 'deny', 0.6]] }
  ]
}
function presses(code) {
  const out = {}
  for (const n of new Set(code)) out[`key_${n}`] = (t) => { code.forEach((c, i) => c === n && t.until(0.05 + i * 0.32).to(-0.0036, 0.05, 'in').wait(0.04).to(0, 0.08)); return t }
  return out
}
export default [padlock, cutaway, combo, slide, pad]

import { arc, around, ball, bolt, box, circle, cyl, extrude, gear, lathe, link, rect, rivet, row, signal, torus, tube } from '../kit.js'
import { aim, layChain } from '../model.js'

const deg = Math.PI / 180, DRUM = 0.062, HAUL = 570
const winch = {
  id: 'winch', name: 'Ratchet winch', group: 'Machines', texel: 1.3,
  note: 'The pawl drops into every tooth on the way up. On the way down it has to be held off.',
  states: { lowered: {}, raised: { crank: HAUL } },
  build(k) {
    const Y = 1.28
    k.part('frame', null, [0, 0, 0],
      [-1, 1].map((s) => [box('walnut', 0.07, 0.07, 0.7, [s * 0.34, 0.035, 0], { c: 0.008 }), [-1, 1].map((z) => box('walnut', 0.06, 1.32, 0.07, [s * 0.34, 0.68, z * 0.15], { rot: [-z * 11.5, 0, 0], c: 0.008 })), box('walnut', 0.075, 0.17, 0.2, [s * 0.34, Y, 0], { c: 0.01 }), box('walnut', 0.045, 0.06, 0.42, [s * 0.34, 0.45, 0], { c: 0.006 }), cyl('iron', 0.034, 0.09, [s * 0.34, Y, 0], { axis: 'x', bore: 0.019 }), [-1, 1].map((z) => bolt('iron', 0.011, [s * 0.378, Y + 0.05, z * 0.06], [0, 0, -s * 90]))]),
      box('walnut', 0.62, 0.06, 0.06, [0, 0.1, -0.24], { c: 0.008 }), box('walnut', 0.62, 0.05, 0.05, [0, Y + 0.06, -0.075], { c: 0.008 }), cyl('steel', 0.009, 0.075, [-0.275, Y + 0.13, 0.082], { axis: 'x', seg: 12 }), box('iron', 0.012, 0.09, 0.04, [-0.303, Y + 0.105, 0.075]))
    k.part('drum', 'frame', [0, Y, 0],
      cyl('oak', 0.055, 0.46, [0.015, 0, 0], { axis: 'x', seg: 20 }), [-0.215, 0.245].map((x) => cyl('iron', 0.1, 0.014, [x, 0, 0], { axis: 'x', seg: 28 })), cyl('steel', 0.0185, 0.88, [0.03, 0, 0], { axis: 'x', seg: 16 }),
      tube('rope', Array.from({ length: 73 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return [-0.03 + i * 0.0021, Math.sin(a) * DRUM, Math.cos(a) * DRUM] }), 0.0095, undefined, { steps: 150, seg: 7 }),
      extrude('iron', Array.from({ length: 24 }, (_, i) => { const a = -Math.floor(i / 2) * 30 * deg - (i % 2 ? 2 * deg : 0), r = i % 2 ? 0.112 : 0.088; return [Math.cos(a) * r, Math.sin(a) * r] }), 0.022, [-0.27, 0, 0], { rot: [0, 90, 0], holes: [circle(0.02, 16)], crease: 0.98 }),
      extrude('iron', [[-0.026, -0.03], [0.026, -0.03], [0.016, 0.3], [-0.016, 0.3]], 0.02, [0.445, 0, 0], { rot: [0, 90, 0] }), cyl('iron', 0.036, 0.034, [0.445, 0, 0], { axis: 'x' }), cyl('steel', 0.01, 0.17, [0.53, 0.28, 0], { axis: 'x', seg: 12 }), lathe('oak', [[0.011, -0.06], [0.02, -0.058], [0.023, -0.02], [0.021, 0.03], [0.024, 0.055], [0.011, 0.062]], [0.545, 0.28, 0], { rot: [0, 0, -90], seg: 18 }))
    k.part('pawl', 'frame', [-0.275, Y + 0.13, 0.082], cyl('steel', 0.017, 0.022, [0, 0, 0], { axis: 'x' }), extrude('steel', [[0.008, 0.01], [-0.012, 0.008], [-0.017, -0.012], [-0.012, -0.046], [0.002, -0.052], [0.012, -0.02]], 0.018, [0, 0, 0], { rot: [0, 90, 0], c: 0.002 }), tube('steel', [[0, 0.012, 0], [0, 0.03, 0.02], [0, 0.03, 0.055]], 0.006, undefined, { steps: 8 }))
    k.part('rope', 'frame', [0.06, Y, DRUM], lathe('rope', [[0, -1], [0.0095, -1], [0.0095, 0], [0, 0]], undefined, { seg: 10 }))
    k.part('load', 'frame', [0.06, 0.4, DRUM], torus('steel', 0.026, 0.0065, [0, -0.012, 0]), tube('steel', [[0, -0.038, 0], [0.024, -0.062, 0], [0.012, -0.095, 0], [-0.016, -0.088, 0]], 0.008, undefined, { steps: 14 }), tube('rope', [[-0.09, -0.19, 0.085], [0, -0.092, 0], [0.09, -0.19, -0.085]], 0.007, undefined, { steps: 14 }), tube('rope', [[-0.09, -0.19, -0.085], [0, -0.09, 0], [0.09, -0.19, 0.085]], 0.007, undefined, { steps: 14 }),
      box('oak', 0.23, 0.17, 0.23, [0, -0.275, 0], { c: 0.006 }), [-1, 1].map((s) => [box('walnut', 0.25, 0.03, 0.25, [0, -0.275 + s * 0.078, 0], { c: 0.005 }), [-1, 1].map((z) => box('walnut', 0.032, 0.14, 0.032, [s * 0.107, -0.275, z * 0.107], { c: 0.004 }))]))
    k.joint('crank', 'drum', 'rx', -1)
    k.joint('pawl', 'pawl', 'rx')
    k.joint('hoist', 'load', 'ty')
    k.joint('rope', 'rope', 'sy')
    k.joint('hold', 'pawl', 'rx')
    k.joint('sway', 'load', 'rz')
  },
  drive: (j) => { const saw = (((j.crank % 30) + 30) % 30) / 30, y = j.crank * deg * DRUM; return { pawl: -Math.max(0, 15 * (saw < 0.86 ? saw / 0.86 : (1 - saw) / 0.14) - Math.max(0, -(j.hold ?? 0))) , hoist: y, rope: 0.88 - y - 1 } },
  rules: [{ when: (j, v) => v.crank < -2 && j.crank % 30 > 8, need: (j) => j.hold < -14, say: 'the pawl is held off while the drum runs back' }],
  solid: { frame: [[0.08, 1.4, 0.6, [-0.34, 0.7, 0]], [0.08, 1.4, 0.6, [0.34, 0.7, 0]]], load: 'box' }, view: { yaw: 34, pitch: 10 },
  clips: [
    { id: 'raise', label: 'Raise', from: 'lowered', to: 'raised', note: 'Three pulls on the crank.', tracks: { crank: (t) => t.to(187, 0.95, 'inout').to(180, 0.12).wait(0.16).to(367, 0.85, 'inout').to(360, 0.12).wait(0.16).to(576, 0.95, 'inout').to(HAUL, 0.14), sway: (t) => t.wait(0.3).settle(2.4, 3.3, 0.9, 0.7) }, events: [[0.08, 'Ratchet runs', 'ratchet'], [1.06, 'Pawl holds', 'clank', 0.5], [1.3, 'Second pull', 'ratchet'], [2.18, 'Pawl holds again', 'clank', 0.5], [2.45, 'Third pull', 'ratchet'], [3.46, 'Load hangs', 'clank', 0.6]] },
    { id: 'lower', label: 'Lower', from: 'raised', to: 'lowered', note: 'Pawl off, hand on the crank.', tracks: { hold: (t) => t.to(-24, 0.18, 'out').until(2.55).fall(0, 0.1, 0.3, 1), crank: (t) => t.wait(0.22).grind(0, 2.25, 3, 0.45) }, events: [[0.1, 'Pawl lifts', 'click'], [0.3, 'Rope pays out', 'creak', 0.5], [2.46, 'Load lands', 'thudWood', 0.6], [2.65, 'Pawl drops', 'latch', 0.6]] },
    { id: 'release', label: 'Let go', from: 'raised', to: 'lowered', note: 'The crank spins and the load drops.', tracks: { hold: (t) => t.to(-26, 0.08, 'out').wait(0.75).fall(0, 0.1, 0.3, 1), crank: (t) => t.wait(0.08).fall(0, 0.46, 0.14, 1) }, events: [[0.05, 'Pawl kicks out', 'clank'], [0.54, 'Load hits the ground', 'thudWood']] }
  ]
}

const HOLE = [0, 2.62, 0.02], ARM = 1.92
const bridge = {
  id: 'drawbridge', name: 'Drawbridge', group: 'Machines', texel: 0.6,
  note: 'The chains run through the wall and pay out exactly as the deck falls.',
  states: { raised: { deck: -86 }, lowered: {} },
  build(k) {
    const jag = (s) => [[0.87, 0], [1.62, 0], [1.62, 2.9], [0, 2.9], [0, 2.38], [0.33, 2.3], [0.62, 2.1], [0.8, 1.82], [0.87, 1.5]].map(([x, y]) => [s * x, y])
    k.part('tower', null, [0, 0, 0],
      [-1, 1].map((s) => [extrude('stone', jag(s), 0.44, [0, 0, -0.22], { c: 0.012 }), row(6, (i) => box('stone', 0.34 + (i % 2) * 0.12, 0.44, 0.075, [s * (1.44 - (i % 2) * 0.06), 0.24 + i * 0.47, 0.012], { c: 0.018 })), row(3, (i) => box('stone', 0.36, 0.34, 0.5, [s * (0.22 + i * 0.6), 3.09, -0.22], { c: 0.022 })),
        cyl('iron', 0.12, 0.03, [s * 0.74, HOLE[1], 0.012], { axis: 'z', bore: 0.066, seg: 24 }), cyl('ink', 0.068, 0.012, [s * 0.74, HOLE[1], 0.002], { axis: 'z', seg: 20 })]),
      row(9, (i) => { const a = (180 / 8) * i * deg; return arc('stone', 0.89, 1.17 + (i % 2) * 0.05, 0.09, a / deg - 10.4, a / deg + 10.4, [0, 1.48, 0.02], { seg: 4, c: 0.014 }) }), box('stone', 3.24, 0.12, 0.05, [0, 2.88, 0.02], { c: 0.014 }),
      box('stone', 1.76, 0.07, 0.62, [0, 0.0, -0.2], { c: 0.012 }), [-0.8, 0, 0.8].map((x) => box('iron', 0.1, 0.09, 0.08, [x, 0.05, 0.08])))
    k.part('deck', 'tower', [0, 0.075, 0.12],
      row(9, (i) => box('oak', 1.66, 0.055, 0.222, [0, 0.0, 0.135 + i * 0.226], { c: 0.008 })), [-0.68, 0, 0.68].map((x) => box('walnut', 0.12, 0.06, 1.98, [x, -0.056, 1.04], { c: 0.01 })), [-0.68, 0.68].map((x) => [box('iron', 0.07, 0.012, 1.96, [x, 0.032, 1.03]), row(9, (i) => rivet('iron', 0.016, [x, 0.037, 0.135 + i * 0.226], [0, 0, 0]))]),
      cyl('iron', 0.028, 1.74, [0, 0, 0], { axis: 'x', seg: 16 }), box('iron', 1.68, 0.075, 0.03, [0, -0.002, 2.06]), [-0.74, 0.74].map((x) => torus('iron', 0.045, 0.012, [x, 0.06, ARM], { rot: [0, 90, 0], seg: 18 })))
    ;[-1, 1].forEach((s) => { for (let c = 0; c < 30; c++) { const n = `chain_${s < 0 ? 'l' : 'r'}_${c}`; s < 0 && !c ? k.part(n, null, [0, 0, 0], link('iron', 0.166, 0.082, 0.014)) : k.copies('chain_l_0', n, null, [0, 0, 0]) } })
    k.joint('deck', 'deck', 'rx')
  },
  pose(j, get) {
    const a = j.deck * deg, y = 0.1, z = ARM, end = [0.075 + y * Math.cos(a) - z * Math.sin(a), 0.12 + y * Math.sin(a) + z * Math.cos(a)]
    const len = Math.hypot(HOLE[1] - end[0], HOLE[2] - end[1])
    for (const s of [-1, 1]) {
      const x = s * 0.74, path = (d) => {
        if (d <= len) { const f = d / len; return [x, end[0] + (HOLE[1] - end[0]) * f, end[1] + (HOLE[2] - end[1]) * f] }
        const over = d - len
        return over < 0.56 ? [x, HOLE[1], HOLE[2] - over] : [x, HOLE[1] - (over - 0.56), HOLE[2] - 0.56]
      }
      layChain(get, Array.from({ length: 30 }, (_, c) => `chain_${s < 0 ? 'l' : 'r'}_${c}`), path, 0.06, 0.124)
    }
  },
  solid: { tower: [[0.75, 2.9, 0.44, [-1.245, 1.45, -0.22]], [0.75, 2.9, 0.44, [1.245, 1.45, -0.22]], [1.75, 0.5, 0.44, [0, 2.65, -0.22]]], deck: 'box' }, view: { yaw: 32, pitch: 11 },
  clips: [
    { id: 'lower', label: 'Lower', from: 'raised', to: 'lowered', note: 'Paid out hand over hand.', tracks: { deck: (t) => t.to(-80, 0.6, 'in').grind(-3, 2.7, 5, 0.35).fall(0, 0.16, 0.12, 1) }, events: [[0.1, 'Chains take the load', 'chain'], [1.1, 'Chains run', 'chain'], [2.2, 'Chains run on', 'chain'], [3.46, 'Deck lands', 'thudWood'], [3.5, 'Way is clear', null]] },
    { id: 'raise', label: 'Raise', from: 'lowered', to: 'raised', note: 'Slow to lift, seats hard.', tracks: { deck: (t) => t.to(-1.5, 0.25, 'out').grind(-83, 3, 6, 0.4).to(-86.4, 0.22, 'in').to(-86, 0.1) }, events: [[0.05, 'Deck breaks free', 'creak'], [0.4, 'Chains haul', 'chain'], [1.6, 'Chains haul on', 'chain'], [2.7, 'Chains haul on again', 'chain'], [3.46, 'Deck seats', 'thudWood', 0.6]] },
    { id: 'drop', label: 'Cut loose', from: 'raised', to: 'lowered', note: 'Topples like a felled tree.', tracks: { deck: (t) => t.to(-82, 0.45, 'in').fall(0, 0.78, 0.13, 2) }, events: [[0.02, 'Chains let go', 'chain'], [1.23, 'Deck slams down', 'thudWood']] }
  ]
}

const L = 0.92, SPREAD = -0.44, LOW = 0.2, HIGH = 1.18
const lift = {
  id: 'scissor_lift', name: 'Scissor lift', group: 'Machines', texel: 1,
  note: 'Every arm angle is solved from the platform height, so the pins never drift apart.',
  states: { lowered: {}, raised: { height: HIGH - LOW, light: 180 } },
  build(k) {
    const bezel = signal(k, 'light', null, [0.4, 0.075, 0.345], 0.018), stripes = (n, w) => row(n, (i) => extrude('ink', [[0, 0], [w * 0.5, 0], [w * 0.5 + 0.03, 0.05], [0.03, 0.05]], 0.003, [-0.52 + i * w, 0, 0], { c: 0.0005 }))
    k.part('base', null, [0, 0, 0], [-1, 1].map((s) => [box('charcoal', 1.14, 0.09, 0.07, [0, 0.075, s * 0.3], { c: 0.01 }), box('charcoal', 0.07, 0.09, 0.55, [s * 0.535, 0.075, 0], { c: 0.01 }), [-1, 1].map((z) => cyl('rubber', 0.045, 0.03, [s * 0.5, 0.015, z * 0.28]))]), box('gunmetal', 1.04, 0.02, 0.55, [0, 0.045, 0]), box('gunmetal', 0.22, 0.05, 0.2, [0.34, 0.08, 0], { c: 0.012 }), bezel.place([0.4, 0.075, 0.345]), [-1, 1].map((s) => box('steel', 0.08, 0.06, 0.02, [SPREAD, 0.1, s * 0.254])))
    k.part('platform', null, [0, 0.1 + LOW, 0], [-1, 1].map((s) => [box('yellow', 1.18, 0.07, 0.05, [0, 0.045, s * 0.315], { c: 0.008 }), stripes(13, 0.08).map((p) => p.place(s > 0 ? [0, 0.02, 0.341] : [0, 0.02, -0.341], s > 0 ? undefined : [0, 180, 0])), box('yellow', 0.05, 0.07, 0.58, [s * 0.565, 0.045, 0], { c: 0.008 }), box('steel', 0.08, 0.06, 0.02, [SPREAD, 0, s * 0.254]),
      [-1, 0, 1].map((x) => cyl('yellow', 0.016, 0.42, [x * 0.555, 0.29, s * 0.305], { seg: 14 })), cyl('yellow', 0.016, 1.13, [0, 0.5, s * 0.305], { axis: 'x', seg: 14 }), cyl('yellow', 0.012, 1.1, [0, 0.31, s * 0.305], { axis: 'x', seg: 12 })]), cyl('yellow', 0.016, 0.61, [-0.555, 0.5, 0], { axis: 'z', seg: 14 }), cyl('yellow', 0.012, 0.61, [-0.555, 0.31, 0], { axis: 'z', seg: 12 }),
      box('gunmetal', 1.08, 0.016, 0.58, [0, 0.072, 0]), row(9, (i) => row(4, (n) => box('gunmetal', 0.05, 0.006, 0.012, [-0.46 + i * 0.115, 0.081, -0.21 + n * 0.14], { rot: [0, (i + n) % 2 ? 45 : -45, 0], c: 0.002 }))))
    const arm = (name, z, roll) => k.part(name, null, [0, 0, 0], [-1, 1].map((s) => [extrude('red', [...circle(0.032, 9, L / 2, 0, -Math.PI / 2).slice(0, 5), [L / 2, 0.032], ...circle(0.032, 9, -L / 2, 0, Math.PI / 2).slice(0, 5), [-L / 2, -0.032]], 0.02, [0, 0, s * z], { c: 0.003 }), [-L / 2, 0, L / 2].map((x) => cyl('steel', 0.017, 0.006, [x, 0, s * (z + 0.0125)], { axis: 'z', seg: 14 }))]), roll ? [-L / 2, 0, L / 2].map((x) => cyl('steel', 0.013, z * 2 - 0.02, [x, 0, 0], { axis: 'z', seg: 12 })) : [])
    for (const n of [1, 2]) { arm(`arm_${n}a`, 0.232, true); arm(`arm_${n}b`, 0.206, false) }
    k.part('ram', null, [0, 0, 0], cyl('charcoal', 0.032, 0.47, [0, 0.235, 0]), cyl('steel', 0.036, 0.03, [0, 0.46, 0]))
    k.part('piston', null, [0, 0, 0], cyl('steel', 0.018, 0.51, [0, 0.255, 0], { seg: 16 }), cyl('steel', 0.028, 0.07, [0, 0, 0], { axis: 'z', seg: 16 }))
    k.joint('height', 'platform', 'ty')
  },
  pose(j, get) {
    const h = (LOW + j.height) / 2, a = Math.asin(h / L), reach = Math.cos(a) * L
    for (const n of [1, 2]) for (const [side, s] of [['a', 1], ['b', -1]]) { const o = get(`arm_${n}${side}`); o.t = [SPREAD + reach / 2, 0.1 + h * (n - 0.5), 0]; o.r = [0, 0, (s * a) / deg] }
    const foot = [0.36, 0.105, 0], pin = [SPREAD + reach / 2 - Math.cos(a) * L * 0.18, 0.1 + h * 1.5 - Math.sin(a) * L * 0.18, 0]
    aim(get('ram'), foot, pin)
    aim(get('piston'), pin, foot)
  },
  solid: { base: 'box', platform: [[1.18, 0.08, 0.66, [0, 0.045, 0]], [1.18, 0.42, 0.04, [0, 0.29, 0.305]], [1.18, 0.42, 0.04, [0, 0.29, -0.305]], [0.04, 0.42, 0.6, [-0.555, 0.29, 0]]] }, view: { yaw: 32, pitch: 11 },
  clips: [
    { id: 'raise', label: 'Raise', from: 'lowered', to: 'raised', note: 'Soft start, soft stop, a little spring.', tracks: { light: (t) => t.to(180, 0.12), height: (t) => t.wait(0.15).to(HIGH - LOW, 2.5, 'smooth').settle(-0.007, 0.5, 4, 6) }, events: [[0.02, 'Signal turns green', 'beep'], [0.18, 'Pump runs', 'motor'], [1.4, 'Pump runs on', 'motor', 0.9], [2.65, 'Platform stops', 'hiss', 0.5]] },
    { id: 'lower', label: 'Lower', from: 'raised', to: 'lowered', note: 'Bleeds down and settles.', tracks: { height: (t) => t.wait(0.05).to(0.012, 2.2, 'smooth').fall(0, 0.08, 0.15, 1), light: (t) => t.wait(2.3).to(0, 0.12) }, events: [[0.05, 'Valve opens', 'hiss'], [2.32, 'Platform lands', 'thudMetal', 0.5]] },
    { id: 'overload', label: 'Overload', from: 'lowered', to: 'lowered', note: 'Strains, gives up, sinks.', tracks: { height: (t) => t.wait(0.1).to(0.12, 0.7, 'out').settle(0.004, 0.5, 13, 2).to(0, 0.55, 'in').settle(0.003, 0.25, 9, 9) }, events: [[0.1, 'Pump strains', 'motor'], [0.85, 'Overload alarm', 'deny'], [1.85, 'Platform lands', 'thudMetal', 0.6]] }
  ]
}

// Tooth counts set every speed. Offsets put a gap of one gear opposite a tooth of its neighbor.
const M = 0.0105, TA = 48, TB = 24, TC = 16
const mesh = (from, to, dir, offset) => { const a = 360 / from, b = 360 / to, f = (dir - offset) / a; return dir + 180 - (0.5 - f) * b }
const DB = 28, DC = -34, OB = mesh(TA, TB, DB, 0), OC = mesh(TB, TC, DC, OB)
const PA = [-0.2, 0.42], at = (p, d, r) => [p[0] + Math.cos(d * deg) * r, p[1] + Math.sin(d * deg) * r], PB = at(PA, DB, (M * (TA + TB)) / 2), PC = at(PB, DC, (M * (TB + TC)) / 2), CRANK = 0.062, ROD = 0.27
const engine = {
  id: 'gear_engine', name: 'Gear engine', group: 'Machines', texel: 1.5,
  note: 'Forty-eight, twenty-four and sixteen teeth. Start, loop and stop join at matching speed.',
  states: { stopped: {}, running: {} },
  build(k) {
    const post = (p, r, len = 0.13) => [cyl('gunmetal', r, 0.05, [p[0], p[1], -0.035], { axis: 'z' }), cyl('steel', r * 0.5, len, [p[0], p[1], len / 2 - 0.055], { axis: 'z', seg: 16 })]
    k.part('frame', null, [0, 0, 0],
      extrude('navy', [[-0.52, 0.03], [0.5, 0.03], [0.5, 0.62], [0.36, 0.76], [-0.38, 0.76], [-0.52, 0.62]], 0.03, [0, 0, -0.075], { c: 0.006, holes: [circle(0.17, 32, PA[0], PA[1])] }), box('charcoal', 1.14, 0.05, 0.3, [-0.01, 0.025, 0], { c: 0.01 }), [-0.5, 0.48].flatMap((x) => [-0.11, 0.11].map((z) => bolt('steel', 0.016, [x, 0.05, z], [0, 0, 0]))),
      [[-0.47, 0.08], [0.45, 0.08], [0.45, 0.59], [-0.47, 0.59]].map(([x, y]) => bolt('brass', 0.014, [x, y, -0.06])), [-1, 1].map((s) => box('navy', 0.44, 0.05, 0.024, [PA[0], PA[1], -0.075], { rot: [0, 0, s * 45], c: 0.004 })), post(PA, 0.05), post(PB, 0.036, 0.08), post(PC, 0.03),
      box('gunmetal', 0.19, 0.12, 0.05, [PB[0], PB[1] - 0.345, -0.035], { c: 0.008 }), [-1, 1].map((s) => box('brass', 0.022, 0.15, 0.05, [PB[0] + s * 0.049, PB[1] - 0.29, 0.045], { c: 0.004 })))
    k.part('main', 'frame', [PA[0], PA[1], 0], gear('brass', (M * TA) / 2, TA, 0.03, undefined, { spokes: 6, bore: 0.027 }), cyl('brass', 0.055, 0.044, [0, 0, 0], { axis: 'z', bore: 0.026 }), cyl('steel', 0.036, 0.012, [0, 0, 0.032], { axis: 'z', seg: 6 }), arc('red', 0.196, 0.212, 0.0325, -14, 14))
    k.part('second', 'frame', [PB[0], PB[1], 0], gear('steel', (M * TB) / 2, TB, 0.03, undefined, { spokes: 4, bore: 0.02 }), cyl('steel', 0.036, 0.04, [0, 0, 0], { axis: 'z', bore: 0.019 }), cyl('brass', 0.013, 0.05, [CRANK, 0, 0.036], { axis: 'z', seg: 16 }), extrude('steel', [...circle(0.022, 13, CRANK, 0, -Math.PI / 2).slice(0, 7), ...circle(0.034, 13, 0, 0, Math.PI / 2).slice(0, 7)], 0.012, [0, 0, 0.022], { c: 0.002 }))
    k.part('third', 'frame', [PC[0], PC[1], 0], gear('copper', (M * TC) / 2, TC, 0.03, undefined, { bore: 0.016 }), cyl('copper', 0.03, 0.044, [0, 0, 0], { axis: 'z', bore: 0.0155 }), around(5, (a) => cyl('steel', 0.0075, 0.034, [Math.cos(a) * 0.048, Math.sin(a) * 0.048, 0], { axis: 'z', seg: 12 })))
    k.part('rod', 'frame', [0, 0, 0], box('steel', 0.016, ROD - 0.03, 0.01, [0, ROD / 2, 0], { c: 0.002 }), cyl('steel', 0.022, 0.014, [0, 0, 0], { axis: 'z', bore: 0.0135 }), cyl('steel', 0.017, 0.014, [0, ROD, 0], { axis: 'z' }))
    k.part('slider', 'frame', [PB[0], 0, 0.052], box('red', 0.07, 0.05, 0.036, [0, 0, -0.012], { c: 0.005 }), cyl('steel', 0.012, 0.09, [0, -0.06, -0.012]), cyl('brass', 0.008, 0.02, [0, 0, 0.014], { axis: 'z', seg: 12 }))
    k.joint('turn', 'main', 'rz')
    k.joint('second', 'second', 'rz')
    k.joint('third', 'third', 'rz')
  },
  drive: (j) => ({ second: OB - (j.turn * TA) / TB, third: OC + (j.turn * TA) / TC }),
  pose(j, get) {
    const a = j.second * deg, pin = [PB[0] + Math.cos(a) * CRANK, PB[1] + Math.sin(a) * CRANK, 0.056], y = pin[1] - Math.sqrt(ROD ** 2 - (pin[0] - PB[0]) ** 2)
    aim(get('rod'), pin, [PB[0], y, 0.056])
    get('slider').t[1] = y
  },
  solid: { frame: 'box' }, view: { yaw: 22, pitch: 9 },
  clips: [
    { id: 'start', label: 'Start', from: 'stopped', to: 'running', note: 'Winds up over one turn.', tracks: { turn: (t) => t.to(360, 4, 'spinup') }, wraps: ['turn'], loop: true, once: true, events: [[0.02, 'Gears take up', 'clank', 0.5], [0.4, 'Gears wind up', 'motor', 0.6], [2, 'Gears run', 'motor', 0.7]] },
    { id: 'run', label: 'Keep running', from: 'running', to: 'running', note: 'Loops without a seam.', tracks: { turn: (t) => t.to(360, 2, 'linear') }, wraps: ['turn'], loop: true, events: [[0.02, 'Gears run', 'motor', 0.7], [1, 'Gears run on', 'motor', 0.7]] },
    { id: 'stop', label: 'Stop', from: 'running', to: 'stopped', note: 'Coasts through one last turn.', tracks: { turn: (t) => t.to(360, 4, 'spindown') }, wraps: ['turn'], loop: true, once: true, events: [[0.02, 'Power cut', 'click'], [0.1, 'Gears coast', 'motor', 0.5], [3.85, 'Gears stop', 'clank', 0.3]] }
  ]
}
export default [winch, bridge, lift, engine]

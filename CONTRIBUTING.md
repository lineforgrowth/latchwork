# Add or improve an object

Good first contributions are a new clip for an existing object, a better sound, or an engine we have not tested.

## Make an object

1. Pick the file in `src/objects` that fits, and copy a small object such as `lever`.
2. In `build(k)`, add parts with `k.part(name, parent, position, ...shapes)`. The shapes live in `src/kit.js`. Use meters, with Y up and the front facing +Z.
3. Name the axes that move with `k.joint(joint, part, axis)`. `rx` turns around X in degrees and `ty` slides along Y in meters.
4. List the `states` as joint values. The first state is where the object starts.
5. Write each clip as tracks. A track must end on the value its `to` state names.

```js
{ id: 'close', label: 'Close', from: 'open', to: 'closed', note: 'Tips past balance and drops.',
  tracks: { lid: (t) => t.to(-78, 0.42, 'in').fall(0, 0.44, 0.2, 2) },
  events: [[0.86, 'Lid slams', 'thudWood']] }
```

| Track step | Use it for |
| --- | --- |
| `to(value, seconds, ease)` | A plain move |
| `fall(value, seconds, bounce, count)` | Gravity, then a hard stop |
| `settle(amount, seconds, hz, damping)` | A wobble that dies away |
| `grind(value, seconds, catches, stick)` | Dry hinges and stone on stone |
| `clicks(value, seconds, count)` | Dials and ratchets |
| `wait(seconds)`, `until(time)` | Holding still |

Use `drive` for parts that follow other parts, such as bolts that follow a wheel. Use `rules` for anything the mechanism must never do. The audit checks them on every frame.

## Check it

```sh
npm run assets
npm run audit -- lever
npm test
node tools/sheet.mjs lever@pull:0@pull:0.4@pull:9
```

The last command draws the clip at three moments into `.work/sheet.jpg`. It needs Google Chrome, as does `npm run stills`, which redraws the thumbnails. `npm run trailer` films the trailer again and also needs ffmpeg.

If the audit reports two parts passing through each other, move or reshape them. Add a `touch` pair only when one part really sits inside a socket in the other, and say so in a comment.

If you have the engines installed, `npm run test:godot` and `npm run test:blender` play every clip there.

## Send it

Open a pull request with an image from the sheet and one sentence on how the object should feel. Only send work you made yourself and can share under the MIT license.

[![Eleven of the 24 Latchwork objects on a green studio floor](viewer/cover.jpg)](https://lineforgrowth.github.io/latchwork/)

# Latchwork

**[Try the live demo](https://lineforgrowth.github.io/latchwork/)** or [watch the 29-second trailer with sound](https://lineforgrowth.github.io/latchwork/trailer.mp4).

Latchwork is a free library of 24 animated objects for games: doors, chests, levers, locks and machines. Each one is a GLB file with real moving parts, sound markers and simple colliders.

Every clip starts and ends on a named state. A chest is `closed` or `open`, and a vault is `locked`, `unlocked` or `open`. You can play any clip that leaves the current state, and the pose always matches.

[![Six objects opening, closing, locking and lifting](viewer/demo.gif)](https://lineforgrowth.github.io/latchwork/trailer.mp4)

## Use it

**Any engine or tool that reads glTF.** Download one file from the [demo](https://lineforgrowth.github.io/latchwork/) or the [library](library) folder. Clips are named after what they do.

**three.js.** Copy `library` into your site's public folder and install the runtime with `npm install github:lineforgrowth/latchwork`.

```js
import { openLibrary } from 'latchwork'

const library = await openLibrary('/library')
const chest = await library.load('chest')
scene.add(chest.root)

chest.on('event', (e) => playSound(e.sound, e.gain))
chest.on('state', (state) => console.log(state)) // "open"
chest.play('open')

// In your frame loop:
chest.update(deltaSeconds)
```

**Godot 4.** Copy [`godot/addons/latchwork`](godot/addons/latchwork) and the `library` folder into your project. Add a `LatchworkObject` node, set its `object_id` and call `interact()`. [Godot guide](godot/README.md)

**Blender.** Open [`Latchwork.blend`](blender/Latchwork.blend). Each object has its own collection, and each clip is an NLA track.

## What is in a clip

[`catalog.json`](library/catalog.json) describes every object. This is one marker from the chest:

```json
{ "id": "lid_slams", "label": "Lid slams", "time": 0.86, "frame": 52, "sound": "thudWood", "gain": 1 }
```

- **Events** say when a latch clicks, a door slams or the way is clear for the player.
- **Sounds** are 25 original WAV files in [`library/sounds`](library/sounds).
- **Colliders** are boxes attached to the parts that move.
- **Units** are meters at real size, with Y up and the front facing +Z.

## Objects

| Object | States | Clips |
| --- | --- | --- |
| [Plank door](https://lineforgrowth.github.io/latchwork/#door) | closed, open | `open` `close` `locked` `kick` |
| [Vault door](https://lineforgrowth.github.io/latchwork/#vault) | locked, unlocked, open | `unlock` `open` `close` `lock` `locked` |
| [Blast door](https://lineforgrowth.github.io/latchwork/#blast_door) | closed, open | `open` `close` `denied` `emergency` |
| [Portcullis](https://lineforgrowth.github.io/latchwork/#portcullis) | down, up | `raise` `drop` `lower` `shake` |
| [Cellar hatch](https://lineforgrowth.github.io/latchwork/#hatch) | closed, open | `open` `close` `knock` |
| [Treasure chest](https://lineforgrowth.github.io/latchwork/#chest) | closed, open | `open` `close` `locked` `burst` |
| [Dial safe](https://lineforgrowth.github.io/latchwork/#safe) | locked, unlocked, open | `unlock` `open` `close` `lock` `wrong` |
| [Supply crate](https://lineforgrowth.github.io/latchwork/#supply_crate) | closed, open | `open` `close` `pop` |
| [Drawer cabinet](https://lineforgrowth.github.io/latchwork/#drawers) | closed, open, ransacked | `open` `close` `ransack` `tidy` |
| [Sarcophagus](https://lineforgrowth.github.io/latchwork/#sarcophagus) | sealed, open | `open` `close` `stir` |
| [Floor lever](https://lineforgrowth.github.io/latchwork/#lever) | off, on | `pull` `push` `stuck` |
| [Guarded button](https://lineforgrowth.github.io/latchwork/#guarded_button) | covered, ready | `lift` `press` `cover` |
| [Valve wheel](https://lineforgrowth.github.io/latchwork/#valve) | shut, open | `open` `close` `seized` |
| [Pressure plate](https://lineforgrowth.github.io/latchwork/#pressure_plate) | up, down | `press` `release` `light_step` |
| [Knife switch](https://lineforgrowth.github.io/latchwork/#knife_switch) | off, on | `throw` `pull` `trip` |
| [Padlock](https://lineforgrowth.github.io/latchwork/#padlock) | locked, open | `unlock` `lock` `wrong_key` |
| [Lever lock](https://lineforgrowth.github.io/latchwork/#lever_lock) | locked, unlocked | `unlock` `lock` `blocked` |
| [Combination lock](https://lineforgrowth.github.io/latchwork/#combination_lock) | locked, open | `enter` `scramble` `tug` |
| [Slide bolt](https://lineforgrowth.github.io/latchwork/#slide_bolt) | shut, open | `draw` `shoot` `rattle` |
| [Keypad](https://lineforgrowth.github.io/latchwork/#keypad) | locked, unlocked | `enter` `wrong` `relock` |
| [Ratchet winch](https://lineforgrowth.github.io/latchwork/#winch) | lowered, raised | `raise` `lower` `release` |
| [Drawbridge](https://lineforgrowth.github.io/latchwork/#drawbridge) | raised, lowered | `lower` `raise` `drop` |
| [Scissor lift](https://lineforgrowth.github.io/latchwork/#scissor_lift) | lowered, raised | `raise` `lower` `overload` |
| [Gear engine](https://lineforgrowth.github.io/latchwork/#gear_engine) | stopped, running | `start` `run` `stop` |

## How it is checked

`npm run audit` plays all 81 clips frame by frame and fails when:

- a clip does not begin or end exactly on its state
- a mechanism breaks its own rules, such as a safe opening with its bolts still out
- a moving part passes through another part

It tests points inside each part, so very thin contact can slip past it. Chain links and ropes are skipped. The GLB files are also validated against the glTF specification, played in Godot 4.7 and imported into Blender 5.3. Unity and Unreal Engine have not been tested.

## Build it

You need Node.js 22.12 or newer.

```sh
npm ci
npm test
npm run audit
npm run dev
```

The models, textures, motion and sounds all come from code in [`src`](src) and [`tools`](tools). After you edit an object, run `npm run assets` to rebuild the library. To add your own, read [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Use it in free or commercial games. Keep the license text with copies of the library. The demo site's third-party parts are listed in [NOTICE](NOTICE).

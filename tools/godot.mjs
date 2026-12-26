// Copies the library into the Godot project, imports it and plays every clip headless.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs'
const godot = process.env.GODOT ?? 'godot'
// Only changed files are copied, so Godot reimports just those.
const same = (a, b) => fs.existsSync(b) && fs.readFileSync(a).equals(fs.readFileSync(b))
fs.cpSync('library', 'godot/library', { recursive: true, filter: (p) => !p.includes('textures') && (fs.statSync(p).isDirectory() || !same(p, p.replace(/^library/, 'godot/library'))) })
if (process.argv.includes('--copy')) process.exit()
const run = (...a) => promisify(execFile)(godot, ['--headless', '--path', 'godot', ...a], { timeout: 120000 })
await run('--import')
// Several short runs side by side finish sooner than one long one.
const parts = 4
const results = await Promise.all(Array.from({ length: parts }, (_, i) => run('--script', 'res://tests/run.gd', '--', String(i), String(parts)).catch((e) => ((process.exitCode = 1), e))))
let clips = 0, objects = 0, finished = 0
for (const { stdout = '', stderr = '' } of results) {
  for (const l of `${stdout}\n${stderr}`.split('\n')) if (/FAIL|SCRIPT ERROR/.test(l)) { console.log(l); process.exitCode = 1 }
  const m = stdout.match(/Godot played (\d+) clips from (\d+) objects/)
  if (m) { clips += +m[1]; objects += +m[2]; finished++ }
}
if (finished < parts) { console.log('FAIL a Godot run stopped early'); process.exitCode = 1 }
console.log(`Godot played ${clips} clips from ${objects} objects`)

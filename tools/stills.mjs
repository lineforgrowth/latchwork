// Renders the library thumbnails and the social cover from the shipped GLB files.
import fs from 'node:fs'
import sharp from 'sharp'
import { openCamera } from './camera.mjs'
const { objects } = JSON.parse(fs.readFileSync('library/catalog.json', 'utf8'))
const poses = { door: ['open', 1.1], vault: ['open', 1.25], blast_door: ['open', 1.2], portcullis: ['raise', 1.4], hatch: ['open', 9], chest: ['open', 9], safe: ['open', 9], supply_crate: ['open', 9], drawers: ['ransack', 9], sarcophagus: ['open', 1.7], guarded_button: ['lift', 9], pressure_plate: ['press', 9], knife_switch: ['throw', 0.27], padlock: ['unlock', 9], lever_lock: ['unlock', 0.72], combination_lock: ['enter', 9], slide_bolt: ['draw', 0.4], keypad: ['enter', 1.2], winch: ['raise', 1.6], drawbridge: ['lower', 2.2], scissor_lift: ['raise', 9], gear_engine: ['run', 0.4] }
const cam = await openCamera(3)
try {
  fs.mkdirSync('viewer/thumbs', { recursive: true })
  const shots = await cam.shootAll(objects.map((o) => ({ id: o.id, view: o.view, bounds: o.bounds, clip: poses[o.id]?.[0], time: poses[o.id]?.[1], w: 900, h: 720, zoom: 1.32, shadows: true })))
  await Promise.all(shots.map((s, i) => sharp(s).resize(300, 240).jpeg({ quality: 84 }).toFile(`viewer/thumbs/${objects[i].id}.jpg`)))
  await sharp(await cam.cover(objects)).resize(1800, 945).jpeg({ quality: 88 }).toFile('viewer/cover.jpg')
} finally { await cam.close() }
console.log(`${objects.length} thumbnails and the cover rendered`)

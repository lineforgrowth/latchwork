// Bundles the viewer and copies the library into dist, ready for any static host.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { rolldown } from 'rolldown'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const SITE = 'https://lineforgrowth.github.io/latchwork/'
const { objects } = JSON.parse(fs.readFileSync('library/catalog.json', 'utf8')), clips = objects.reduce((n, o) => n + o.clips.length, 0)
const b = await rolldown({ input: 'viewer/app.js', platform: 'browser', onwarn: (w) => { throw new Error(w.message) } })
fs.rmSync('dist', { recursive: true, force: true })
await b.write({ file: 'dist/app.js', format: 'es', minify: true, codeSplitting: false })
await b.close()
const about = `${objects.length} animated doors, chests, levers, locks and machines for games. Work them by hand, then download the GLB.`
fs.writeFileSync('dist/index.html', `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Latchwork, animated objects for games</title>
<meta name="description" content="${about}">
<meta name="theme-color" content="#7d9e90">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self' blob:; object-src 'none'; base-uri 'none'">
<link rel="canonical" href="${SITE}">
<link rel="icon" href="./icon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:title" content="Latchwork, animated objects for games">
<meta property="og:description" content="${about}">
<meta property="og:url" content="${SITE}">
<meta property="og:image" content="${SITE}cover.jpg">
<meta property="og:image:width" content="1800">
<meta property="og:image:height" content="945">
<meta property="og:image:alt" content="A treasure chest, vault door, floor lever and other mechanical objects on a green studio floor.">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="./archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="./theme.css">
</head>
<body>
${fs.readFileSync('viewer/body.html', 'utf8').replace('Search 24 objects', `Search ${objects.length} objects`)}
<script type="module" src="./app.js"></script>
</body>
</html>
`)
fs.copyFileSync('NOTICE', 'dist/NOTICE.txt')
fs.copyFileSync('node_modules/three/LICENSE', 'dist/three-LICENSE.txt')
for (const f of ['theme.css', 'icon.svg', 'cover.jpg', 'trailer.mp4']) if (fs.existsSync(`viewer/${f}`)) fs.copyFileSync(`viewer/${f}`, `dist/${f}`)
fs.copyFileSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2', 'dist/archivo.woff2')
fs.copyFileSync('node_modules/@fontsource-variable/archivo/LICENSE', 'dist/archivo-LICENSE.txt')
fs.cpSync('viewer/thumbs', 'dist/thumbs', { recursive: true })
fs.cpSync('library', 'dist/library', { recursive: true, filter: (p) => !p.includes('textures') })
console.log(`dist ready: ${objects.length} objects, ${clips} clips, app.js ${(fs.statSync('dist/app.js').size / 1024).toFixed(0)} KB`)

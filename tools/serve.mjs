import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.wav': 'audio/wav', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' }
export const serve = (root, port = 0) =>
  new Promise((done) => {
    const base = path.resolve(root)
    const s = http.createServer((q, r) => {
      const rel = decodeURIComponent(new URL(q.url, 'http://x').pathname)
      let file = path.join(base, rel)
      if (file !== base && !file.startsWith(base + path.sep)) return r.writeHead(403).end()
      if (rel.endsWith('/')) file = path.join(file, 'index.html')
      fs.readFile(file, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }).end(d)))
    })
    s.listen(port, '127.0.0.1', () => done(s))
  })
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const s = await serve(new URL('../dist', import.meta.url).pathname.replaceAll('%20', ' '), Number(process.env.PORT ?? 4173))
  console.log(`http://localhost:${s.address().port}/`)
}

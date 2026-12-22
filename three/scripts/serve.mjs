import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const home = fileURLToPath(new URL('../', import.meta.url))
const root = path.resolve(home, existsSync(path.join(home, 'out/index.html')) ? 'out' : '.')
const port = Number(process.env.PORT || process.argv[2] || 4101)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
}
if (!existsSync(path.join(root, 'index.html'))) throw Error('请先执行 npm run build')
const server = createServer((req, res) => {
  function missing() {
    res.writeHead(404)
    res.end()
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return missing()
  try {
    const url = new URL(req.url, 'http://127.0.0.1')
    let name = decodeURIComponent(url.pathname)
    if (name.includes('\\') || name.includes(':') || name.includes('\0')) return missing()
    if (name.endsWith('/')) name += 'index.html'
    let file = path.resolve(root, '.' + name)
    if (!file.startsWith(root + path.sep)) return missing()
    if (statSync(file).isDirectory()) file = path.join(file, 'index.html')
    const stat = statSync(file)
    if (!stat.isFile()) return missing()
    res.writeHead(200, {
      'Content-Type': types[path.extname(file)] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache',
    })
    if (req.method === 'HEAD') return res.end()
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res)
  } catch {
    missing()
  }
})
server.listen(port, '127.0.0.1', () => console.log('贪婪矿工 http://127.0.0.1:' + port + '/three/'))

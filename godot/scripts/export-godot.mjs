import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
const game = path.join(root, 'godot')
const bin = process.env.GODOT_BIN || 'godot'
const output = path.join(root, 'public/godot')
const staging = path.join(root, '.export')
for (const dir of [output, staging]) fs.mkdirSync(dir, { recursive: true })
function godot(args) {
  const result = spawnSync(bin, ['--headless', '--path', game, ...args], {
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 8388608,
  })
  if (result.error) throw result.error
  if (result.status !== 0 || /SCRIPT ERROR|Parse Error|Failed to load/.test(result.stderr)) {
    console.error(result.stdout, result.stderr)
    throw new Error('Godot 导出失败')
  }
}
godot(['--import'])
godot(['--export-release', 'Web', path.join(staging, 'miner.html')])
for (const ext of ['js', 'wasm', 'pck', 'audio.worklet.js', 'audio.position.worklet.js']) {
  const name = 'miner.' + ext
  fs.copyFileSync(path.join(staging, name), path.join(output, name))
  console.log(name, fs.statSync(path.join(output, name)).size)
}

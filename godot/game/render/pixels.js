import { X, Y } from '../core/grid.js'

const T = 24,
  ink = '#1b1427'
const worldX = (i) => X(i) * T + T / 2,
  worldY = (i) => Y(i) * T + T / 2
// Four rock palettes, each ordered from pit shadow through the lit ridge.
const hues = [
  ['#181421', '#322430', '#47303a', '#5b3940', '#80504b', '#a9664e', '#d28b58'],
  ['#101820', '#182b32', '#233e46', '#284953', '#37626a', '#548a80', '#86b58b'],
  ['#210f1b', '#361b28', '#512034', '#602838', '#883737', '#b04d36', '#ec7d3a'],
  ['#140f27', '#211936', '#33254c', '#413160', '#5d4982', '#835da4', '#ae80ce'],
]

export { T, ink, hues, worldX, worldY }
export function createBrush(view) {
  function rect(x, y, w, h, c) {
    view.ctx.fillStyle = c
    view.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function disc(x, y, a, b, c) {
    for (let j = -b; j <= b; j++) {
      let d = Math.round(a * Math.sqrt(1 - (j * j) / (b * b)))
      rect(x - d, y + j, 2 * d + 1, 1, c)
    }
  }
  function line(x, y, a, b, c, n = 1) {
    const steps = Math.max(1, Math.ceil(Math.hypot(a - x, b - y)))
    for (let i = 0; i <= steps; i++) rect(x + ((a - x) * i) / steps, y + ((b - y) * i) / steps, n, n, c)
  }
  function glow(x, y, r, color) {
    const g = view.ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    rect(x - r, y - r, r * 2, r * 2, g)
  }
  function spark(x, y, c, r = 2) {
    rect(x - r, y, 2 * r + 1, 1, c)
    rect(x, y - r, 1, 2 * r + 1, c)
  }
  function sprite(rows, col, x, y) {
    rows.forEach((s, i) => {
      for (let j = 0; j < s.length; j++) if (col[s[j]]) rect(x + j, y + i, 1, 1, col[s[j]])
    })
  }
  function paper(draw, w = view.vw, h = view.vh) {
    const sheet = document.createElement('canvas'),
      old = view.ctx
    sheet.width = w
    sheet.height = h
    view.ctx = sheet.getContext('2d')
    view.ctx.imageSmoothingEnabled = false
    draw()
    view.ctx = old
    return sheet
  }

  return { rect, disc, line, glow, spark, sprite, paper }
}

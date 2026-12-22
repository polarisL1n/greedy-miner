import { relics } from '../core/relics.js'
import { ink } from './pixels.js'

export function createTreasures(view, brush) {
  const { rect, disc, line, glow, spark } = brush
  // Enamel collectibles. Draw the same silhouettes on the wall, at camp, and
  // in the cabinet so the player can recognise them without reading a label.
  function relicArt(k, x, y, alive = false) {
    const { gold: c, light: h } = relics[k]
    const d = ['#ab4b24', '#137884', '#a22044', '#6743ad'][k]
    const phase = alive ? Math.round(Math.sin(view.clock * 6)) : 0
    if (k === 0) {
      // Mechanical sunbird: gear, folded wing, narrow brass beak.
      line(x - 5, y + 1, x - 9, y - 3, ink, 3)
      line(x - 4, y + 1, x - 9, y - 3, d, 2)
      rect(x - 10, y, 7, 3, ink)
      rect(x - 9, y, 6, 1, c)
      disc(x - 1, y + 1, 6, 6, ink)
      disc(x - 1, y + 1, 5, 5, d)
      disc(x - 1, y, 5, 4, c)
      disc(x + 3, y - 3, 5, 5, ink)
      disc(x + 3, y - 3, 4, 4, c)
      rect(x + 7, y - 4, 4, 2, ink)
      rect(x + 7, y - 4, 3, 1, h)
      rect(x + 4, y - 5, 2, 3, ink)
      rect(x + 4, y - 5, 1, 1, '#ffffff')
      rect(x + 1, y - 7, 4, 1, h)
      rect(x + 1, y - 10, 2, 3, d)
      rect(x, y - 10, 3, 1, h)
      disc(x - 3, y + 1 + phase, 4, 4, ink)
      disc(x - 3, y + 1 + phase, 3, 3, '#187a84')
      rect(x - 5, y - 1 + phase, 4, 2, '#63dbce')
      rect(x - 4, y + phase, 2, 2, h)
      rect(x - 1, y + 6, 2, 3, d)
      rect(x - 1, y + 8, 4, 1, c)
    } else if (k === 1) {
      // Shell lip and coiled inner whorl.
      disc(x - 1, y - 1, 8, 8, ink)
      disc(x - 1, y - 1, 7, 7, d)
      disc(x - 2, y - 2, 6, 6, c)
      for (let n = 0; n < 55; n++) {
        const t = n * 0.201,
          a = 6 - n * 0.103
        rect(x - 1 + a * Math.cos(t), y - 1 + a * Math.sin(t), 2, 2, n % 7 < 2 ? h : d)
      }
      line(x + 3, y, x + 9, y + 6, ink, 4)
      line(x + 2, y + 4, x + 5, y + 8, ink, 4)
      line(x + 3, y + 1, x + 8, y + 6, c, 3)
      line(x + 1, y + 3, x + 5, y + 7, h, 2)
      line(x + 5, y + 8, x + 9, y + 5, d, 2)
      rect(x - 5, y - 6, 3, 2, h)
      rect(x - 7, y - 4, 2, 2, h)
    } else if (k === 2) {
      // Red iron seal with a flame in negative space.
      rect(x - 8, y + 3, 17, 6, ink)
      rect(x - 7, y + 3, 15, 4, d)
      rect(x - 7, y + 4, 15, 2, c)
      for (let a of [-5, 0, 5]) rect(x + a - 1, y + 6, 3, 1, h)
      disc(x, y - 2, 7, 7, ink)
      disc(x, y - 2, 6, 6, d)
      disc(x, y - 3, 5, 5, c)
      for (let j = 0; j < 9; j++) {
        const radius = [0, 1, 1, 2, 2, 3, 3, 2, 1][j]
        rect(
          x - radius + Math.round(Math.sin(j * 0.9)),
          y - 7 + j,
          2 * radius + 1,
          1,
          j < 4 ? '#ffad48' : h,
        )
      }
      rect(x - 2, y - 2, 2, 3, '#ff8521')
      rect(x + 1, y - 8 + phase, 1, 2, h)
    } else {
      // Hand mirror with a silver rotating star.
      line(x, y + 2, x - 6, y + 9, ink, 4)
      line(x, y + 1, x - 6, y + 8, '#edab55', 2)
      disc(x + 1, y - 2, 8, 8, ink)
      disc(x + 1, y - 2, 7, 7, '#fabb65')
      disc(x + 1, y - 2, 6, 6, d)
      disc(x, y - 3, 5, 5, '#9262de')
      line(x - 3, y - 3, x + 1, y - 7, c, 2)
      rect(x + 4, y, 2, 2, '#65dcf5')
      spark(x + 1, y - 2, h, 3 + phase)
      rect(x, y - 3, 3, 3, '#fcf6dc')
    }
  }
  return { relicArt }
}

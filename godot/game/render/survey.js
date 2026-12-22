import { ores, plans, stat, owns } from '../core/catalog.js'
import { N, home, X, Y, layer } from '../core/grid.js'
import { discover } from '../core/navigation.js'
import { relics } from '../core/relics.js'
import { ink, hues } from './pixels.js'

export function createSurvey(view, session, brush, sprites) {
  const { rect, disc, spark } = brush
  const { rescueFlag } = sprites
  const surveySize = 5
  function drawSurvey(screen) {
    const r = session.state.run
    if (!r) return
    const old = view.ctx
    view.ctx = screen.getContext('2d')
    view.ctx.imageSmoothingEnabled = false
    const n = surveySize,
      w = screen.width,
      h = screen.height
    rect(0, 0, w, h, '#100e1b')
    for (let j = 0; j < 4; j++) {
      const y = (j * 16 + 2) * n
      rect(0, y, w, 16 * n, hues[j][3] + '44')
      rect(0, y, w, 1, hues[j][4])
    }
    const light = discover(r, stat(session.state, 3))
    for (let i = 0; i < N; i++) {
      if (!light[i]) continue
      const a = X(i) * n,
        b = Y(i) * n,
        v = r.map[i]
      if (v <= 0) {
        rect(a, b, n, n, hues[layer(i)][4])
        if (v < 0) rect(a + 1, b + 1, 3, 3, v === -2 ? '#a2ffff' : '#ffd454')
      } else if (v < 10 && v > 1 && session.state.levels[3] > 0) {
        rect(a + 1, b + 1, 3, 3, ores[v - 2][3])
      }
    }
    for (const i of session.returnPath(r)) rect(X(i) * n + 1, Y(i) * n + 1, 3, 3, '#70f7cc')
    rect(X(home) * n - 1, Y(home) * n - 1, 7, 7, '#ffe688')
    for (const i of [0, 1, 2, 3]) {
      const y = (2 + plans[i][1] / 2) * n + 2
      if (owns(session.state.cores | r.cores, i)) continue
      const c = ['#ffae54', '#4cfdbd', '#ff7952', '#cc9bff'][i]
      spark(w - 7, y, c, 3)
    }
    for (const [k, i] of r.seams.entries())
      if (i >= 0 && light[i] && !owns(r.finds, k)) {
        const a = X(i) * n + 2,
          b = Y(i) * n + 2
        disc(a, b, 4, 4, ink)
        spark(a, b, relics[k].gold, 3)
      }
    const pin = session.pins[session.pinIndex]
    if (pin) {
      for (const i of pin.steps) rect(X(i) * n + 1, Y(i) * n + 1, 3, 3, '#ffce54')
      const x = X(pin.i) * n + 2,
        y = Y(pin.i) * n + 2
      for (const sign of [-1, 1]) {
        rect(x - 4, y + sign * 5, 9, 1, '#fff1a1')
        rect(x + sign * 5, y - 4, 1, 9, '#fff1a1')
      }
      rect(x - 1, y - 1, 3, 3, '#ffb545')
    }
    if (r.echo !== null) rescueFlag(X(r.echo) * n + 2, Y(r.echo) * n + 2)
    const u = X(r.at) * n + 2,
      v = Y(r.at) * n + 2
    disc(u, v, 4, 4, ink)
    disc(u, v, 3, 3, '#ff6847')
    rect(u - 1, v - 1, 3, 3, '#fff0a9')
    view.ctx = old
  }

  return { drawSurvey }
}

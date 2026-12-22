import { makeBatch } from './batch.js'
import { campScene } from './camp.js'
import { W, H, X, Y, layer } from '../core/grid.js'
import { worldX, worldY } from './pixels.js'

export async function openWorld(canvas, signal) {
  const batch = await makeBatch(canvas, signal)
  if (!batch) return
  const { part, rect, icon } = batch
  let tiles, variants, carts
  let fx = [],
    id = 0,
    disposed = false

  function miner(s, x, y, scale = 1) {
    let frame = Math.sin(s.time * 3) < 0 ? 1 : 0
    if (s.walking) frame = 2 + (Math.floor(s.time * 6) % 2)
    if (s.swing) frame = Math.min(9, 4 + Math.floor((0.28 - s.swing) * 21.4))
    const side = 48 * scale
    part(
      ((s.facing || 0) * 10 + frame) * 48,
      640 + (s.suit * 5 + s.tier) * 48,
      48,
      48,
      x - side / 2,
      y - side / 2,
      side,
      side,
    )
    // 两排装备动画分别叠加，背包和灯帽各自跟随升级。
    for (const row of [s.pack - 1, s.lamp > 0 ? s.lamp + 3 : -1]) {
      if (row < 0) continue
      part(
        ((s.facing || 0) * 10 + frame) * 32,
        1840 + row * 24,
        32,
        24,
        x - 16 * scale,
        y - 14 * scale,
        32 * scale,
        24 * scale,
      )
    }
  }

  function underground(s) {
    if (s.map) {
      tiles = s.map
      variants = s.variations
      carts = s.carts
    }
    const { x, y, cx, cy, time: t } = s
    const px = (i) => worldX(i) - cx,
      py = (i) => worldY(i) - cy
    const x0 = Math.max(0, Math.floor(cx / 24)),
      x1 = Math.min(W, Math.ceil((cx + s.w) / 24))
    const y0 = Math.max(0, Math.floor(cy / 24)),
      y1 = Math.min(H, Math.ceil((cy + s.h + 6) / 24))
    for (let b = y0; b < y1; b++)
      for (let a = x0; a < x1; a++) {
        const i = b * W + a,
          u = px(i),
          v = py(i),
          z = layer(i),
          tile = tiles[i],
          variant = variants[i]
        if ((u - x) ** 2 + (v - y) ** 2 > (s.radius + 24) ** 2) continue
        part(z * 288 + variant * 24, Math.max(tile, 0) * 30, 24, 30, u - 12, v - 18)
        if (tile <= 0) {
          if (tiles[i - W] > 0) rect(u - 12, v - 12, 24, 4, 0x0d091b, 0.35)
          if (a === 15 && b >= 3 && b < 6) icon(22, u, v)
          if (tile === -3) icon(8 + z, u, v - 2 + Math.sin(t * 4) * 2)
          else if (tile === -1) icon(20, u, v)
          else if (tile === -2) icon(21, u, v)
          else if (variant < 3 && tiles[i - 1] > 0) icon(24 + z, u - 5, v + 3)
          else if (variant === 7 && b > 6 && tiles[i - W] > 0) icon(36, u, v - 6)
        } else if (tile > 1 && tile < 10) {
          if (Math.sin(t * 2.5 + variant * 9 + i) > 0.84) icon(52, u - 3, v - 11, 0.6)
          if (tile === s.job) icon(51, u + 7, v - 13)
        }
      }
    for (const [i, ore] of carts) {
      for (let n = -2; n <= 2; n++) icon(39, px(i) + 24 * n, py(i))
      icon(12 + ore, px(i), py(i) + 3)
    }
    s.seams.forEach((i, k) => {
      if (i >= 0 && !(s.finds & (1 << k))) icon(k, px(i), py(i) - 7)
    })
    for (const [i, f] of s.cracks) {
      icon(48, px(i), py(i) - 5)
      rect(px(i) - 9, py(i) + 5, 18, 3, 0x181024)
      rect(px(i) - 8, py(i) + 6, 16 * f, 1, 0xffe685)
    }
    part(544, 464, 96, 96, px(s.home) - 48, py(s.home) - 64)
    for (const i of s.path) if (i !== s.home) icon(s.guided ? 56 : 55, px(i), py(i))
    if (s.echo >= 0) icon(37, px(s.echo) - 6, py(s.echo) - 6)
    if (s.fall >= 0) {
      const u = px(s.fall),
        v = py(s.fall)
      for (const i of [s.fall, s.fall + W, s.fall - 1, s.fall - W, s.fall + 1])
        icon(54, px(i), py(i), 1, 0.85 + 0.15 * Math.sin(t * 10))
      icon(49, u, v - 17)
    } else if (s.target >= 0) {
      for (let k = 0; k < 4; k++) {
        const f = (t * 0.7 + k * 0.25) % 1
        rect(x + (px(s.target) - x) * f, y + (py(s.target) - y) * f, 2, 2, 0x94ffe1)
      }
    }
    if (s.focus >= 0) {
      const u = px(s.focus),
        v = py(s.focus) - (tiles[s.focus] > 0 ? 5 : 0)
      icon(53, u, v)
      if (s.guide) icon(50, u, v - 18 - Math.sin(t * 5))
    }
    miner(s, x, y)
    if (s.charm >= 0) icon(4 + s.charm, x + 17 * Math.cos(t * 2), y + 10 * Math.sin(t * 2) - 4, 0.52)
    particles(s)
  }

  function particles(s) {
    for (const [i, color, n, amount, ore] of s.fx) {
      const x = worldX(i),
        y = worldY(i)
      for (let j = 0; j < n; j++)
        fx.push({
          x,
          y,
          vx: Math.random() * 80 - 40,
          vy: -Math.random() * 56 - 8,
          color: parseInt(color.slice(1), 16),
          age: 0,
          life: 0.25 + Math.random() * 0.21,
        })
      if (amount) fx.push({ x, y, age: 0, life: 0.74, text: (amount > 0 ? '+' : '') + amount })
      if (ore >= 0) fx.push({ x, y, age: 0, life: 0.37, ore })
    }
    fx = fx.filter((p) => {
      const f = (p.age += s.dt) / p.life
      if (f >= 1) return false
      const x = p.x - s.cx,
        y = p.y - s.cy
      if (p.text) {
        for (const [k, char] of [...p.text].entries()) {
          const d = char === '+' ? 10 : char === '-' ? 11 : Number(char)
          part(
            1200 + d * 4,
            464,
            3,
            5,
            x - 2 * p.text.length + k * 4,
            y - 14 - Math.sin((f * Math.PI) / 2) * 12,
          )
        }
      } else if (p.ore >= 0) {
        icon(
          40 + p.ore,
          x + (s.x - x) * f * f,
          y + (s.y - y) * f * f - 6 - 16 * Math.sin(f * Math.PI),
          0.45,
        )
      } else {
        p.x += p.vx * s.dt
        p.y += p.vy * s.dt
        p.vy += 198 * s.dt
        rect(x, y, 2, 2, p.color)
      }
      return true
    })
  }
  function present(s) {
    if (s.mine) underground(s)
    else {
      fx = []
      campScene(s, batch, miner)
    }
    batch.render(s)
  }
  function start(step) {
    function loop(now) {
      if (disposed) return
      step(now)
      id = requestAnimationFrame(loop)
    }
    loop(performance.now())
  }
  function dispose() {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(id)
    batch.release()
  }
  return { start, present, resize: batch.resize, dispose }
}

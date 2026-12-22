import { W, H, N, home, X, Y, dist, layer, route } from './grid.js'
import { ores, plans, stat, speed, stride, cycle, owns } from './catalog.js'
import { relics, seamAt, hitsNeeded } from './relics.js'
import { fits, saleDelta } from './economy.js'

function travel(r, a, b) {
  const cost = [stride, 0.55, 0.95, 1.35][layer(b)]
  return cost * (Y(b) < Y(a) && owns(r.tools, 1) ? 0.5 : 1)
}
function waitForRocks(r, next) {
  return r.fall && dist(r.at, r.fall.at) > 1 && dist(next, r.fall.at) <= 1
}
function airHome(r, steps) {
  if (!steps.length) return 0
  let estimate = 1 + r.swing + r.step
  if (r.fall) {
    const { at, left } = r.fall
    if (dist(r.at, at) > 1 && steps.some((i) => dist(i, at) <= 1)) estimate += left
    else if (dist(r.at, at) <= 1) {
      const clear = steps.findIndex((i) => dist(i, at) > 1)
      if (!r.shields && (clear < 0 || r.swing + r.step + 0.08 + clear * (speed + 0.06) >= left))
        estimate += 8 + layer(at) * 3
    }
  }
  for (let j = 0; j < steps.length; j++)
    estimate += speed + 0.035 + travel(r, j === 0 ? r.at : steps[j - 1], steps[j])
  return Math.ceil(estimate)
}
// Preview includes approach, breaking the wall and retreat. It deliberately
// excludes uncollected bonuses and future hazards. Return travel is asymmetric.
function outlook(r, i) {
  const t = r.map[i]
  if (!(t > 0 && t < 10)) return null
  const path = route(r, i)
  if (!path) return null
  const face = path.at(-1) ?? r.at
  const hits = hitsNeeded(r, i)
  let use = r.step + (r.hit === i ? 0 : r.swing)
  for (let j = 0; j < path.length; j++) use += speed + 0.035 + travel(r, j ? path[j - 1] : r.at, path[j])
  use += hits * (cycle + 0.035 + 0.26 + 0.08 * layer(i))
  const future = { ...r, at: face, step: 0, swing: 0 }
  const back = airHome(future, route(future, home))
  return {
    hits,
    approach: path.length,
    cost: Math.ceil(use),
    back,
    margin: Math.floor(r.air - use - back),
  }
}
// A single tap of the dig control targets one accessible ore. Avoid breaking
// seals on the player's behalf. A pointed wall is always an explicit command.
function automaticTarget(r) {
  let chosen = -1,
    best = Infinity
  for (let dy = -4; dy <= 4; dy++)
    for (let dx = -4; dx <= 4; dx++) {
      const i = r.at + dy * W + dx,
        t = r.map[i]
      if (!(t >= 2 && t < 10) || dist(i, r.at) > 4 || !fits(r, t)) continue
      const path = route(r, i)
      if (!path || path.length > 4) continue
      const score = path.length * 1000 + (r.at + r.face === i ? -500 : 0) - saleDelta(r, t - 2)
      if (score < best) {
        best = score
        chosen = i
      }
    }
  return chosen
}
// Fog of war is derived from recorded visits, never from the seed. No
// undiscovered floor or wall may become a destination or part of the route.
function discover(r, radius) {
  const light = new Uint8Array(N)
  for (const i of r.visits) {
    const u = X(i),
      v = Y(i)
    for (let b = Math.max(v - radius, 0); b <= Math.min(H - 1, v + radius); b++) {
      for (let a = Math.max(u - radius, 0); a <= Math.min(W - 1, u + radius); a++)
        if ((u - a) ** 2 + (v - b) ** 2 <= radius ** 2) light[b * W + a] = 1
    }
  }
  return light
}
function surveyPins(s) {
  const r = s.run
  if (!r || s.levels[3] < 2) return []
  const lit = discover(r, stat(s, 3))
  const candidates = []
  // Keep the lamp useful at each tier, without giving it unlimited range.
  const range = [0, 0, 9, 14, 20][s.levels[3]]
  for (let i = 0; i < N; i++) {
    if (!lit[i] || dist(i, r.at) > range + 1 || i === r.at) continue
    const t = r.map[i],
      k = seamAt(r, i)
    const currentOrder = t > 1 && r.job?.ore === t - 2 && r.bag[t - 2] < r.job.amount
    let label = '',
      rank = 0,
      category = ''
    if (t === -3) {
      label = plans[layer(i)][0]
      rank = 8
      category = 'lens'
    } else if (t === -2) {
      label = '氧气瓶'
      rank = r.air < r.maxAir - 10 ? 9 : 3
      category = 'oxygen'
    } else if (t === -1) {
      label = '补给箱'
      rank = 6
      category = 'cache'
    } else if (t === 1 && k >= 0) {
      label = relics[k].name
      rank = 7
      category = 'relic'
    } else if (t > 1 && t < 10 && fits(r, t)) {
      label = ores[t - 2][0]
      rank = currentOrder ? 5 : 1 + t / 10
      category = 'ore' + t
    } else continue
    const steps = route(r, i, lit)
    if (!steps || steps.length === 0 || steps.length > range) continue
    // Do not plot through an intervening choice that would stop the walk.
    if (steps.slice(0, -1).some((j) => r.map[j] === -1)) continue
    candidates.push({ i, label, rank, category, steps })
  }
  candidates.sort((a, b) => b.rank - a.rank || a.steps.length - b.steps.length || a.i - b.i)
  const seen = new Set(),
    pins = []
  for (const pin of candidates) {
    if (seen.has(pin.category)) continue
    seen.add(pin.category)
    const { steps } = pin
    let cost = r.step + r.swing,
      at = r.at
    for (const next of steps) {
      cost += speed + 0.035 + travel(r, at, next)
      at = next
    }
    // Do not credit a supply or a mined shortcut until it actually happens.
    const future = { ...r, at, step: 0, swing: 0 }
    const retreat = route(future, home, lit)
    if (retreat === null) continue
    const margin = Math.floor(r.air - cost - airHome(future, retreat))
    pins.push({ ...pin, margin })
    if (pins.length === 6) break
  }
  return pins
}

export { travel, waitForRocks, airHome, outlook, automaticTarget, discover, surveyPins }

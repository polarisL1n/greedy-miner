import { Y, layer, rng } from './grid.js'
import { value, hp, owns } from './catalog.js'

// Optional treasure seams are ordinary, breakable walls on existing side
// galleries. Existing saved maps never need to be regenerated.
const relics = [
  {
    name: '啄石雀',
    metres: 12,
    price: 18,
    gold: '#ffc052',
    light: '#fff5ad',
    effect: '每块岩矿首击多打',
    unit: ' 点',
    tiers: [1, 2, 3],
    cost: [90, 470],
  },
  {
    name: '潮音螺',
    metres: 46,
    price: 45,
    gold: '#33dfc5',
    light: '#c9ffef',
    effect: '首次进入每个深层补氧',
    unit: ' 秒',
    tiers: [4, 6, 8],
    cost: [220, 700],
  },
  {
    name: '焰心印',
    metres: 78,
    price: 80,
    gold: '#ff6964',
    light: '#ffe0a2',
    effect: '每趟抵挡落石',
    unit: ' 次',
    tiers: [1, 2, 3],
    cost: [340, 850],
  },
  {
    name: '星砂镜',
    metres: 110,
    price: 135,
    gold: '#ca8aff',
    light: '#fcf2ff',
    effect: '遗珍与连收赏金增加',
    unit: '%',
    tiers: [25, 50, 80],
    cost: [600, 1450],
  },
]
const chainGift = [0, 0, 18, 52, 110]
const bitCount = (mask) => (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1) + ((mask >> 3) & 1)
const relicList = (mask) => relics.filter((_, i) => owns(mask, i)).map((t) => t.name)
const relicInitial = () => ({ relics: [0, 0, 0, 0], polish: [0, 0, 0, 0], charm: -1, chain: 0 })
function mount(s, k) {
  if (
    s.run ||
    s.receipt ||
    !Number.isInteger(k) ||
    k < -1 ||
    k >= relics.length ||
    (k !== -1 && !s.relics[k])
  )
    return false
  s.charm = k
  return true
}
function refine(s, k) {
  if (s.run || s.receipt || !Number.isInteger(k) || !relics[k] || !s.relics[k]) return false
  const n = s.polish[k],
    price = relics[k].cost[n]
  if (!price || s.cash < price) return false
  s.cash -= price
  s.polish[k]++
  return true
}
function charmStats(s) {
  const k = s.charm
  return { charm: k, ability: k < 0 ? 0 : relics[k].tiers[s.polish[k]] }
}
function markSeams(map, path, seed, seams) {
  const rand = rng(seed ^ 0x155ade4)
  for (const piece of relics) {
    const y = piece.metres / 2 + 2,
      side = rand() < 0.5 ? 1 : -1
    const candidates = []
    // Use the first wall along a row so there is always a face to stand on.
    // Prefer rock beyond the main corridor. Avoid walls with valuable ore.
    for (const off of [0, -1, 1, -2, 2]) {
      const p = path[y + off]
      for (const d of [side, -side]) {
        for (let i = p + d; map[i] !== 10; i += d) {
          if (map[i] <= 0) continue
          const distance = Math.abs(i - p)
          const score =
            Math.abs(distance - 5) * 0.8 +
            Math.abs(off) * 1.3 +
            (d === side ? 0 : 1.2) +
            (map[i] - 1) * 2 +
            rand()
          candidates.push({ i, score })
          break
        }
      }
    }
    const best = candidates.sort((a, b) => a.score - b.score)[0]
    if (!best) {
      seams.push(-1)
      continue
    }
    map[best.i] = 1
    seams.push(best.i)
  }
}
function seamAt(r, i) {
  return i >= 0 ? r.seams.indexOf(i) : -1
}
function relicGold(r, mask = r.finds) {
  let sum = chainGift[bitCount(mask)]
  for (let k = 0; k < relics.length; k++) if (owns(mask, k)) sum += relics[k].price
  return Math.round(sum * (1 + (r.charm === 3 ? r.ability / 100 : 0)))
}
function takeRelic(r, i, emit) {
  const k = seamAt(r, i)
  if (k < 0 || owns(r.finds, k)) return
  r.finds |= 1 << k
  // A broken seal shakes the wall. Never stack hazards or shorten an active warning.
  if (!r.fall) {
    r.fall = { at: i, left: 2.6 }
    r.nextFall = Math.max(r.nextFall, r.time + 14 - layer(i) * 2)
    emit('warn', i)
  }
  emit('relic', i, k)
}
function firstHitBonus(r, i) {
  return r.charm === 0 && !r.cracks[i] ? r.ability : 0
}
function hitsNeeded(r, i) {
  return Math.max(1, Math.ceil((hp(i, r.map[i]) - (r.cracks[i] || 0) - firstHitBonus(r, i)) / r.power))
}

function nearbySeam(r) {
  return r.seams.findIndex((i, k) => i >= 0 && !owns(r.finds, k) && Math.abs(Y(i) - Y(r.at)) <= 2)
}
function carried(r) {
  return value(r) + relicGold(r)
}

export {
  relics,
  chainGift,
  bitCount,
  relicList,
  relicInitial,
  mount,
  refine,
  charmStats,
  markSeams,
  seamAt,
  relicGold,
  takeRelic,
  firstHitBonus,
  hitsNeeded,
  nearbySeam,
  carried,
}

import { layer } from './grid.js'
import { ores, gear, plans, emptyBag, count, owns } from './catalog.js'
import { relicInitial } from './relics.js'

function unlocked(s, k) {
  return [true, s.wins > 0, owns(s.cores, 2), s.book.every((n) => n > 0), s.record >= 400][k] || false
}
function equip(s, k) {
  if (s.run || s.receipt || !unlocked(s, k)) return false
  s.uniform = k
  return true
}
function fresh() {
  return {
    version: 1,
    ...relicInitial(),
    journal: [],
    cash: 0,
    levels: [0, 0, 0, 0],
    book: emptyBag(),
    cores: 0,
    built: 0,
    orders: 0,
    record: 0,
    uniform: 0,
    high: 0,
    best: 0,
    trips: 0,
    wins: 0,
    mute: false,
    calm: null,
    zoom: 0,
    run: null,
    receipt: null,
  }
}
function buy(s, k) {
  if (s.run || s.receipt || !gear[k]) return false
  const cost = gear[k][3][s.levels[k]]
  if (!cost || cost > s.cash) return false
  s.cash -= cost
  s.levels[k]++
  return true
}
function build(s, i) {
  if (!plans[i] || s.run || s.receipt || owns(s.built, i) || !owns(s.cores, i) || s.cash < plans[i][3])
    return false
  s.cash -= plans[i][3]
  s.built |= 1 << i
  return true
}
function contract(s) {
  if (!s.cores) return null
  // Rotate after a paying return. Losses keep the current offer.
  const high = s.cores >= 8 ? 3 : s.cores >= 4 ? 2 : s.cores >= 2 ? 1 : 0
  const slot = s.wins % 6
  const zone = slot < 3 ? high : slot < 5 ? Math.max(0, high - 1) : 0
  const ore = zone * 2 + ((s.wins + Math.floor(s.wins / 6)) % 2)
  const amount = ore === 0 ? 3 : 2
  return { ore, amount, extra: Math.round(ores[ore][1] * amount * 0.65) }
}
function bonusFor(s, r) {
  const job = contract(s)
  return job && r.bag[job.ore] >= job.amount ? job.extra : 0
}
function cheapest(r) {
  // Do not silently dismantle a completed order, even during a blast.
  return r.bag.findIndex((n, k) => n > 0 && !orderAtRisk(r, k))
}
function fits(r, t) {
  if (t === 1 || count(r) < r.cap) return true
  if (!owns(r.tools, 2)) return false
  const swap = cheapest(r)
  return swap >= 0 && t - 2 > swap
}
function stow(r, k) {
  const swap = count(r) >= r.cap ? cheapest(r) : -1
  if (swap >= 0) r.bag[swap]--
  r.bag[k]++
  return swap
}
function discard(r, k) {
  if (!r || !integerIndex(k) || !r.bag[k]) return false
  r.bag[k]--
  return true
}
const integerIndex = (k) => Number.isInteger(k) && k >= 0 && k < ores.length
function freight(r, at) {
  const z = layer(at)
  return Math.max(0, 2 * z - ((r.seed >>> z) & 1))
}
function saleDelta(r, k) {
  const exchange = count(r) >= r.cap ? cheapest(r) : -1
  const extra = r.job?.ore === k && r.bag[k] === r.job.amount - 1 ? r.job.extra : 0
  return ores[k][1] + extra - (exchange < 0 ? 0 : ores[exchange][1])
}
function orderAtRisk(r, k) {
  return r.job?.ore === k && r.bag[k] === r.job.amount
}

export {
  unlocked,
  equip,
  fresh,
  buy,
  build,
  contract,
  bonusFor,
  cheapest,
  fits,
  stow,
  discard,
  freight,
  saleDelta,
  orderAtRisk,
}

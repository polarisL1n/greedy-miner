import { W, H, N, home, X, Y, dist, depth, route } from '../core/grid.js'
import { count, value, hp, speed, impact, owns, railRow } from '../core/catalog.js'
import { relics, relicInitial, charmStats, relicGold } from '../core/relics.js'
import { unlocked, contract, fits } from '../core/economy.js'

const integer = (n, a, b) => Number.isSafeInteger(n) && n >= a && n <= b
const finite = (n, a, b) => Number.isFinite(n) && n >= a && n <= b
const bool = (x) => typeof x === 'boolean'
const array = (xs, len, check) => Array.isArray(xs) && xs.length === len && xs.every(check)
const items = (xs) => array(xs, 8, (n) => integer(n, 0, 100000000))
// Upgrade early local builds in memory. A failed check never overwrites the original.
function validate(s) {
  if (s && s.version === 1 && s.cores === undefined) {
    Object.assign(s, { cores: 0, built: 0, orders: 0, record: 0 })
    if (s.run && typeof s.run === 'object')
      Object.assign(s.run, { cores: 0, tools: 0, charges: 0, hard: false })
    if (s.receipt && typeof s.receipt === 'object')
      Object.assign(s.receipt, { bonus: 0, newCores: 0, newBook: [], hard: false })
  }
  if (s && s.version === 1 && s.uniform === undefined) {
    s.uniform = 0
    s.high = 0
    if (s.receipt && typeof s.receipt === 'object')
      Object.assign(s.receipt, { newLooks: [], top: false })
  }
  if (s && s.version === 1 && s.relics === undefined) {
    Object.assign(s, relicInitial())
    if (s.run && typeof s.run === 'object')
      Object.assign(s.run, { seams: [-1, -1, -1, -1], finds: 0, shields: 0 })
    if (s.receipt && typeof s.receipt === 'object')
      Object.assign(s.receipt, { finds: 0, newRelics: 0, bounty: 0, mirror: 0 })
  }
  if (s && s.version === 1) {
    if (s.calm === undefined) s.calm = null
    if (s.zoom === undefined) s.zoom = 0
    if (s.journal === undefined) s.journal = []
  }
  if (
    !s ||
    s.version !== 1 ||
    !integer(s.cash, 0, 9e12) ||
    !items(s.book) ||
    !bool(s.mute) ||
    (s.calm !== null && !bool(s.calm)) ||
    !integer(s.zoom, 0, 2) ||
    !integer(s.cores, 0, 15) ||
    !integer(s.built, 0, 15) ||
    (s.built & ~s.cores) !== 0 ||
    !integer(s.orders, 0, 1e8) ||
    !integer(s.record, 0, 1e6) ||
    !array(s.levels, 4, (n) => integer(n, 0, 4)) ||
    !integer(s.best, 0, 130) ||
    !integer(s.trips, 0, 1e8) ||
    !integer(s.wins, 0, s.trips)
  )
    return false
  if (!validJournal(s)) return false
  if (!integer(s.uniform, 0, 4) || !unlocked(s, s.uniform) || !integer(s.high, 0, 1e6)) return false
  if (
    !array(s.relics, 4, (n) => integer(n, 0, s.trips)) ||
    !integer(s.chain, 0, 4) ||
    !array(s.polish, 4, (n, k) => integer(n, 0, s.relics[k] ? 2 : 0)) ||
    !integer(s.charm, -1, 3) ||
    (s.charm >= 0 && !s.relics[s.charm])
  )
    return false
  const r = s.run,
    q = s.receipt
  if (
    q !== null &&
    (r !== null ||
      !q ||
      !bool(q.won) ||
      !items(q.bag) ||
      !integer(q.best, 0, 130) ||
      !integer(q.secs, 0, 1000) ||
      q.loot !== value(q) ||
      !integer(q.bonus, 0, 10000) ||
      !bool(q.hard) ||
      !integer(q.newCores, 0, 15) ||
      !integer(q.finds, 0, 15) ||
      !integer(q.newRelics, 0, 15) ||
      (q.newRelics & ~q.finds) !== 0 ||
      ![0, ...relics[3].tiers].includes(q.mirror) ||
      q.bounty !== relicGold({ charm: 3, ability: q.mirror, finds: q.finds }) ||
      !bool(q.top) ||
      !Array.isArray(q.newLooks) ||
      q.newLooks.length > 4 ||
      !q.newLooks.every((i) => integer(i, 1, 4)) ||
      !Array.isArray(q.newBook) ||
      q.newBook.length > 8 ||
      !q.newBook.every((k) => integer(k, 0, 7)) ||
      q.pay !== (q.won ? q.loot + q.bonus + q.bounty : 0))
  )
    return false
  if (r === null) return true
  const cell = (n) => integer(n, 0, N - 1)
  const floor = (i) => cell(i) && (r.map[i] === 0 || (r.map[i] === -4 && railRow(i)))
  if (r && typeof r === 'object') {
    Object.assign(r, charmStats(s))
    r.job = contract(s)
    if (r.hit === undefined) r.hit = -1
    if (r.echo === undefined) r.echo = null
    if (r.visits === undefined) r.visits = [...new Set([home, r.at])]
  }
  if (
    !r ||
    (r.echo !== null && !cell(r.echo)) ||
    !integer(r.cores, 0, 15) ||
    r.tools !== s.built ||
    !integer(r.charges, 0, 2) ||
    !bool(r.hard) ||
    !integer(r.seed, 0, 4294967295) ||
    !cell(r.at) ||
    !cell(r.from) ||
    ![-W, -1, 1, W].includes(r.face) ||
    !array(
      r.map,
      N,
      (v, i) =>
        integer(v, -4, 10) &&
        (v !== -4 || railRow(i)) &&
        ((X(i) && X(i) < W - 1 && Y(i) && Y(i) < H - 1) || v === 10),
    ) ||
    !Array.isArray(r.visits) ||
    r.visits.length > N ||
    !r.visits.includes(r.at) ||
    !r.visits.includes(home) ||
    !r.visits.every(floor) ||
    r.map[home] !== 0 ||
    !floor(r.at) ||
    !floor(r.from) ||
    !bool(r.begun) ||
    !bool(r.choice) ||
    !finite(r.maxAir, 1, 220) ||
    !finite(r.air, 0, r.maxAir) ||
    !finite(r.time, 0, 1000) ||
    !finite(r.nextFall, 0, 1000) ||
    !finite(r.step, 0, speed) ||
    !finite(r.swing, 0, 0.3) ||
    !integer(r.best, 0, 130) ||
    !integer(r.cap, 1, 33) ||
    !integer(r.power, 1, 9) ||
    !items(r.bag) ||
    count(r) > r.cap ||
    !r.cracks ||
    Array.isArray(r.cracks) ||
    typeof r.cracks !== 'object' ||
    !Object.keys(r.cracks).every(
      (i) => cell(+i) && r.map[i] > 0 && r.map[i] < 10 && integer(r.cracks[i], 1, hp(+i, r.map[i]) - 1),
    ) ||
    (r.fall !== null && (!r.fall || !cell(r.fall.at) || !finite(r.fall.left, 0, 2.6)))
  )
    return false
  if (
    !integer(r.finds, 0, 15) ||
    !integer(r.shields, 0, r.charm === 2 ? r.ability : 0) ||
    !array(r.seams, 4, (i, k) =>
      i === -1
        ? !owns(r.finds, k)
        : cell(i) &&
          Math.abs(depth(i) - relics[k].metres) <= 4 &&
          r.map[i] === (owns(r.finds, k) ? 0 : 1),
    )
  )
    return false
  if (
    r.hit !== -1 &&
    (!cell(r.hit) ||
      r.map[r.hit] <= 0 ||
      r.map[r.hit] === 10 ||
      dist(r.hit, r.at) !== 1 ||
      r.swing <= impact ||
      r.choice ||
      !fits(r, r.map[r.hit]))
  )
    return false
  return !!route(r, home)
}
function validJournal(s) {
  return (
    Array.isArray(s.journal) &&
    s.journal.length <= 8 &&
    s.journal.every(
      (v, k) =>
        v &&
        integer(v.trip, 1, s.trips) &&
        (!k || s.journal[k - 1].trip > v.trip) &&
        ['home', 'air', 'rocks', 'quit'].includes(v.end) &&
        bool(v.hard) &&
        bool(v.repeat) &&
        integer(v.depth, 0, 130) &&
        integer(v.seconds, 0, 1000) &&
        integer(v.pay, 0, 1e6) &&
        integer(v.cargo, 0, 1e6) &&
        integer(v.relics, 0, 15) &&
        integer(v.charm, -1, 3) &&
        ((v.site === null && v.seed === null) ||
          ((v.end === 'air' || v.end === 'rocks') &&
            integer(v.site, 0, N - 1) &&
            integer(v.seed, 0, 4294967295))),
    )
  )
}

export { validate }

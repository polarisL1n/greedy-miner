import { W, N, home, Y, dist, depth, layer } from './grid.js'
import {
  gifts,
  uniforms,
  emptyBag,
  stat,
  count,
  value,
  hp,
  speed,
  cycle,
  impact,
  owns,
  railRow,
} from './catalog.js'
import { relics, bitCount, charmStats, relicGold, takeRelic, firstHitBonus, carried } from './relics.js'
import { cave } from './cave.js'
import { unlocked, contract, bonusFor, fits, stow, freight } from './economy.js'
import { travel } from './navigation.js'

function start(s, seed, challenge = false) {
  if (s.run) return
  s.receipt = null
  s.trips++
  const seams = [],
    map = cave(seed, seams),
    charm = charmStats(s)
  for (let i = 0; i < N; i++) if (map[i] === -3 && owns(s.cores, layer(i))) map[i] = 0
  const hard = challenge && owns(s.built, 3)
  s.run = {
    seed,
    map,
    seams,
    finds: 0,
    echo: null,
    ...charm,
    shields: s.charm === 2 ? charm.ability : 0,
    job: contract(s),
    visits: [home],
    cores: 0,
    tools: s.built,
    charges: Number(owns(s.built, 0)) + Number(owns(s.built, 3)),
    hard,
    at: home,
    from: home,
    face: W,
    air: hard ? 85 : stat(s, 2),
    maxAir: hard ? 85 : stat(s, 2),
    power: stat(s, 0),
    cap: stat(s, 1),
    bag: emptyBag(),
    cracks: {},
    best: 0,
    time: 0,
    begun: false,
    nextFall: 14,
    fall: null,
    choice: false,
    step: 0,
    swing: 0,
    hit: -1,
  }
}
function canCancelTrip(r) {
  return !r.begun && r.at === home && !count(r) && !r.cores && !r.finds
}
function cancelTrip(s) {
  if (!s.run || !canCancelTrip(s.run) || s.trips <= s.wins) return false
  s.run = null
  s.trips--
  return true
}
function settle(s, won, reason = 'quit') {
  const r = s.run
  if (!r || (won && (r.at !== home || r.air <= 0 || r.choice))) return false
  const prevUnlocks = uniforms.map((_, i) => unlocked(s, i))
  const bonus = won ? bonusFor(s, r) : 0
  const bounty = relicGold(r)
  const pay = won ? value(r) + bonus + bounty : 0
  let newRelics = 0
  const top = won && pay > s.high
  const newCores = won ? r.cores & ~s.cores : 0
  const newBook = r.bag.map((n, k) => (won && n && !s.book[k] ? k : -1)).filter((k) => k >= 0)
  if (won) {
    for (let k = 0; k < relics.length; k++)
      if (owns(r.finds, k)) {
        if (!s.relics[k]) newRelics |= 1 << k
        s.relics[k]++
      }
    if (s.charm < 0 && newRelics) s.charm = relics.findIndex((_, k) => owns(newRelics, k))
    s.chain = Math.max(s.chain, bitCount(r.finds))
    s.cash += pay
    s.high = Math.max(s.high, pay)
    s.cores |= newCores
    if (bonus) s.orders++
    if (r.hard) s.record = Math.max(s.record, pay)
    if (pay) s.wins++
    s.best = Math.max(r.best, s.best)
    r.bag.forEach((n, k) => (s.book[k] += n))
  }
  const newLooks = uniforms
    .map((_, i) => (!prevUnlocks[i] && unlocked(s, i) ? i : -1))
    .filter((i) => i >= 0)
  s.receipt = {
    won,
    pay,
    bonus,
    finds: r.finds,
    mirror: r.charm === 3 ? r.ability : 0,
    bounty,
    newRelics,
    newCores,
    newBook,
    newLooks,
    top,
    hard: r.hard,
    loot: value(r),
    best: r.best,
    bag: r.bag,
    secs: Math.floor(r.time),
  }
  recordTrip(s, r, won, reason)
  s.run = null
  return true
}
function pickGift(r, k) {
  if (!r.choice || !gifts[k]) return false
  if (k === 0) {
    r.maxAir += 9
    r.air += 9
  }
  if (k === 1) r.power++
  if (k === 2) r.cap += 3
  r.choice = false
  return true
}
function passCart(r, to, emit) {
  // Cross the rail even when the bag is full. The sample stays on its rail
  // until it is collected, so retracing a step never changes the visited floor.
  const cart = r.map.findIndex((v, j) => v === -4 && Y(j) === Y(to) && dist(j, to) <= 2)
  if (cart < 0) return
  const k = freight(r, cart)
  if (!fits(r, k + 2)) return
  r.map[cart] = 0
  const swap = stow(r, k)
  emit?.('freight', to, k + 2, swap)
}
function walk(r, to, emit) {
  if (r.step > 0 || r.swing > 0 || r.choice || dist(r.at, to) !== 1 || r.map[to] > 0) return false
  r.begun = true
  r.from = r.at
  r.face = to - r.at
  r.at = to
  r.step = speed
  if (!r.visits.includes(to)) r.visits.push(to)
  const oldBest = r.best
  r.best = Math.max(r.best, depth(to))
  r.air = Math.max(0, r.air - travel(r, r.from, to))
  const found = r.map[to]
  if (found !== -4) r.map[to] = 0
  if (!r.air) {
    r.map[to] = 0
    return true
  }
  if (r.charm === 1 && layer(to) > Math.floor(oldBest / 32)) {
    r.air += r.ability
    r.maxAir += r.ability
    emit?.('breath', to, r.ability)
  }
  if (found === -1) r.choice = true
  if (found === -2) r.air = Math.min(r.maxAir, r.air + 6)
  if (found === -3) r.cores |= 1 << layer(to)
  if (railRow(to)) passCart(r, to, emit)
  return true
}
function strike(r, to) {
  const t = r.map[to]
  if (r.step > 0 || r.swing > 0 || r.choice || dist(r.at, to) !== 1 || !(t > 0 && t < 10)) return ''
  if (!fits(r, t)) return 'full'
  r.begun = true
  r.face = to - r.at
  r.swing = cycle
  r.hit = to
  return 'wind'
}
function contact(r, to, emit) {
  const t = r.map[to]
  r.air = Math.max(0, r.air - 0.26 - 0.08 * layer(to))
  const damage = (r.cracks[to] || 0) + r.power + firstHitBonus(r, to)
  if (damage < hp(to, t)) {
    r.cracks[to] = damage
    emit('hit', to, t)
    return
  }
  delete r.cracks[to]
  r.map[to] = 0
  const swap = t > 1 ? stow(r, t - 2) : -1
  emit(t > 1 ? 'ore' : 'rock', to, t, swap)
  if (t === 1) takeRelic(r, to, emit)
}
// Controlled blast: never delete a valuable ore when it cannot be carried.
function blast(r, emit) {
  if (!r || !r.charges || r.choice || r.swing > 0 || r.step > 0 || r.air <= 1) return false
  const rocks = []
  for (let y = -2; y <= 2; y++)
    for (let x = -2; x <= 2; x++) {
      const i = r.at + y * W + x,
        t = r.map[i]
      if (t > 0 && t < 10 && dist(i, r.at) <= 2) rocks.push(i)
    }
  let used = false
  for (const i of rocks.sort((a, b) => r.map[b] - r.map[a])) {
    const t = r.map[i]
    if (!fits(r, t)) continue
    used = true
    r.map[i] = 0
    delete r.cracks[i]
    const swap = t > 1 ? stow(r, t - 2) : -1
    emit('debris', i, t, swap)
    if (t === 1) takeRelic(r, i, emit)
  }
  if (!used) return false
  r.charges--
  r.begun = true
  r.air -= 1
  return true
}
function tick(s, dt, emit) {
  const r = s.run
  if (!r || r.choice || !r.begun) return
  // The lit ladder is a safe landing once the final movement charge is paid.
  // Continue the step animation and clear any remote warning while standing here.
  if (r.at === home && r.air > 0 && !r.swing) {
    r.step = Math.max(0, r.step - dt)
    if (r.fall && (r.fall.left -= dt) <= 0) {
      const at = r.fall.at
      r.fall = null
      emit('fall', at)
    }
    return
  }
  let cause = 'air'
  r.time += dt
  r.air -= dt
  r.step = Math.max(0, r.step - dt)
  r.swing = Math.max(0, r.swing - dt)
  if (r.hit >= 0 && r.swing <= impact) {
    const to = r.hit
    r.hit = -1
    contact(r, to, emit)
  }
  if (!r.fall && r.time >= r.nextFall) {
    r.nextFall = r.time + 14 - layer(r.at) * 2
    if (dist(r.at, home) > 4) {
      r.fall = { at: r.at, left: 2.6 }
      emit('warn', r.at)
    }
  }
  if (r.fall) {
    r.fall.left -= dt
    if (r.fall.left <= 0) {
      const { at } = r.fall
      r.fall = null
      const hurt = dist(at, r.at) <= 1
      if (hurt && r.shields > 0) {
        r.shields--
        emit('ward', at)
      } else {
        if (hurt && r.air > 0) {
          r.air -= 8 + layer(at) * 3
          if (r.air <= 0) cause = 'rocks'
        }
        emit(hurt ? 'hurt' : 'fall', at)
      }
    }
  }
  if (r.air <= 0) {
    settle(s, false, cause)
    emit('lost', r.at)
  }
}

// Keep the most recent trips, not a second wallet. Nothing here is payable.
// A loss can be revisited while it is still the latest trip. The old site is
// a marker only; oxygen, loot, chests and damage start afresh.
const outcomes = { home: '撤离', air: '缺氧', rocks: '落石', quit: '放弃' }
function recordTrip(s, r, won, reason) {
  const end = won ? 'home' : reason
  const record = {
    trip: s.trips,
    end,
    hard: r.hard,
    depth: r.best,
    seconds: Math.floor(r.time),
    pay: s.receipt.pay,
    cargo: carried(r),
    relics: r.finds,
    charm: r.charm,
    repeat: r.echo !== null,
    seed: null,
    site: null,
  }
  // Old maps without seals remain playable, but cannot be reproduced exactly.
  if (!won && (end === 'air' || end === 'rocks') && r.seams.some((i) => i >= 0)) {
    record.seed = r.seed
    record.site = r.at
  }
  s.journal.unshift(record)
  if (s.journal.length > 8) s.journal.length = 8
}
function latestLoss(s) {
  const q = s.journal[0]
  if (!q || s.run || q.trip !== s.trips || q.seed === null || s.receipt?.won) return null
  return q
}
function revisit(s) {
  const last = latestLoss(s)
  if (!last) return false
  start(s, last.seed, last.hard)
  s.run.echo = last.site
  return true
}

export {
  start,
  canCancelTrip,
  cancelTrip,
  settle,
  pickGift,
  walk,
  strike,
  blast,
  tick,
  outcomes,
  latestLoss,
  revisit,
}

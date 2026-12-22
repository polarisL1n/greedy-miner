import test from 'node:test'
import { campGoal, mineGoal } from '../game/runtime/readout.js'
import assert from 'node:assert/strict'
import { W, home, near, route } from '../game/core/grid.js'
import { fresh, buy, build, fits } from '../game/core/economy.js'
import { start, walk, tick, strike, settle, revisit } from '../game/core/expedition.js'
import { mount, refine, hitsNeeded } from '../game/core/relics.js'
import { discover, surveyPins } from '../game/core/navigation.js'
import { validate } from '../game/storage/profile.js'

const ignore = () => {}
const firstCopper = home + W - 2

function step(s, i) {
  assert.equal(walk(s.run, i, ignore), true)
  tick(s, 0.16, ignore)
}
function swing(s, i) {
  assert.equal(strike(s.run, i), 'wind')
  tick(s, 0.12, ignore)
  tick(s, 0.17, ignore)
}

test('从木梯出发采一块铜，结算一次后能买到更快的铁镐', () => {
  const s = fresh()
  start(s, 72)
  assert.equal(hitsNeeded(s.run, firstCopper), 3)
  for (const i of route(s.run, firstCopper)) step(s, i)
  swing(s, firstCopper)
  swing(s, firstCopper)
  assert.equal(s.run.bag[0], 0)
  swing(s, firstCopper)
  assert.equal(s.run.bag[0], 1)
  assert.equal(settle(s, true), false)
  for (const i of route(s.run, home)) step(s, i)
  assert.equal(settle(s, true), true)
  assert.equal(settle(s, true), false)
  assert.equal(s.cash, 8)
  assert.equal(s.book[0], 1)
  assert.equal(s.journal.length, 1)
  s.receipt = null
  assert.equal(buy(s, 0), true)
  assert.equal(s.cash, 0)
  assert.equal(buy(s, 0), false)
  start(s, 73)
  assert.equal(hitsNeeded(s.run, firstCopper), 2)
  assert.equal(validate(s), true)
})

test('回到木梯停止耗氧，缺氧损失只限本趟，重探恢复原矿洞但不继承收获', () => {
  const s = fresh()
  s.cash = 100
  start(s, 81)
  const map = s.run.map.slice()
  step(s, home + W)
  step(s, home)
  const protectedAir = s.run.air
  tick(s, 1, ignore)
  assert.equal(s.run.air, protectedAir)
  for (const i of route(s.run, firstCopper)) step(s, i)
  for (let n = 0; n < 3; n++) swing(s, firstCopper)
  const site = s.run.at
  s.run.air = 0.01
  tick(s, 0.02, ignore)
  assert.equal(s.cash, 100)
  assert.equal(s.book[0], 0)
  assert.equal(s.receipt.pay, 0)
  assert.equal(s.receipt.loot, 8)
  assert.equal(s.journal[0].end, 'air')
  assert.equal(revisit(s), true)
  assert.equal(s.run.echo, site)
  assert.deepEqual(s.run.map, map)
  assert.equal(s.run.bag[0], 0)
  assert.equal(validate(s), true)
})

test('矿洞有通往每层灯芯和封印的路，勘探图不会穿过未照亮的格子', () => {
  for (let seed = 0; seed < 64; seed++) {
    const s = fresh()
    s.levels[3] = 4
    start(s, seed)
    const r = s.run
    const lenses = r.map.flatMap((t, i) => (t === -3 ? [i] : []))
    assert.equal(lenses.length, 4)
    for (const i of lenses) assert.ok(route(r, i))
    for (const i of r.seams) {
      assert.equal(r.map[i], 1)
      assert.ok(near(i).some((j) => r.map[j] <= 0))
      assert.ok(route(r, i))
    }
    const lit = discover(r, 8)
    for (const p of surveyPins(s)) {
      assert.ok(lit[p.i])
      assert.ok(p.steps.every((j) => lit[j] && r.map[j] <= 0))
    }
  }
})

test('满包分选保留已凑齐的委托，设施只能购买一次', () => {
  const s = fresh()
  s.cash = 1000
  s.cores = 7
  assert.equal(build(s, 2), true)
  assert.equal(build(s, 2), false)
  start(s, 25)
  const r = s.run
  r.job = { ore: 0, amount: 3, extra: 16 }
  r.bag[0] = 3
  r.bag[7] = 3
  assert.equal(fits(r, 3), false)
  r.bag[0]++
  r.bag[7]--
  assert.equal(fits(r, 3), true)
})

test('遗珍每次只带一件，首击加成和落石护盾随选择改变', () => {
  const s = fresh()
  s.trips = 2
  s.relics = [1, 0, 1, 0]
  s.cash = 1000
  assert.equal(mount(s, 3), false)
  assert.equal(mount(s, 0), true)
  assert.equal(refine(s, 0), true)
  start(s, 31)
  assert.equal(hitsNeeded(s.run, firstCopper), 1)
  assert.equal(mount(s, 2), false)
  settle(s, false)
  s.receipt = null
  assert.equal(mount(s, 2), true)
  start(s, 31)
  assert.equal(hitsNeeded(s.run, firstCopper), 3)
  step(s, home + W)
  const air = s.run.air
  s.run.fall = { at: s.run.at, left: 0.01 }
  tick(s, 0.02, ignore)
  assert.equal(s.run.shields, 0)
  assert.equal(s.run.air, air - 0.02)
})

test('营地目标与按钮一致，进矿后指引改为本趟能完成的事', () => {
  const s = fresh()
  assert.equal(campGoal(s).action, 'start')
  s.wins = s.trips = 1
  s.cash = 8
  assert.equal(campGoal(s).action, 'shop')
  s.cores = 1
  s.levels[0] = 1
  s.cash = 48
  assert.deepEqual(campGoal(s), { action: 'plans', label: '建爆破台 · 48 金' })
  start(s, 581)
  assert.match(mineGoal(s), /56 米寻找翠灯芯/)
  s.run = null
  s.cores = s.built = 15
  start(s, 2046, true)
  assert.match(mineGoal(s), /85 秒/)
})

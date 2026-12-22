import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../game/core/economy.js'
import { home, W } from '../game/core/grid.js'
import { start, strike, walk, tick } from '../game/core/expedition.js'
import { validate } from '../game/storage/profile.js'
import { createStore, KEY } from '../game/storage/store.js'

function memory() {
  const items = new Map()
  return {
    localStorage: {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, data) => items.set(key, data),
    },
  }
}

test('旧进度缺少装束和遗珍字段时补上默认值，不重建矿洞', () => {
  const s = fresh()
  start(s, 12)
  const map = s.run.map.slice()
  for (const key of ['uniform', 'high', 'relics', 'chain', 'polish', 'charm', 'calm', 'zoom', 'journal'])
    delete s[key]
  for (const key of ['seams', 'finds', 'echo', 'visits', 'hit', 'shields', 'job', 'charm', 'ability'])
    delete s.run[key]
  assert.equal(validate(s), true)
  assert.equal(s.charm, -1)
  assert.deepEqual(s.run.visits, [home])
  assert.deepEqual(s.run.map, map)
})

test('挥镐途中刷新后只结算这一击一次', () => {
  const s = fresh(),
    ignore = () => {}
  start(s, 45)
  walk(s.run, home - 1, ignore)
  tick(s, 0.16, ignore)
  walk(s.run, home + W - 1, ignore)
  tick(s, 0.16, ignore)
  const ore = home + W - 2
  assert.equal(strike(s.run, ore), 'wind')
  const resume = JSON.parse(JSON.stringify(s))
  assert.equal(validate(resume), true)
  tick(resume, 0.14, ignore)
  assert.equal(resume.run.cracks[ore], 1)
  const after = JSON.parse(JSON.stringify(resume))
  assert.equal(validate(after), true)
  tick(after, 0.16, ignore)
  assert.equal(after.run.cracks[ore], 1)
})

test('存档校验拒绝不通的回程、错误的地图大小和超限装备', () => {
  const s = fresh()
  start(s, 2)
  const r = s.run
  r.at = r.from = home + W * 3
  r.map[r.at] = 0
  r.visits.push(r.at)
  for (const i of [r.at - W, r.at + 1, r.at + W, r.at - 1]) r.map[i] = 1
  assert.equal(validate(s), false)
  r.map.length = 2
  assert.equal(validate(s), false)
  s.run = null
  s.levels[0] = 5
  assert.equal(validate(s), false)
})

test('损坏的原件在玩家明确重置之前保持不动', () => {
  const host = memory()
  host.localStorage.setItem(KEY, '{')
  const store = createStore(host)
  const s = store.restore()
  assert.match(store.warning, /异常/)
  assert.equal(store.save(s), false)
  assert.equal(host.localStorage.getItem(KEY), '{')
  assert.equal(store.save(s, true), true)
  assert.deepEqual(JSON.parse(host.localStorage.getItem(KEY)), fresh())
})

test('另一页写入后，陈旧页面不会覆盖其进度', () => {
  const host = memory()
  const a = createStore(host),
    b = createStore(host)
  const first = a.restore(),
    second = b.restore()
  first.cash = 8
  a.save(first)
  assert.equal(b.save(second), false)
  assert.match(b.warning, /另一页面/)
  assert.equal(createStore(host).restore().cash, 8)
})

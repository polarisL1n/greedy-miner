import test from 'node:test'
import assert from 'node:assert/strict'
import { createLink } from '../adapters/link.js'
import { fresh } from '../game/core/economy.js'
import { start } from '../game/core/expedition.js'

test('每条连接都有独立序号，观察器不能修改游戏数据', () => {
  const messages = []
  const channel = createLink('godot', () => ({ send: (m) => messages.push(m) }), { enabled: true })
  const profile = fresh()
  channel.input('action', 'start')
  start(profile, 973)
  channel.state('explore', profile)
  channel.close()
  channel.input('action', 'pause')
  assert.equal(messages.length, 2)
  assert.equal(messages[1].payload.seed, 973)
  assert.equal(messages[1].payload.cargo, 0)
  assert.equal(messages[1].payload.depth, 0)
  assert.equal(messages[0].seq, 1)
  assert.equal(messages[1].seq, 2)
  assert.equal(messages[1].engine, 'godot')
  assert.throws(() => {
    messages[1].payload.coins = 44
  })
  assert.equal(profile.cash, 0)
})

test('关闭或缺少适配器、适配器出错都不影响本地输入和游戏状态', () => {
  for (const open of [
    undefined,
    () => {
      throw Error()
    },
    () => ({
      send() {
        throw Error()
      },
    }),
  ]) {
    const channel = createLink('godot', open, { enabled: true })
    const profile = fresh()
    channel.input('action', 'start')
    start(profile, 45)
    channel.state('explore', profile)
    assert.equal(profile.run.seed, 45)
    channel.close()
  }
})

test('状态只传数值摘要，移动和采集不会回写旧消息', () => {
  const messages = []
  const link = createLink('godot', () => ({ send: (msg) => messages.push(msg) }), { enabled: true })
  const s = fresh()
  start(s, 311)
  link.state('explore', s)
  s.run.bag[0] = 1
  s.run.best = 2
  link.state('ore', s)
  assert.equal(messages[0].payload.cargo, 0)
  assert.equal(messages[1].payload.cargo, 1)
  assert.equal(messages[1].payload.depth, 2)
  assert.equal(messages[1].payload.map, undefined)
  assert.equal(messages[1].payload.bag, undefined)
  assert.deepEqual(JSON.parse(JSON.stringify(messages)), messages)
  link.close()
})

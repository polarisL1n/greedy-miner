import { ores, plans, count } from '../core/catalog.js'
import { contract, bonusFor, fits } from '../core/economy.js'
import { walk, strike, tick } from '../core/expedition.js'
import { home, layer, route } from '../core/grid.js'
import { waitForRocks, automaticTarget } from '../core/navigation.js'
import { relics, relicGold } from '../core/relics.js'

export function createSimulation({ link, session, renderer, audio, save, show, toast, meters }) {
  const { sound } = audio
  const { collect, spurt, floatValue, dustStep, glancingBlow } = renderer.effects
  let elapsed = 0
  function emit(event, i, t, swap = -1) {
    if (event !== 'debris') link.state(event, session.state)
    if (event === 'relic') {
      const r = session.state.run
      const amount = relicGold(r) - relicGold(r, r.finds & ~(1 << t))
      sound('win')
      spurt(i, relics[t].gold, 20)
      floatValue(i, amount, relics[t].light)
      toast(relics[t].name + ' +' + amount + ' 金 · 速离红区！', 1.8)
      meters()
      save()
      return
    }
    if (event === 'breath') {
      sound('buy')
      spurt(i, '#60ffe8', 12)
      toast('潮音螺 · 氧气 +' + t + ' 秒', 1.5)
      return
    }
    if (event === 'ward') {
      sound('fall')
      spurt(i, '#ffb541', 24)
      toast('焰心印挡住落石 · 余 ' + session.state.run.shields + ' 次', 1.6)
      return
    }
    const gain = () =>
      swap < 0
        ? ores[t - 2][0] + ' +' + ores[t - 2][1] + ' 金'
        : ores[t - 2][0] +
          ' 替换' +
          ores[swap][0] +
          ' · 净增 ' +
          (ores[t - 2][1] - ores[swap][1]) +
          ' 金'
    if ((event === 'freight' || event === 'ore') && bonusFor(session.state, session.state.run)) {
      const job = contract(session.state)
      if (job.ore === t - 2 && session.state.run.bag[t - 2] === job.amount) sound('buy')
    }
    if (event === 'freight') {
      collect(i, t - 2)
      sound('ore')
      floatValue(i, ores[t - 2][1] - (swap < 0 ? 0 : ores[swap][1]))
      toast('矿车 · ' + gain(), 1.6)
      return
    }
    if (event === 'debris') {
      if (t > 1) collect(i, t - 2)
      spurt(i, t === 1 ? '#c6997d' : ores[t - 2][3], 14)
      return
    }
    if (event === 'hit' || event === 'rock' || event === 'ore') {
      renderer.shake(event === 'hit' ? 1.8 : 3.7)
      glancingBlow(i, t)
      spurt(i, t === 1 ? '#c6997d' : ores[t - 2][3], event === 'hit' ? 6 : 15)
      if (event === 'ore') {
        collect(i, t - 2)
        floatValue(i, ores[t - 2][1] - (swap < 0 ? 0 : ores[swap][1]))
        const job = contract(session.state)
        if (job && job.ore === t - 2 && session.state.run.bag[t - 2] === job.amount)
          toast('委托已凑齐 · 撤离额外 +' + job.extra + ' 金', 1.5)
        else toast(gain(), swap < 0 ? 0.85 : 1.6)
        meters()
        save()
      }
      if (event !== 'hit') {
        session.invalidateTrail()
        if (session.target === i) session.target = -1
      }
    }
    sound(event)
    if (event === 'win' || event === 'lost') {
      save()
      show('receipt')
    }
    if (event === 'hurt' || event === 'fall') {
      if (event === 'hurt') {
        renderer.hurt()
        floatValue(session.state.run.at, -(8 + layer(i) * 3), '#ff957c')
      }
      renderer.shake(9)
      spurt(i, '#c98767', 30)
      toast(event === 'hurt' ? '被砸中！损失 ' + (8 + layer(i) * 3) + ' 秒氧气' : '躲过塌方')
    }
    if (event === 'warn') toast('落石预警！快走出红区', 1.3)
  }
  function update(dt) {
    if (session.panel || !session.state.run) return
    const r = session.state.run
    tick(session.state, dt, emit)
    if (!session.state.run) return
    if (r.step === 0 && r.swing === 0) {
      let to = -1
      if (session.keys.length || (session.buffered && session.buffered !== 99)) {
        to = r.at + (session.keys.at(-1) || session.buffered)
        session.buffered = 0
      } else if (session.mining || session.buffered === 99) {
        session.buffered = 0
        session.mining = false
        const next = session.learning(r) ? session.firstVein() : automaticTarget(r)
        if (next >= 0) session.target = next
        else if (count(r) >= r.cap) toast('背包已满 · 点背包整理或返程')
        else toast('附近没有露出矿石 · 点岩壁可以开路')
      } else if (session.journey) {
        if (r.fall) {
          session.stop()
          toast('发生塌方 · 已停止寻路')
        } else if (session.journey.steps.length) to = session.journey.steps.shift()
        else {
          const { i } = session.journey
          session.stop()
          save()
          if (r.map[i] > 0) {
            session.hover = session.guided = i
            toast('', 0)
          }
          meters()
        }
      } else if (session.target >= 0) {
        const path = route(r, session.target)
        if (r.map[session.target] > 1 && !fits(r, r.map[session.target])) {
          session.stop()
          toast('放不下这块矿石 · 点背包整理或返程')
        } else if (!path) {
          session.stop()
          toast('前方不通，先挖开岩壁')
        } else if (path.length) {
          if (!session.follow || !waitForRocks(r, path[0])) to = path[0]
        } else if (r.map[session.target] > 0) to = session.target
        else {
          session.stop()
          meters()
        }
      }
      if (to >= 0) {
        const t = r.map[to]
        if (t <= 0) {
          if (walk(r, to, emit)) {
            link.state('step', session.state)
            session.hover = -1
            sound('walk')
            dustStep(r.from)
            if (t === -2) toast('拾取氧气瓶 · 最多补 6 秒')
            if (t === -3) {
              toast('找到' + plans[layer(to)][0] + '！撤离带回营地', 2.2)
              sound('buy')
              save()
            }
            if (to === r.echo) toast('经过上趟的救援点 · 留意回梯余氧')
            if (r.at === home) save()
            if (r.choice) {
              session.resumeRoute = session.follow
              save()
              show('gift')
              return
            }
          }
        } else {
          const effect = strike(r, to)
          if (effect === 'full') {
            session.stop()
            toast('背包已满，点背包整理或返程')
          } else if (!effect && session.target >= 0) session.stop()
        }
      }
    }
    elapsed += dt
    if (elapsed >= 0.1) {
      elapsed = 0
      meters()
    }
  }

  return { update, emit }
}

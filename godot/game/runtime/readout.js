import { zones, ores, plans, stat, count, owns } from '../core/catalog.js'
import { bonusFor, fits, freight, saleDelta } from '../core/economy.js'
import { canCancelTrip } from '../core/expedition.js'
import { home, X, dist, clamp, depth, layer } from '../core/grid.js'
import { waitForRocks, airHome, outlook } from '../core/navigation.js'
import { relics, seamAt, relicGold, hitsNeeded, nearbySeam, carried } from '../core/relics.js'

// 营地目标和点击目的地由同一条规则给出，已有灯芯且付得起时优先建造。
export function campGoal(s) {
  if (!s.wins && !s.cores) return { action: 'start', label: '带一块矿石回营' }
  if (s.wins && !s.levels[0] && s.cash >= 8) return { action: 'shop', label: '花 8 金升级铁镐' }
  const ready = plans.find((p, k) => owns(s.cores, k) && !owns(s.built, k) && s.cash >= p[3])
  if (ready) return { action: 'plans', label: '建' + ready[2] + ' · ' + ready[3] + ' 金' }
  const plan = plans.find((_, k) => !owns(s.cores, k))
  if (plan && plan[1] === 126 && stat(s, 2) < 116)
    return { action: 'shop', label: '深挖前 · 建议气瓶升至 Ⅳ' }
  if (plan) return { action: 'plans', label: plan[1] + ' 米 · 寻找' + plan[0] }
  if (!owns(s.built, 3))
    return { action: 'plans', label: '星灯塔 · 还差 ' + (plans[3][3] - s.cash) + ' 金' }
  const piece = relics.find((_, k) => !s.relics[k])
  if (piece) return { action: 'relics', label: '约 ' + piece.metres + ' 米 · 找' + piece.name }
  if (s.chain < 4) return { action: 'relics', label: '一趟带回四件遗珍' }
  if (s.record < 400) return { action: 'plans', label: '星火远征 · 挑战 400 金' }
  if (s.book.includes(0)) return { action: 'book', label: '收集全部 8 种矿石' }
  return { action: 'plans', label: '星火远征 · 最高 ' + s.record + ' 金' }
}
function mission(s) {
  return campGoal(s).label
}

export function mineGoal(s) {
  const r = s.run
  if (r.hard) return '星火远征 · ' + r.maxAir + ' 秒 · 挑战 ' + Math.max(400, s.record + 1) + ' 金'
  const plan = plans.find((_, k) => !owns(s.cores, k))
  if (plan) return '向下深入 · ' + plan[1] + ' 米寻找' + plan[0]
  const piece = relics.find((_, k) => !s.relics[k])
  if (piece) return '寻找' + piece.name + ' · 约 ' + piece.metres + ' 米处的封印'
  if (r.job)
    return '委托 · ' + ores[r.job.ore][0] + ' ×' + r.job.amount + ' · 另奖 ' + r.job.extra + ' 金'
  return '留足氧气 · 回到木梯带走收获'
}
function charmLabel(r) {
  if (r.charm < 0) return ''
  const piece = relics[r.charm]
  return (
    piece.name +
    ' · ' +
    piece.effect +
    (r.charm === 2 ? (r.shields ?? r.ability) : r.ability) +
    piece.unit
  )
}

export { mission, charmLabel }
export function createReadout(session, renderer) {
  const touchUI = () => matchMedia('(pointer:coarse)').matches
  function targetHint(r, i) {
    const t = r.map[i]
    if (t > 0 && t < 10) {
      const k = seamAt(r, i)
      const adjust = t >= 2 && fits(r, t) ? saleDelta(r, t - 2) : 0
      const name =
        k >= 0
          ? relics[k].name + ' ' + (relicGold(r, r.finds | (1 << k)) - relicGold(r)) + ' 金'
          : t === 1
            ? '岩壁'
            : ores[t - 2][0] +
              (adjust && adjust !== ores[t - 2][1] ? ' 净增 ' + adjust : ' ' + ores[t - 2][1]) +
              ' 金'
      if (!fits(r, t)) return [name + ' · 背包已满', true]
      const plan = outlook(r, i)
      if (!plan) return [name + ' · 先挖开外层岩壁', false]
      const { hits, margin } = plan
      if (k >= 0) return [name + ' · ' + hits + ' 镐 · 破封有落石', margin < 5]
      return [
        name +
          ' · ' +
          hits +
          ' 镐 · ' +
          (margin < 0 ? '回梯约差 ' + -margin : '回梯约余 ' + margin) +
          ' 秒',
        margin < 5,
      ]
    }
    if (t === -4) return ['遗落矿车 · ' + ores[freight(r, i)][0] + '样品']
    if (t < 0)
      return [
        t === -1
          ? '补给箱 · 三选一'
          : t === -2
            ? '氧气瓶 · 最多补 6 秒'
            : plans[layer(i)][0] + ' · 带回解锁' + plans[layer(i)][2],
      ]
    return ['']
  }
  function tutorial(r, need, bonus, low) {
    const touch = touchUI(),
      arrived = r.at === home
    if (r.fall && !arrived) {
      const waiting =
        session.follow && session.returnPath(r).length && waitForRocks(r, session.returnPath(r)[0])
      const prefix = waiting
        ? '避让落石，稍后继续　'
        : dist(r.at, r.fall.at) <= 1
          ? '塌方！离开红区　'
          : '已离开红区　'
      return prefix + r.fall.left.toFixed(1) + ' 秒' + (low ? ' · 回梯约 ' + need + ' 秒' : '')
    }
    if (!r.begun && r.echo !== null) return '重探原矿 · 旗帜标出上趟 ' + depth(r.echo) + ' 米处'
    if (session.learning(r)) return (touch ? '点亮框中的赤铜' : '点赤铜或按空格') + ' · 8 金就能升级铁镐'
    if (!r.begun) {
      if (session.state.wins === 1 && session.state.levels[0] === 1)
        return '新铁镐 · 赤铜只需 ' + hitsNeeded(r, session.firstVein()) + ' 镐 · 向下探索'
      return mineGoal(session.state)
    }
    if (arrived)
      return '木梯处安全 · ' + (touch ? '点撤离' : '按 E 撤离') + '带走 ' + (carried(r) + bonus) + ' 金'
    const how = session.follow ? '自动返程' : touch ? '点返程回木梯' : '按 R 回木梯'
    if (low) return '氧气告急！' + how + ' · 约需 ' + need + ' 秒'
    if (
      session.guided >= 0 &&
      session.hover === session.guided &&
      dist(r.at, session.guided) === 1 &&
      r.map[session.guided] > 0
    )
      return '已到矿旁 · 点亮框开挖 · 回梯 ' + need + ' 秒'
    if (session.journey) return '前往' + session.journey.label + ' · 移动可以取消 · 回梯 ' + need + ' 秒'
    if (session.follow) return '自动返程 · 约需 ' + need + ' 秒 · 点停下可中断'
    const mark = nearbySeam(r)
    if (mark >= 0 && !r.fall) {
      const i = r.seams[mark],
        dir = X(i) < X(r.at) ? '◀ 左侧' : X(i) > X(r.at) ? '右侧 ▶' : i < r.at ? '▲ 上方' : '下方 ▼'
      return dir + '有遗珍 · 破封会落石 · 回梯 ' + need + ' 秒'
    }
    if (!session.state.wins && carried(r) > 0) return '已够升级 · ' + how + ' · 约需 ' + need + ' 秒'
    return (count(r) >= r.cap ? '满包 · 点背包整理　' : '') + how + ' · 约需 ' + need + ' 秒'
  }

  return function readout() {
    const { state, follow } = session
    const r = state.run
    if (!r) return null
    const [label, danger] = targetHint(r, renderer.focusCell(r))
    const need = airHome(r, session.returnPath(r))
    const arrived = r.at === home,
      low = !arrived && r.air < need + 10
    const bonus = bonusFor(state, r),
      job = r.job
    const mark = plans.findIndex(
      (p, i) => !owns(state.cores | r.cores, i) && Math.abs(depth(r.at) - p[1]) <= 5,
    )
    const location = mark >= 0 ? r.map.findIndex((v, i) => v === -3 && layer(i) === mark) : -1
    const direction =
      location < 0
        ? ''
        : X(location) < X(r.at)
          ? ' ◀'
          : X(location) > X(r.at)
            ? ' ▶'
            : location < r.at
              ? ' ▲'
              : ' ▼'
    const locationText =
      location < 0
        ? zones[layer(r.at)] + ' · ' + depth(r.at) + ' 米'
        : plans[mark][0] + direction + ' ' + dist(location, r.at) + ' 格'

    return {
      label,
      danger: !!danger,
      need,
      arrived,
      low,
      air: r.air,
      airSeconds: Math.ceil(r.air),
      supply: clamp((100 * r.air) / r.maxAir, 0, 100),
      reserve: clamp((100 * need) / r.maxAir, 0, 100),
      amount: count(r) + '/' + r.cap,
      worth: carried(r) + bonus,
      order: job
        ? ores[job.ore][0] +
          ' ' +
          Math.min(r.bag[job.ore], job.amount) +
          '/' +
          job.amount +
          ' · ' +
          (bonus ? '已含 ' : '赏 ') +
          job.extra +
          ' 金'
        : '',
      complete: !!bonus,
      locationText,
      charges: r.charges,
      back: arrived ? (canCancelTrip(r) ? '回营' : '撤离') : follow ? '停下' : '返程',
      primary: !arrived || !!(carried(r) || r.cores),
      help: tutorial(r, need, bonus, low),
      urgent: !!(low || (r.fall && dist(r.at, r.fall.at) <= 1)),
      ready: arrived && !!(carried(r) || r.cores),
    }
  }
}

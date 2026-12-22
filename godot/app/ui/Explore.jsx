import { W, H, home, depth, layer, route } from '../../game/core/grid.js'
import { zones, plans, ores, gifts, count, owns } from '../../game/core/catalog.js'
import { bonusFor, saleDelta } from '../../game/core/economy.js'
import { relicGold, carried, relicList } from '../../game/core/relics.js'
import { airHome } from '../../game/core/navigation.js'
import { Button, Icon, Line, Row, Order } from './Elements.jsx'

function Aim({ s, pin, pinCount }) {
  const r = s.run
  if (s.levels[3] < 2)
    return (
      <p>{s.levels[3] ? '矿灯升到 Ⅲ 级，可沿勘探图寻路。' : '升级矿灯可解锁 Ⅱ 级标矿、Ⅲ 级寻路。'}</p>
    )
  if (!pin) return <p>照亮更多通道后，可以在这里选目标寻路。</p>
  const t = r.map[pin.i],
    m = pin.margin
  const price = t > 1 ? ' +' + saleDelta(r, t - 2) + ' 金' : ''
  return (
    <div className="pinPlan">
      <div id="pinName">
        寻路　{pin.label}
        {price} · {pin.steps.length} 格
      </div>
      <p id="pinBudget">
        {t > 0 ? '走到旁边停下，手动开挖' : '走到目标位置'} ·{' '}
        {m < 0 ? <span className="loss">往返差 {-m} 秒</span> : '往返约余 ' + m + ' 秒'}
      </p>
      <Line>
        {pinCount > 1 && (
          <Button act="cyclePin" title="按 Q 切换目标">
            换目标
          </Button>
        )}
        <Button act="goPin" primary disabled={!!r.fall} title="按 G 沿已勘探的路线行走">
          {r.fall ? '落石中' : '走过去'}
        </Button>
      </Line>
    </div>
  )
}

export function MapPanel({ view }) {
  const { profile: s, pin, pinCount } = view
  const r = s.run,
    path = route(r, home),
    needed = airHome(r, path)
  return (
    <>
      <div className="survey">
        <canvas width={W * 5} height={H * 5} id="survey" aria-label="已勘探地图与回营路线" />
        <div>
          <strong>
            {zones[layer(r.at)]} · {depth(r.at)} 米
          </strong>
          <p>
            回梯 {path.length} 格<br />
            约耗氧 {needed} 秒
          </p>
          <p>
            <i className="dot hero" />
            你在这里
            <br />
            <i className="dot trail" />
            回营路线
            <br />
            <i className="dot lift" />
            撤离木梯
          </p>
          {r.echo !== null && (
            <p>
              <i className="dot echo" />
              上趟救援 {depth(r.echo)} 米
            </p>
          )}
          <p>发光灯芯</p>
          {plans.map(([name, m], i) => (
            <div className="mapGoal" key={name}>
              {m} 米 · {owns(s.cores, i) ? '已交付' : owns(r.cores, i) ? '已携带' : name}
            </div>
          ))}
          <p>
            {r.seams.some((i) => i >= 0) && (
              <>
                星点是已照亮的遗珍
                <br />
              </>
            )}
            {s.levels[3] > 0 && '彩点对应已照亮的矿石'}
          </p>
        </div>
      </div>
      <Aim s={s} pin={pin} pinCount={pinCount} />
      <Line>
        <Button act="resume" primary>
          继续探险
        </Button>
        {r.at !== home && <Button act="mapReturn">自动返程</Button>}
      </Line>
    </>
  )
}

export function Bag({ s }) {
  const r = s.run
  return (
    <>
      <p>整理时暂停耗氧。丢弃的矿石不能找回。</p>
      {r.bag.map((n, k) =>
        n ? (
          <Row key={k} right={<Button act={'drop' + k}>丢 1 块</Button>}>
            <Icon kind={'ore' + k} />
            <div>
              {ores[k][0]} × {n}
              <br />
              <small>每块 {ores[k][1]} 金</small>
            </div>
          </Row>
        ) : null,
      )}
      {!!r.finds && <Row right={relicGold(r) + ' 金'}>遗珍 · {relicList(r.finds).join('、')}</Row>}
      <div className="order">
        撤离可得（含委托） <strong>{carried(r) + bonusFor(s, r)} 金</strong>
        <br />
        <Order s={s} />
        <br />
        本趟灯芯　
        {plans
          .filter((_, i) => owns(r.cores, i))
          .map((p) => p[0])
          .join('、') || '无'}
      </div>
      <Line>
        <Button act="resume" primary>
          继续探险
        </Button>
      </Line>
    </>
  )
}

export function Gift({ s }) {
  const r = s.run
  return (
    <>
      <p>
        当前氧气 {Math.ceil(r.air)} 秒　伤害 {r.power}　背包 {count(r)}/{r.cap}
      </p>
      <p>选一件带走，本趟有效。选择时不耗氧。</p>
      {gifts.map((gift, i) => (
        <Line key={gift}>
          <Button act={'gift' + i} primary>
            <Icon kind={'g' + [2, 0, 1][i]} />
            {gift}
          </Button>
        </Line>
      ))}
    </>
  )
}

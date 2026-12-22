import { W } from '../../game/core/grid.js'
import { campGoal } from '../../game/runtime/readout.js'
import { Button, Icon } from './Elements.jsx'

export function CampHUD({ s }) {
  const goal = campGoal(s)
  return (
    <>
      <div className="top">
        <span className="plate">
          <Icon kind="coin" />
          {s.cash} 金
        </span>
        <Button act="settings">设置</Button>
      </div>
      <Button act={goal.action} className="objective">
        {goal.label}
      </Button>
      <div className="nav">
        <Button act="shop">工坊</Button>
        <Button act="start" primary>
          下矿探险
        </Button>
        <Button act="book">图鉴</Button>
      </div>
    </>
  )
}

function Pad() {
  const dirs = [0, -W, 0, -1, 0, 1, 0, W, 0]
  const arrows = ['', '▲', '', '◀', '', '▶', '', '▼', '']
  const labels = ['', '向上', '', '向左', '', '向右', '', '向下', '']
  return (
    <div className="pad">
      {dirs.map((d, i) =>
        d ? (
          <Button key={i} act="hold" data-dir={d} aria-label={labels[i]}>
            {arrows[i]}
          </Button>
        ) : (
          <span key={i} />
        ),
      )}
    </div>
  )
}

export function MineHUD({ meter: m }) {
  return (
    <>
      <Button className={m.low ? 'meter danger' : 'meter'} act="bag" id="meter" title="打开背包 B">
        氧气 <b id="airNumber">{m.airSeconds} 秒</b>
        <span className="bar">
          <i id="supply" style={{ width: m.supply + '%' }} />
          <span className="reserve" id="reserve" style={{ width: m.reserve + '%' }} hidden={!m.need} />
        </span>
        背包 <span id="amount">{m.amount}</span>　<strong id="worth">{m.worth} 金</strong>
        {m.order && (
          <span className={'progressJob' + (m.complete ? ' complete' : '')} id="order">
            {m.order}
          </span>
        )}
      </Button>
      <Button className="status" act="map" title="查看勘探图 M">
        <span id="place">{m.locationText}</span>
        <span className="miniMap" aria-hidden="true" />
      </Button>
      <div className="top">
        <Button act="return" primary={m.primary} id="back">
          {m.back}
        </Button>
        <Button act="pause">暂停</Button>
      </div>
      <div className={'hint' + (m.urgent ? ' danger' : '') + (m.ready ? ' ready' : '')} id="help">
        {m.help}
      </div>
      <div id="focus" className={m.danger ? 'danger' : ''}>
        {m.label}
      </div>
      <Pad />
      <Button act="dig" className="dig" primary>
        挖
      </Button>
      {m.charges > 0 && (
        <Button act="blast" className="blast" id="blast" title="按 F 消耗 1 秒氧气，采集两格内矿石">
          <Icon kind="powder" /> 爆破 ×{m.charges}
        </Button>
      )}
    </>
  )
}

import { ores, plans, owns, count } from '../../game/core/catalog.js'
import { carried } from '../../game/core/relics.js'
import { charmLabel } from '../../game/runtime/readout.js'
import { Button, Line, Order } from './Elements.jsx'
import { Workshop } from './Workshop.jsx'
import { Records, Receipt } from './Records.jsx'
import { MapPanel, Bag, Gift } from './Explore.jsx'

function Settings({ view }) {
  const { profile: s, steady } = view
  const r = s.run
  return (
    <>
      {r && (
        <div className="order">
          {r.charm >= 0 && (
            <>
              {charmLabel(r)}
              <br />
            </>
          )}
          <Order s={s} />
          <br />
          伤害 {r.power}　容量 {r.cap}　灯芯 {plans.filter((_, i) => owns(r.cores, i)).length} 枚
        </div>
      )}
      <Line>
        {r ? (
          <Button act="resume" primary>
            继续探险
          </Button>
        ) : (
          <Button act="close">返回营地</Button>
        )}
      </Line>
      <details>
        <summary>操作与撤离说明</summary>
        <p>
          点地面行走，点矿石靠近开挖。也可按方向键或
          WASD，贴着岩壁持续走就能挖。按一次空格挖完一块附近的矿石。挖封印要直接点它或朝它走。悬停或按住查看挖完回梯的预估余氧，滑开取消。
        </p>
        <p>
          点背包或按 B 整理，点深度或按 M
          看地图。越深走路越耗氧，氧气条斜纹是返程预留。看见红区就离开。经过深层横轨可捡矿车货样。
        </p>
        <p>
          沿青色光点回到木梯，或按 R 返程。站在木梯上不耗氧，按 E
          或点撤离。撤离后矿石换成金币。缺氧会失去本趟矿石、遗珍与灯芯，已存金币和升级保留。
        </p>
      </details>
      <Line>
        <Button act="calm">震屏{steady ? '关' : '开'}</Button>
        <Button act="zoom">矿洞视野 · {['自动', '近景', '广角'][s.zoom]}</Button>
      </Line>
      <Line>
        <Button act="mute">{s.mute ? '开音' : '静音'}</Button>
        <Button act="export">导出存档</Button>
        {!r && <Button act="import">导入存档</Button>}
      </Line>
      {!r && <p>Godot Web 版单独存档。换版本或设备时，先在原处导出，再到这里导入。</p>}
      <Line>{r ? <Button act="forfeit">放弃本趟</Button> : <Button act="reset">重置进度</Button>}</Line>
    </>
  )
}

function Confirmation({ view }) {
  const { panel, profile: s, pending, dropIndex } = view
  if (panel === 'discard') {
    const [name, price] = ores[dropIndex]
    return (
      <>
        <p>
          丢掉这块{name}会少 {price} 金，还会失去 {s.run.job.extra}{' '}
          金委托赏金。撤离前重新凑齐可以恢复赏金。
        </p>
        <Line>
          <Button act="bag" primary>
            保留矿石
          </Button>
          <Button act="yes">确认丢弃</Button>
        </Line>
      </>
    )
  }
  return (
    <>
      {panel === 'forfeit' ? (
        <p>
          将失去本趟矿石与遗珍共 {carried(s.run)} 金及本趟灯芯，已存的 {s.cash} 金不受影响。
        </p>
      ) : panel === 'reset' ? (
        <p>金币、图鉴、遗珍、营地和全部装备都将重置。可以先返回导出存档。</p>
      ) : (
        <>
          <p>
            所选备份 · {pending.location}
            <br />
            {pending.trips} 趟 · 最深 {pending.best} 米 · {pending.cash} 金
          </p>
          <p>
            当前进度 · {s.trips} 趟 · {s.cash} 金<br />
            确认后将替换本版进度和设置。
          </p>
        </>
      )}
      <Line>
        <Button act={s.run ? 'pause' : 'settings'}>取消</Button>
        <Button act="yes" primary>
          确认
        </Button>
      </Line>
    </>
  )
}

function content(view) {
  const { panel, profile: s } = view
  switch (panel) {
    case 'shop':
    case 'plans':
    case 'relics':
    case 'closet':
      return [
        <>
          灯火工坊　<strong>{s.cash} 金</strong>
        </>,
        <Workshop s={s} panel={panel} />,
      ]
    case 'book':
    case 'journal':
      return [panel === 'book' ? '矿物图鉴' : '探险记录', <Records s={s} panel={panel} />]
    case 'map':
      return ['勘探图', <MapPanel view={view} />]
    case 'bag':
      return ['背包　' + count(s.run) + ' / ' + s.run.cap + ' 格', <Bag s={s} />]
    case 'pause':
    case 'settings':
      return [s.run ? '已暂停' : '营地设置', <Settings view={view} />]
    case 'discard':
      return ['丢掉委托矿石？', <Confirmation view={view} />]
    case 'reset':
      return ['清除全部进度？', <Confirmation view={view} />]
    case 'forfeit':
      return ['确认放弃本趟？', <Confirmation view={view} />]
    case 'confirm':
      return ['覆盖当前进度？', <Confirmation view={view} />]
    case 'gift':
      return ['旧矿工的补给箱', <Gift s={s} />]
    case 'receipt':
      return [
        s.receipt.won
          ? '平安回营'
          : s.journal[0]?.end === 'quit'
            ? '已放弃本趟'
            : '救援队把你带回了营地',
        <Receipt s={s} />,
      ]
  }
}

export function Dialog({ view }) {
  const [title, body] = content(view)
  return (
    <article role="dialog" aria-modal="true" aria-labelledby="dialogTitle" tabIndex={-1} className="box">
      <h2 id="dialogTitle">{title}</h2>
      {body}
    </article>
  )
}

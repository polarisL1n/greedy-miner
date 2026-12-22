import { gear, plans, uniforms, owns } from '../../game/core/catalog.js'
import { relics } from '../../game/core/relics.js'
import { unlocked } from '../../game/core/economy.js'
import { Button, Icon, Line, Row } from './Elements.jsx'

function Equipment({ s }) {
  const lamps = ['下级标记矿石', '下级可看图寻路', '寻路 9 → 14 格', '寻路 14 → 20 格', '可寻路 20 格']
  return (
    <>
      <p>
        永久升级，下一趟生效。
        {!s.levels[0] &&
          (s.charm === 0 ? '铁镐可与啄石雀的首击伤害叠加。' : '首级铁镐让赤铜从 3 镐减到 2 镐。')}
      </p>
      {gear.map(([name, desc, values, costs], i) => {
        const lv = s.levels[i],
          cost = costs[lv]
        const tips = s.cores >= 4 && i === 2 && lv < 3
        const action = cost ? (
          <Button act={'buy' + i} primary disabled={s.cash < cost}>
            {cost} 金升级
          </Button>
        ) : (
          <b>满级</b>
        )
        return (
          <Row key={name} right={action}>
            <Icon kind={'g' + i} />
            <div>
              {name} {tips && <b>推荐 </b>}
              <small>Lv.{lv + 1}</small>
              <br />
              <small>
                {desc} {values[lv]}
                {cost && (
                  <>
                    {' '}
                    → <b>{values[lv + 1]}</b>
                  </>
                )}
              </small>
              {i === 3 && (
                <>
                  <br />
                  <small>{lamps[lv]}</small>
                </>
              )}
            </div>
          </Row>
        )
      })}
    </>
  )
}

function Buildings({ s }) {
  return (
    <>
      <p>从矿洞带回发光灯芯，就能建造对应设施。灯芯不占背包。</p>
      {plans.map(([core, m, name, cost, desc], i) => {
        const built = owns(s.built, i),
          ready = owns(s.cores, i)
        const label = ready ? (built ? '已建成' : core + '已带回') : m + ' 米 · ' + core
        const action = built ? (
          <b>使用中</b>
        ) : (
          <Button act={'build' + i} primary disabled={!ready || s.cash < cost}>
            {cost} 金建造
          </Button>
        )
        return (
          <Row key={name} right={action}>
            <Icon kind={'core' + i} />
            <div>
              {name} <small>{label}</small>
              <br />
              <small>{desc}</small>
            </div>
          </Row>
        )
      })}
      {owns(s.built, 3) && (
        <>
          <Line>
            <Button act="hard" primary>
              星火远征 · 85 秒氧气
            </Button>
          </Line>
          <p>可选挑战，起始氧气固定为 85 秒，保留其他装备和设施。单趟最高入账 {s.record} 金。</p>
        </>
      )}
    </>
  )
}

function Closet({ s }) {
  return (
    <>
      <p>换装不影响属性。也可点营地里的矿工换装。</p>
      {uniforms.map(([name, how], k) => {
        const action =
          s.uniform === k ? (
            <b>穿戴中</b>
          ) : unlocked(s, k) ? (
            <Button act={'wear' + k} primary>
              换上
            </Button>
          ) : (
            <small>未解锁</small>
          )
        return (
          <Row key={name} right={action}>
            <Icon kind={'look' + k} />
            <div>
              {name}
              <br />
              <small>{how}</small>
            </div>
          </Row>
        )
      })}
    </>
  )
}

function Cabinet({ s }) {
  return (
    <>
      <p>沿彩色光点挖开封印。遗珍不占背包，破封会引来落石。带回后永久解锁，每趟选一件随行。</p>
      <div className="order">
        已收集 {s.relics.filter(Boolean).length}/4　单趟最多 {s.chain} 件<br />
        一趟带回 2／3／4 件，另赏 18／52／110 金
      </div>
      {relics.map(({ name, metres, price, effect, unit, tiers, cost }, k) => {
        const n = s.polish[k],
          owned = s.relics[k],
          active = s.charm === k
        const action = active ? (
          <b>随行中</b>
        ) : owned ? (
          <Button act={'mount' + k} primary>
            携带
          </Button>
        ) : (
          <small>未找到</small>
        )
        return (
          <div className={'piece' + (active ? ' active' : '')} key={name}>
            <Row right={action}>
              <Icon kind={'relic' + k} />
              <div>
                {name} <small>{owned ? '已带回 ' + owned + ' 次' : '约 ' + metres + ' 米'}</small>
                <br />
                <small>
                  {effect} {tiers[n]}
                  {unit} · {price} 金
                </small>
              </div>
            </Row>
            {active && cost[n] && (
              <div className="improve">
                强化至 {tiers[n + 1]}
                {unit}
                <Button act={'refine' + k} disabled={cost[n] > s.cash}>
                  {cost[n]} 金强化
                </Button>
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}

const groups = {
  shop: ['装备', Equipment],
  plans: ['营地', Buildings],
  relics: ['遗珍', Cabinet],
  closet: ['换装', Closet],
}
export function Workshop({ s, panel }) {
  const Content = groups[panel][1]
  return (
    <>
      <div className="tabs">
        {Object.entries(groups).map(([id, [title]]) => (
          <Button key={id} act={id} primary={id === panel}>
            {title}
          </Button>
        ))}
      </div>
      <Content s={s} />
      <Line>
        <Button act="close">返回营地</Button>
        <Button act="start" primary>
          下矿探险
        </Button>
      </Line>
    </>
  )
}

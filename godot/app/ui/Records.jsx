import { depth } from '../../game/core/grid.js'
import { ores, zones, uniforms, plans, owns } from '../../game/core/catalog.js'
import { relics, bitCount, chainGift, relicList, charmStats } from '../../game/core/relics.js'
import { latestLoss, outcomes } from '../../game/core/expedition.js'
import { mission, charmLabel } from '../../game/runtime/readout.js'
import { Button, Icon, Line, Row, Order } from './Elements.jsx'

function Collection({ s }) {
  return (
    <>
      <p>
        带矿回营 {s.wins} 趟　最深 {s.best} 米　收藏 {s.book.filter(Boolean).length} / {ores.length}
      </p>
      <p>
        单趟最高 {s.high} 金　委托完成 {s.orders} 次
      </p>
      <div className="order">
        <Order s={s} />
      </div>
      <div className="catalogue">
        {ores.map(([name, price], i) => (
          <div key={name} className={s.book[i] ? '' : 'unseen'}>
            <Icon kind={'ore' + i} />
            <div>
              {name} <strong>{price} 金</strong>
              <br />
              <small>
                {zones[i >> 1]} · {s.book[i] ? s.book[i] + ' 块' : '未收录'}
              </small>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

function Journal({ s }) {
  const list = s.journal
  const best = list.reduce((high, q) => Math.max(high, q.pay), 0)
  return (
    <>
      <p>
        {list.length
          ? '最近 ' +
            list.length +
            ' 趟 · 安全撤离 ' +
            list.filter((t) => t.end === 'home').length +
            ' 趟 · 最高 ' +
            best +
            ' 金'
          : '下一趟回营后，会在这里记录深度、随行遗珍和收支。'}
      </p>
      {latestLoss(s) && (
        <Line>
          <Button act="retry" primary>
            重探上次失利的矿洞
          </Button>
        </Line>
      )}
      {list.map((q) => {
        const tool = q.charm < 0 ? '无随行' : relics[q.charm].name
        const result =
          q.end === 'home' ? <b>+{q.pay} 金</b> : <span className="loss">未带出 {q.cargo} 金</span>
        return (
          <Row key={q.trip} right={result}>
            <div>
              第 {q.trip} 趟　{q.depth} 米 · {outcomes[q.end]}
              <br />
              <small>
                {q.repeat ? '重探 · ' : ''}
                {q.hard ? '星火 · ' : ''}
                {tool} · {q.seconds} 秒
              </small>
            </div>
          </Row>
        )
      })}
    </>
  )
}

export function Records({ s, panel }) {
  const book = panel === 'book'
  return (
    <>
      <div className="tabs">
        <Button act="book" primary={book}>
          矿物
        </Button>
        <Button act="journal" primary={!book}>
          探险记录
        </Button>
      </div>
      {book ? <Collection s={s} /> : <Journal s={s} />}
      <Line>
        <Button act="close">返回营地</Button>
        <Button act="relics">遗珍</Button>
        <Button act="plans">营地建设</Button>
      </Line>
    </>
  )
}

function RelicReceipt({ s, q }) {
  if (!q.finds) return null
  const n = bitCount(q.finds)
  return (
    <>
      <Row right={q.bounty + ' 金'}>{relicList(q.finds).join('、')}</Row>
      {(n > 1 || !!q.mirror) && (
        <p>
          含连收赏金 {chainGift[n]} 金{q.mirror ? '，星砂镜再加 ' + q.mirror + '%' : ''}
        </p>
      )}
      {!!q.newRelics && (
        <p>
          <b>新遗珍 · {relicList(q.newRelics).join('、')}</b>
          <br />
          下一趟　{charmLabel(charmStats(s))}
        </p>
      )}
    </>
  )
}

function Loss({ s }) {
  const last = s.journal[0]
  if (last?.end === 'quit') return <>已放弃本趟。调整装备后，可以去新的矿洞。</>
  if (!latestLoss(s)) return <>氧气转红时先返程。离开红色落石区能保住氧气。</>
  const tip =
    last.end === 'rocks'
      ? '落石耗尽了余氧。下次破封后马上离开红区。'
      : '氧气耗尽了。看斜纹预留回梯时间。'
  return (
    <>
      {tip}
      <br />
      重探会标出上次救援的 {depth(last.site)} 米处，矿石需重新采集。
    </>
  )
}

export function Receipt({ s }) {
  const q = s.receipt
  return (
    <>
      <p>
        {q.hard ? '星火远征　' : ''}最深 {q.best} 米　用时 {q.secs} 秒
      </p>
      {q.bag.map((n, k) =>
        n ? (
          <Row key={k} right={n * ores[k][1] + ' 金'}>
            <Icon kind={'ore' + k} />
            {ores[k][0]} × {n} {q.newBook.includes(k) && <b>新</b>}
          </Row>
        ) : null,
      )}
      <RelicReceipt s={s} q={q} />
      {plans.map(([core, , name], i) =>
        owns(q.newCores, i) ? (
          <Row key={core} right={'可建' + name}>
            <Icon kind={'core' + i} />
            {core}
          </Row>
        ) : null,
      )}
      {!!q.bonus && <Row right={'+' + q.bonus + ' 金'}>完成委托</Row>}
      {q.won ? (
        <p>
          入账 <strong>+{q.pay} 金</strong>　余额 {s.cash} 金{q.top && s.wins > 1 && <b>　新纪录</b>}
        </p>
      ) : (
        <p>
          本趟损失 {q.loot + q.bounty} 金。原有 {s.cash} 金和所有装备保留。
        </p>
      )}
      {q.newLooks.map((k) => (
        <p key={k}>
          <b>解锁装束 · {uniforms[k][0]}</b>　去工坊换装
        </p>
      ))}
      <div className="order">{q.won ? '下一步　' + mission(s) : <Loss s={s} />}</div>
      <Line>
        <Button act="close">返回营地</Button>
        {latestLoss(s) ? (
          <>
            <Button act="retry" primary>
              重探原矿
            </Button>
            <Button act="start">全新矿洞</Button>
          </>
        ) : (
          <>
            {q.newCores ? (
              <Button act="plans" primary>
                去建设
              </Button>
            ) : q.newRelics ? (
              <Button act="relics" primary>
                看遗珍
              </Button>
            ) : (
              <Button act="shop" primary={!!q.pay}>
                去工坊
              </Button>
            )}
            <Button act="start" primary={!q.pay && !q.newCores}>
              再来一趟
            </Button>
          </>
        )}
      </Line>
    </>
  )
}

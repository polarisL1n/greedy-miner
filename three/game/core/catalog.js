import { Y, layer } from './grid.js'

const zones = ['铜灯巷', '青萤窟', '焰脊井', '星陨渊']
const ores = [
  ['赤铜', 8, 3, '#ec8650', '#ffce86'],
  ['银砂', 15, 4, '#b6cfee', '#f5fff9'],
  ['金块', 24, 5, '#ffb920', '#fff58c'],
  ['绿晶', 38, 6, '#26d086', '#afffb5'],
  ['蓝珀', 54, 7, '#24bde3', '#b5ffff'],
  ['红榴石', 76, 9, '#ff4252', '#ffb79d'],
  ['紫星晶', 105, 11, '#b86cf2', '#fff0ff'],
  ['月虹石', 150, 14, '#56f1df', '#fcffcb'],
]
const gear = [
  ['铁镐', '每击伤害', [1, 2, 3, 4, 5], [8, 100, 330, 850]],
  ['背囊', '装载格数', [6, 9, 12, 16, 21], [16, 115, 370, 950]],
  ['气瓶', '满氧秒数', [62, 78, 96, 116, 140], [16, 130, 400, 980]],
  ['矿灯', '照明半径', [4, 5, 6, 7, 8], [24, 140, 380, 780]],
]
const plans = [
  ['铜灯芯', 24, '爆破台', 48, '每趟可爆破一次，采集两格内的矿石'],
  ['翠灯芯', 56, '回程绞盘', 180, '往浅处走时，移动额外耗氧减半'],
  ['焰灯芯', 88, '矿石分选机', 460, '满包自动用贵矿换掉便宜矿，保留已凑齐的委托'],
  ['星灯芯', 126, '星灯塔', 1050, '每趟再加一次爆破，解锁星火远征'],
]
const gifts = ['风箱 · 补 9 秒氧气', '钻头 · 本趟伤害 +1', '挂袋 · 本趟容量 +3']
const uniforms = [
  ['铜灯黄', '初始装束', '#ffbf29', '#d56a19', '#da3945', '#308b92'],
  ['松石青', '首次带矿回营', '#66f0d3', '#168c99', '#ff9a34', '#23678d'],
  ['炎心红', '带回焰灯芯', '#fc6450', '#a92838', '#ffdf6d', '#554575'],
  ['夜辉紫', '集齐八种矿石', '#bd99ff', '#7644cf', '#49ecdd', '#6b487d'],
  ['月霜银', '星火远征一趟收入 400 金', '#eefbff', '#7d9ec1', '#fe694c', '#245b88'],
]
const emptyBag = () => Array(ores.length).fill(0)
const stat = (s, k) => gear[k][2][s.levels[k]]
const count = (r) => r.bag.reduce((a, b) => a + b, 0)
const value = (r) => r.bag.reduce((a, b, k) => a + b * ores[k][1], 0)
const hp = (i, t) => (t === 1 ? 3 + layer(i) * 2 : ores[t - 2][2])
const speed = 0.155,
  stride = 0.24,
  cycle = 0.28,
  impact = 0.18
const owns = (mask, i) => Boolean(mask & (1 << i))
const railRow = (i) => [23, 39, 55].includes(Y(i))

export {
  zones,
  ores,
  gear,
  plans,
  gifts,
  uniforms,
  emptyBag,
  stat,
  count,
  value,
  hp,
  speed,
  stride,
  cycle,
  impact,
  owns,
  railRow,
}

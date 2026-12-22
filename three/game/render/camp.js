// 图集里的天空、木屋、洞口、装备和角色各有独立坐标。
export function campScene(s, { part, rect, icon }, miner) {
  const { w, h, time: t } = s
  const x = Math.floor(w / 2),
    y = Math.floor(h * 0.54),
    d = Math.min(117, Math.floor(w * 0.3))
  const left = x - d,
    right = x + d
  const span = Math.min(800, Math.max(280, w)),
    sky = 1584 - span / 2
  part(sky, 0, span, 170, 0, 0, w, y)
  part(sky, 170, span, 160, 0, y, w, h - y)
  // 月亮单独绘制，窄屏裁掉远景时仍然可见。
  part(1280, 464, 112, 112, Math.max(21, x - d * 1.27) - 56, y * (w < 290 ? 0.265 : 0.36) - 56)
  part(192, 464, 128, 112, left - 64, y - 70)
  part(320, 464, 128, 112, right - 64, y - 72)
  part(1040, 464, 144, 176, right - 108, y + 7, 144, Math.max(137, h - y))
  icon(s.wins ? 14 : 12, right - 13, y + 49)
  for (const sign of [-1, 1]) {
    part(448, 464, 96, 144, x + sign * (d + 59) - 48, y - 48)
    icon(36, left + sign * 30, y - 9)
    icon(36, right + sign * 26, y - 5)
  }
  if (s.built & 1) {
    icon(23, left + 28, y + 29)
    icon(38, left + 27, y + 16)
  }
  if (s.built & 2) part(768, 464, 128, 112, right - 64, y - 84)
  if (s.built & 4) icon(16, left + 10, y + 48)
  if (s.built & 8) part(640, 464, 128, 112, left - 64, y - 90)
  for (let a = -d + 26; a < d - 25; a++) {
    const b = 14 * (1 - (a / (d - 26)) ** 2)
    rect(x + a, y - 27 + b, 1, 1, 0x241827)
  }
  for (let j = -3; j <= 3; j++) icon(57, x + (j * (d - 26)) / 4, y - 26 + 14 * (1 - (j * j) / 16), 0.62)
  for (let j = 0; j < 7; j++) {
    const progress = (j * 5 + t * 6) % 35
    const a = left - 16 + progress * 0.52 + Math.sin(progress / 3) * 2,
      b = y - 54 - progress
    const width = 3 + progress / 5
    rect(a - width / 2, b, width, width * 0.8, 0xebc9c5, 0.17)
  }
  icon(28 + (Math.floor(t * 9) % 8), x - 27, y + 39)
  part(896, 464, 128, 128, x - 82, y - 23, 110, 110)
  miner(s, x + 9, y + 35, 2)
  if (s.charm >= 0) icon(4 + s.charm, x + (d > 91 ? 54 : 42), y + 30 + Math.sin(t * 2.6) * 2)
  for (let j = 0; j < 26; j++) {
    const a = ((j * 91.2) % w) + Math.sin(t + j) * 5
    if (Math.sin(t * 1.8 + j) > 0.3) rect(a, y + ((j * 23.8) % 67) + Math.sin(t + j) * 3, 1, 1, 0xffe58b)
  }
  part(0, 464, 184, 64, x - 92, y * 0.465 - 37)
  icon(52, x + 65 * Math.sin(Math.floor(t / 2) * 2.5), y * 0.465 - 23 + Math.sin(t * 2) * 2)
}

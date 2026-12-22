import { ores, uniforms } from '../core/catalog.js'
import { ink } from './pixels.js'

export function createSprites(view, brush, treasures) {
  const { rect, disc, line, glow, spark, sprite } = brush
  const { relicArt } = treasures
  const minerPixels = [
    '      #####      ',
    '    ##yyyyy##    ',
    '   #yooyyyooo#   ',
    '  #yoyy###yyoo#  ',
    '  #yoy#wWw#yoo#  ',
    ' ##ooo#wWw#ooo## ',
    '#yyyyyy###yyyyyy#',
    ' ##bbbfbbbbbbb## ',
    '  #bfpppppppfb#  ',
    '  #bf#ppppp#fb#  ',
    '  #bf#ppppp#fb#  ',
    '   #fppfffppf#   ',
    '    #rrrrrrr#    ',
    '   #bbtttttbb#   ',
    '  #poott#ttoop#  ',
    '  #ppottottopp#  ',
    '   ##ddddddd##   ',
    '     ### ###     ',
  ]
  const outfit = {
    '#': ink,
    b: '#622e26',
    o: '#d56a19',
    y: '#ffbf29',
    w: '#ffbe50',
    W: '#fffdda',
    f: '#e6894c',
    p: '#ffcf8c',
    r: '#da3945',
    t: '#308b92',
    d: '#24435a',
  }
  function uniformPaint(k) {
    const [, , y, o, r, t] = uniforms[k]
    return { ...outfit, y, o, r, t }
  }
  function gem(x, y, k) {
    const [, , , c, h] = ores[k]
    const shadow = [
      '#ae402b',
      '#7387aa',
      '#d7750b',
      '#187763',
      '#1060ac',
      '#b81e42',
      '#6b37ad',
      '#5184ca',
    ][k]
    const group = [
      [
        [-4, 2, 4, 4],
        [4, 3, 3, 3],
        [2, -3, 4, 4],
      ],
      [
        [-4, 3, 4, 2],
        [3, 1, 5, 3],
        [-3, -3, 4, 3],
      ],
      [
        [-5, 2, 3, 4],
        [5, 3, 4, 3],
        [0, -2, 5, 4],
      ],
      [
        [-5, 3, 2, 4],
        [5, 1, 3, 5],
        [-1, -1, 3, 7],
      ],
      [
        [-5, 3, 4, 3],
        [4, 2, 3, 5],
        [0, -3, 4, 5],
      ],
      [
        [-5, 2, 3, 4],
        [4, 3, 4, 4],
        [1, -3, 5, 5],
      ],
      [
        [-5, 3, 2, 5],
        [5, 2, 3, 5],
        [0, -2, 3, 8],
      ],
      [
        [-5, 3, 3, 3],
        [5, 3, 3, 3],
        [0, -2, 5, 7],
      ],
    ][k]
    for (const [a, b, w, hgt] of group) {
      const u = x + a,
        v = y + b
      if (k < 3) {
        disc(u, v, w + 1, hgt + 1, ink)
        disc(u, v, w, hgt, shadow)
        disc(u - 1, v - 1, w - 1, hgt - 1, c)
        rect(u - w + 1, v - 2, 2, 2, h)
        rect(u - 1, v - hgt + 1, 2, 1, h)
      } else {
        for (let j = -hgt - 1; j <= hgt + 1; j++) {
          const width = Math.max(0, w - Math.round((Math.abs(j) * w) / (hgt + 1)))
          rect(u - width - 1, v + j, 2 * width + 3, 1, ink)
          if (Math.abs(j) > hgt) continue
          rect(u - width, v + j, 2 * width + 1, 1, shadow)
          rect(u - width, v + j, width + 1, 1, j <= 0 ? h : c)
          if (j < 0) rect(u + 1, v + j, width, 1, c)
        }
        rect(u - 1, v - hgt + 2, 1, 3, '#fffad8')
      }
    }
  }
  function coreArt(x, y, z, live = true) {
    const c = ['#ffb430', '#58f9a7', '#ff5741', '#c77fff'][z]
    const r = live ? Math.sin(view.clock * 3.8) * 1.5 : 0
    if (live) disc(x, y + 9, 9, 3, '#120b1a96')
    for (let j = -9; j <= 9; j++) {
      const w = Math.round((9 - Math.abs(j)) * 0.78)
      rect(x - w - 1, y + r + j, 2 * w + 3, 1, ink)
      rect(x - w, y + r + j, 2 * w + 1, 1, '#f6b64a')
      if (w > 1) rect(x - w + 1, y + r + j, 2 * w - 1, 1, '#773741')
      if (w > 2) rect(x - w + 2, y + r + j, 2 * w - 3, 1, c)
    }
    spark(x, y + r, '#fffdd2', 3)
    if (live) {
      glow(x, y + r, 26, c + '67')
      spark(x + 7, y - 6 - r, '#ffffc5', 1)
    }
  }
  function iconArt(kind) {
    if (kind.startsWith('look')) sprite(minerPixels, uniformPaint(+kind.slice(4)), 4, 3)
    else if (kind.startsWith('relic')) relicArt(+kind.slice(5), 12, 12)
    else if (kind.startsWith('ore')) gem(12, 12, +kind.slice(3))
    else if (kind.startsWith('core')) coreArt(12, 12, +kind.slice(4), false)
    else
      switch (kind) {
        case 'coin':
          disc(12, 13, 9, 9, ink)
          disc(12, 13, 8, 8, '#ca6720')
          disc(12, 11, 8, 8, '#ffb42d')
          disc(12, 11, 6, 6, '#a5521a')
          disc(12, 12, 6, 6, '#f7921b')
          rect(10, 7, 4, 9, '#ffe477')
          rect(11, 7, 2, 8, '#fff6ba')
          spark(6, 6, '#fffcb0', 2)
          break
        case 'g0':
          line(3, 18, 16, 5, ink, 4)
          line(4, 19, 17, 6, '#cf7543', 2)
          line(6, 4, 12, 3, '#ffebc4', 3)
          line(12, 3, 20, 11, '#cad4ea', 3)
          line(20, 12, 20, 17, '#8f93bc', 2)
          rect(11, 5, 5, 5, '#efa63c')
          rect(11, 5, 5, 2, '#ffdc69')
          break
        case 'g1':
          rect(8, 2, 8, 5, '#a15137')
          rect(2, 7, 20, 15, ink)
          rect(3, 8, 18, 13, '#a0472d')
          rect(5, 5, 14, 14, '#d46c36')
          rect(5, 12, 14, 6, '#86322c')
          rect(6, 4, 12, 3, '#f79a4c')
          rect(10, 10, 4, 6, '#e9ad3e')
          rect(11, 12, 2, 2, ink)
          break
        case 'g2':
          rect(10, 2, 4, 6, '#719094')
          rect(7, 2, 10, 2, '#f6b849')
          rect(5, 6, 14, 16, ink)
          rect(6, 6, 12, 14, '#227f9f')
          rect(7, 6, 9, 12, '#43d6ca')
          rect(8, 7, 2, 9, '#d5fff2')
          rect(6, 11, 12, 3, '#65577c')
          rect(6, 19, 12, 2, '#3b4e78')
          break
        case 'g3':
          rect(8, 2, 8, 6, '#8e5547')
          rect(9, 3, 6, 5, ink)
          rect(5, 7, 14, 15, '#bb5931')
          rect(7, 9, 10, 9, '#ffb529')
          rect(10, 10, 4, 8, '#fff492')
          rect(4, 6, 16, 3, '#fb9939')
          rect(4, 19, 16, 3, '#cc6936')
          glow(12, 13, 10, '#ffe44b71')
          break
        case 'powder':
          line(12, 9, 15, 4, '#d68037', 2)
          line(15, 4, 18, 4, '#e1bb7f', 2)
          spark(19, 3, '#fff059', 2)
          rect(4, 8, 16, 14, ink)
          rect(5, 9, 14, 12, '#8b2933')
          for (let x of [5, 10, 15]) {
            rect(x, 8, 4, 12, '#db3832')
            rect(x, 8, 2, 10, '#fc8550')
          }
          rect(4, 13, 16, 4, '#513044')
          rect(4, 14, 16, 1, '#d39465')
          break
      }
  }
  function rescueFlag(x, y) {
    rect(x - 2, y - 10, 3, 12, ink)
    rect(x - 1, y - 9, 1, 10, '#ffefcb')
    rect(x, y - 10, 8, 7, ink)
    rect(x, y - 9, 7, 5, '#e9435d')
    rect(x + 2, y - 8, 1, 3, '#fff7d3')
    rect(x + 1, y - 7, 3, 1, '#fff7d3')
  }

  return { iconArt, rescueFlag }
}

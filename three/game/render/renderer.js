import { W, H, X, Y, home } from '../core/grid.js'
import { stat, speed, hp } from '../core/catalog.js'
import { freight } from '../core/economy.js'
import { nearbySeam } from '../core/relics.js'
import { createBrush, T, worldX, worldY } from './pixels.js'
import { createSprites } from './sprites.js'
import { createSurvey } from './survey.js'
import { createTreasures } from './treasures.js'

// 小画布只画菜单徽章和暂停地图。矿洞与营地交给独立的场景引擎。
function menuArt(session) {
  const view = { clock: 0, ctx: null }
  const brush = createBrush(view)
  const treasures = createTreasures(view, brush)
  const sprites = createSprites(view, brush, treasures)
  const survey = createSurvey(view, session, brush, sprites)
  function drawIcon(node) {
    view.ctx = node.getContext('2d')
    view.ctx.clearRect(0, 0, node.width, node.height)
    sprites.iconArt(node.dataset.icon)
    view.ctx = null
  }
  return { drawIcon, drawSurvey: survey.drawSurvey }
}

export function createRenderer(canvas, session, engine) {
  let width = 0,
    height = 0,
    camX = 0,
    camY = 0,
    clock = 0,
    shake = 0,
    flash = 0,
    dirty = true,
    mining = false
  let changes = [],
    lastTerrain = '',
    lastRun = null
  function fit() {
    const { run, zoom } = session.state
    mining = !!run
    const compact = innerWidth < 526 || innerHeight <= 500
    const factor = run ? [compact ? 1.18 : 1, 1.32, 1][zoom] : 1
    const scale = Math.max(1, Math.min(innerWidth / 232, innerHeight / 264) * factor)
    width = Math.round(innerWidth / scale)
    height = Math.round(innerHeight / scale)
    engine.resize(width, height)
    dirty = true
  }
  function pointerCell(e) {
    const x = Math.floor(((e.clientX * width) / innerWidth + camX) / T)
    const y = Math.floor(((e.clientY * height) / innerHeight + camY) / T)
    return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x
  }
  function campSpot(e) {
    const x = width / 2,
      y = height * 0.54,
      d = Math.min(117, width * 0.3),
      left = x - d,
      right = x + d
    const a = (e.clientX * width) / innerWidth,
      b = (e.clientY * height) / innerHeight
    if (
      session.state.charm >= 0 &&
      Math.abs(a - x - (d > 91 ? 54 : 42)) < 14 &&
      Math.abs(b - y - 30) < 16
    )
      return 'relics'
    if (Math.abs(a - x - 9) < 23 && Math.abs(b - y - 32) < 24) return 'closet'
    if (b > y - 44 && b < y + 20) {
      if (Math.abs(a - left) < 37) return 'shop'
      if (Math.abs(a - right) < 34) return 'start'
    }
    if (Math.abs(a - right + 12) < 18 && Math.abs(b - y - 39) < 14) return 'book'
    return ''
  }
  function inSight(r, i) {
    return Math.hypot(X(i) - X(r.at), Y(i) - Y(r.at)) <= stat(session.state, 3) + 1.25
  }
  function focusCell(r) {
    if (r.hit >= 0) return r.hit
    if (!session.follow && session.target >= 0) return session.target
    return session.hover >= 0 && inSight(r, session.hover) ? session.hover : -1
  }
  const effect = (i, color, n, amount = 0, ore = -1) => changes.push([i, color, n, amount, ore])
  const effects = {
    spurt: (i, color, n) => effect(i, color, session.steady() ? Math.ceil(n / 3) : n),
    collect: (i, k) => effect(i, '#fff090', 0, 0, k),
    floatValue: (i, n, color = '#fff3a4') => {
      if (!session.steady()) effect(i, color, 0, n)
    },
    dustStep: (i) => {
      if (!session.steady()) effect(i, '#cb9c82', 2)
    },
    glancingBlow: (i) => effect(i, '#fff0a2', 3),
    reset() {
      changes = []
      shake = flash = 0
      lastTerrain = ''
      lastRun = null
    },
  }
  function draw(dt) {
    const s = session.state,
      r = s.run,
      paused = !!session.panel
    if (!!r !== mining) fit()
    if (paused && !dirty) return
    if (!paused) clock += dt
    dirty = false
    const scene = {
      w: width,
      h: height,
      time: clock,
      dt: paused ? 0 : dt,
      paused,
      mine: !!r,
      suit: s.uniform,
      tier: s.levels[0],
      pack: s.levels[1],
      lamp: s.levels[3],
      built: s.built,
      charm: s.charm,
      wins: s.wins,
      steady: session.steady(),
    }
    if (r) {
      const f = r.step / speed
      const x = worldX(r.at) * (1 - f) + worldX(r.from) * f,
        y = worldY(r.at) * (1 - f) + worldY(r.from) * f
      const jitter = scene.steady ? 0 : shake
      camX = Math.round(x - width / 2 + jitter * (Math.random() - 0.5))
      camY = Math.round(y - height / 2 + jitter * (Math.random() - 0.5))
      const guide = session.learning(r) && focusCell(r) < 0
      const mark = nearbySeam(r)
      const active = r.job && r.bag[r.job.ore] < r.job.amount
      const route = session.journey?.steps || session.returnPath(r)
      const cracks = Object.entries(r.cracks).map(([key, n]) => [+key, n / hp(+key, r.map[key])])
      Object.assign(scene, {
        x: x - camX,
        y: y - camY,
        cx: camX,
        cy: camY,
        home,
        seed: r.seed,
        at: r.at,
        facing: r.face === -1 ? 1 : r.face === 1 ? 2 : r.face === -W ? 3 : 0,
        swing: r.swing,
        walking: r.step > 0,
        guide,
        focus: guide ? session.firstVein() : focusCell(r),
        job: active ? r.job.ore + 2 : -8,
        cracks,
        seams: r.seams,
        finds: r.finds,
        echo: r.echo ?? -1,
        target: mark >= 0 && !r.fall && !session.follow ? r.seams[mark] : -1,
        path: route.slice(0, 12),
        guided: !!session.journey,
        follow: session.follow,
        fall: r.fall?.at ?? -1,
        left: r.fall?.left ?? 0,
        flash: scene.steady ? 0 : flash,
        radius: T * (stat(s, 3) + 1.95) + Math.sin(clock * 3) * 1.2,
        fx: changes,
      })
      // 只有地貌变动才把完整的格子表送入引擎。
      const signature = String.fromCharCode(...r.map)
      if (lastRun !== r || lastTerrain !== signature) {
        scene.map = r.map
        scene.variations = r.map.map((v, i) => ((Math.imul(i, 15485863) ^ r.seed) >>> 0) % 12)
        scene.carts = r.map.flatMap((v, i) => (v === -4 ? [[i, freight(r, i)]] : []))
        lastRun = r
        lastTerrain = signature
      }
      if (!paused) {
        shake = Math.max(0, shake - dt * 40)
        flash = Math.max(0, flash - dt * 1.45)
      }
    } else {
      lastRun = null
      lastTerrain = ''
    }
    engine.present(scene)
    changes = []
  }
  return {
    ...menuArt(session),
    fit,
    draw,
    pointerCell,
    campSpot,
    inSight,
    focusCell,
    effects,
    invalidate() {
      dirty = true
    },
    shake(n) {
      shake = n
    },
    hurt() {
      flash = 0.32
    },
  }
}

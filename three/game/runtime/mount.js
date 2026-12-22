import { connectGame } from '../../adapters/three/index.js'
import { clamp } from '../core/grid.js'
import { createRenderer } from '../render/renderer.js'
import { createAudio } from '../render/audio.js'
import { createStore } from '../storage/store.js'
import { attachBackups } from '../storage/backup.js'
import { createSession } from './session.js'
import { createReadout } from './readout.js'
import { createSimulation } from './simulation.js'
import { createActions } from './actions.js'
import { attachControls } from './input.js'

// React 管理页面与面板。此实例独占一份探险状态和一条动画循环。
// 逐帧变化留在画布里，面板切换和仪表读数才触发 React 更新。
export function mountGame(root, canvas, fileInput, publish, engine) {
  const lifetime = new AbortController()
  const { signal } = lifetime
  const store = createStore(window)
  const session = createSession(store.restore(), matchMedia('(prefers-reduced-motion: reduce)'))
  const link = connectGame()
  const renderer = createRenderer(canvas, session, engine)
  const report = (name) => link.state(name, session.state)
  const audio = createAudio(session)
  const readout = createReadout(session, renderer)
  let lowWarned = false,
    message = '',
    remaining = 0,
    dirty = true,
    version = 0
  let menuState = null,
    previousPanel = ''
  let last = performance.now(),
    sinceSave = 0

  function save(replace = false) {
    const warning = store.warning
    store.save(session.state, replace)
    if (warning !== store.warning) dirty = true
  }
  function toast(text, seconds = 2) {
    message = text
    remaining = seconds
    dirty = true
  }
  function meters() {
    dirty = true
  }
  function show(next = '') {
    if (session.panel === 'settings' && next !== 'settings') cancelRead()
    session.stop()
    session.panel = next
    if (next === 'pause') save()
    toast('', 0)
    if (!session.state.run) lowWarned = false
    renderer.invalidate()
    // 对话框打开时游戏暂停，读数刷新无须复制整张地图。
    menuState = next || !session.state.run ? structuredClone(session.state) : null
    version++
    report(next || (session.state.run ? 'explore' : 'camp'))
    if (!next) canvas.focus({ preventScroll: true })
  }
  function publishScreen() {
    dirty = false
    const meter = readout()
    if (meter?.low && !lowWarned && !session.panel) {
      audio.sound('low')
      lowWarned = true
    }
    if (meter?.arrived || (meter && meter.air > meter.need + 12)) lowWarned = false
    publish({
      version,
      panel: session.panel,
      profile: menuState,
      meter,
      steady: session.steady(),
      pending: session.pending && {
        cash: session.pending.cash,
        trips: session.pending.trips,
        best: session.pending.best,
        location: session.pending.run ? '探险中' : session.pending.receipt ? '已结算' : '在营地',
      },
      dropIndex: session.dropIndex,
      pin: session.pins[session.pinIndex],
      pinCount: session.pins.length,
      message,
      warning: store.warning,
    })
  }
  function boot() {
    const { receipt, run } = session.state
    show(receipt ? 'receipt' : run ? (run.choice ? 'gift' : 'pause') : '')
  }
  function pause() {
    session.stop()
    if (session.state.run && !session.panel) show('pause')
    audio.suspend()
  }
  function onStorage(event) {
    if (store.onStorage(event)) {
      pause()
      dirty = true
    }
  }
  function onHide() {
    pause()
    if (session.state.run) save()
  }
  const { download, cancelRead } = attachBackups(fileInput, signal, {
    isReady: () => session.panel === 'settings' && !session.state.run,
    report: toast,
    offer(data) {
      session.pending = data
      show('confirm')
    },
  })
  const context = { session, renderer, audio, meters, save, show, toast, link }
  const { update, emit } = createSimulation(context)
  const perform = createActions({ ...context, boot, emit, fileInput, download })
  function act(action) {
    link.input('action', action)
    perform(action)
  }
  attachControls({ ...context, root, canvas, signal, act, pause, onHide, onStorage, engine })

  function frame(now) {
    if (signal.aborted) return
    const dt = clamp((now - last) / 1000, 0, 0.08)
    last = now
    if (remaining > 0 && (remaining -= dt) <= 0) toast('', 0)
    if (!session.panel && session.state.run) {
      update(dt)
      sinceSave += dt
      if (sinceSave >= 1 && session.state.run) {
        save()
        sinceSave = 0
      }
    }
    renderer.draw(dt)
    if (dirty) publishScreen()
  }

  function decorate() {
    for (const node of root.querySelectorAll('canvas[data-icon]')) renderer.drawIcon(node)
    const survey = root.querySelector('#survey')
    if (survey && session.panel === 'map') renderer.drawSurvey(survey)
    if (previousPanel !== session.panel) {
      root.querySelector('[role=dialog]')?.focus({ preventScroll: true })
      previousPanel = session.panel
    }
  }

  function dispose() {
    if (signal.aborted) return
    lifetime.abort()
    engine.dispose()
    link.close()
    if (session.state.run) save()
    session.stop()
    audio.dispose()
  }

  try {
    renderer.fit()
    boot()
    engine.start(frame)
  } catch (error) {
    dispose()
    throw error
  }
  return { act, decorate, dispose }
}

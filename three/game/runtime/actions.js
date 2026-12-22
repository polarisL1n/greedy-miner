import { equip, fresh, buy, build, discard, orderAtRisk } from '../core/economy.js'
import {
  start,
  canCancelTrip,
  cancelTrip,
  settle,
  pickGift,
  blast,
  revisit,
} from '../core/expedition.js'
import { home } from '../core/grid.js'
import { surveyPins } from '../core/navigation.js'
import { relics, mount, refine, charmStats, carried } from '../core/relics.js'

import { charmLabel } from './readout.js'
export function createActions({
  session,
  renderer,
  audio,
  boot,
  emit,
  save,
  show,
  toast,
  meters,
  fileInput,
  download,
}) {
  const { sound, unlock } = audio
  const { fit } = renderer
  const touchUI = () => matchMedia('(pointer:coarse)').matches
  function finish(won) {
    if (!settle(session.state, won)) return
    emit(won ? 'win' : 'lost', home)
  }
  function act(a) {
    if (a !== 'mute') {
      unlock()
      sound('click')
    }
    if (session.panel === 'confirm' && a !== 'yes') session.pending = null
    if (session.panel === 'receipt' && ['close', 'start', 'shop', 'plans', 'relics'].includes(a)) {
      session.state.receipt = null
      save()
    }
    if (a === 'close' || a === 'resume') show()
    else if (a === 'map' && session.state.run) {
      save()
      session.pins = surveyPins(session.state)
      session.pinIndex = 0
      show('map')
    } else if (session.panel === 'map' && a === 'cyclePin' && session.pins.length) {
      session.pinIndex = (session.pinIndex + 1) % session.pins.length
      meters()
    } else if (
      session.panel === 'map' &&
      a === 'goPin' &&
      session.pins[session.pinIndex] &&
      !session.state.run.fall
    ) {
      const pin = session.pins[session.pinIndex]
      show()
      session.journey = { ...pin, steps: [...pin.steps] }
      meters()
    } else if (a === 'mapReturn' && session.panel === 'map' && session.state.run.at !== home) {
      show()
      session.follow = true
      session.target = home
    } else if (a === 'bag' && session.state.run) {
      save()
      show('bag')
    } else if (a.startsWith('drop') && session.panel === 'bag') {
      const k = +a.slice(4)
      if (orderAtRisk(session.state.run, k)) {
        session.dropIndex = k
        show('discard')
      } else if (discard(session.state.run, k)) {
        save()
        show('bag')
      }
    } else if (a.startsWith('mount') && session.panel === 'relics') {
      if (mount(session.state, +a.slice(5))) {
        save()
        sound('buy')
        show('relics')
        toast('下一趟携带' + relics[session.state.charm].name)
      }
    } else if (a.startsWith('refine') && session.panel === 'relics') {
      if (refine(session.state, +a.slice(6))) {
        save()
        sound('buy')
        show('relics')
        toast(charmLabel(charmStats(session.state)))
      }
    } else if (a.startsWith('wear') && session.panel === 'closet') {
      if (equip(session.state, +a.slice(4))) {
        save()
        sound('buy')
        show('closet')
      }
    } else if (
      [
        'book',
        'journal',
        'shop',
        'plans',
        'relics',
        'closet',
        'settings',
        'pause',
        'reset',
        'forfeit',
      ].includes(a)
    )
      show(a)
    else if (a === 'calm' || a === 'zoom') {
      if (a === 'calm') session.state.calm = !session.steady()
      else session.state.zoom = (session.state.zoom + 1) % 3
      save()
      fit()
      show(session.panel)
    } else if (a === 'mute') {
      session.state.mute = !session.state.mute
      if (session.state.mute) audio.suspend()
      if (!session.state.mute) {
        unlock()
        sound('buy')
      }
      save()
      show(session.panel)
    } else if (a === 'start' || a === 'hard' || a === 'retry') {
      if (a === 'retry') {
        if (!revisit(session.state)) return
      } else start(session.state, Math.floor(Math.random() * 4294967296), a === 'hard')
      renderer.effects.reset()
      session.invalidateTrail()
      session.resumeRoute = false
      save()
      show()
    } else if (a.startsWith('build')) {
      if (build(session.state, +a.slice(5))) {
        sound('win')
        save()
        show('plans')
        toast('设施建成 · 下趟启用')
      }
    } else if (a === 'blast' && session.state.run && !session.panel) {
      const before = carried(session.state.run),
        found = session.state.run.finds
      if (blast(session.state.run, emit)) {
        session.stop()
        renderer.shake(10)
        sound('fall')
        sound('ore')
        session.invalidateTrail()
        save()
        show()
        toast(
          (session.state.run.finds !== found ? '爆破找到遗珍 · 注意落石！' : '爆破 · ') +
            '+' +
            (carried(session.state.run) - before) +
            ' 金 · 余 ' +
            session.state.run.charges +
            ' 次',
        )
      } else toast('站稳后对两格内岩壁使用 · 需 1 秒氧气')
    } else if (a.startsWith('buy')) {
      if (buy(session.state, +a.slice(3))) {
        sound('buy')
        save()
        show('shop')
        toast('升级成功 · 下一趟生效')
      }
    } else if (a.startsWith('gift')) {
      if (pickGift(session.state.run, +a.slice(4))) {
        sound('buy')
        save()
        show()
        if (session.resumeRoute) {
          session.resumeRoute = false
          session.follow = true
          session.target = home
          meters()
        }
      }
    } else if ((a === 'return' || a === 'route') && session.state.run && !session.panel) {
      if (a === 'route' && session.state.run.at === home) {
        toast(
          canCancelTrip(session.state.run)
            ? '已在木梯 · 随时出发'
            : touchUI()
              ? '已在木梯 · 点撤离'
              : '已在木梯 · 按 E 撤离',
        )
        return
      }
      if (session.state.run.at === home) {
        if (cancelTrip(session.state)) {
          save()
          show()
        } else finish(true)
      } else if (session.follow) session.stop()
      else {
        session.stop()
        session.follow = true
        session.target = home
      }
    } else if (a === 'yes') {
      if (session.panel === 'forfeit') finish(false)
      else if (session.panel === 'discard') {
        discard(session.state.run, session.dropIndex)
        session.dropIndex = -1
        save()
        show('bag')
      } else if (session.panel === 'confirm' || session.panel === 'reset') {
        session.state = session.panel === 'confirm' ? session.pending : fresh()
        session.pending = null
        session.resumeRoute = false
        session.invalidateTrail()
        renderer.effects.reset()
        if (session.state.mute) audio.suspend()
        save(true)
        fit()
        boot()
      }
    } else if (a === 'export') {
      download(session.state)
    } else if (a === 'import') fileInput.click()
  }

  return act
}

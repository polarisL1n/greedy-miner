import { owns } from '../core/catalog.js'
import { W, home } from '../core/grid.js'

export function attachControls({
  engine,
  link,
  root,
  canvas,
  session,
  renderer,
  audio,
  signal,
  act,
  toast,
  meters,
  pause,
  onStorage,
  onHide,
}) {
  const { unlock } = audio
  const { campSpot, inSight, pointerCell, fit } = renderer
  const listen = (node, type, listener) => node.addEventListener(type, listener, { signal })
  listen(window, 'blur', pause)
  listen(document, 'visibilitychange', () => {
    if (document.hidden) pause()
  })
  listen(window, 'pagehide', onHide)
  listen(window, 'storage', onStorage)
  listen(window, 'resize', () => {
    if (session.preview || session.padContact) session.stop()
    fit()
  })
  const directions = {
    KeyW: -W,
    ArrowUp: -W,
    KeyA: -1,
    ArrowLeft: -1,
    KeyS: W,
    ArrowDown: W,
    KeyD: 1,
    ArrowRight: 1,
  }
  function steer(d) {
    link.input('steer', d)
    session.journey = null
    session.target = -1
    session.follow = false
    session.hover = -1
    session.buffered = d
    if (!session.keys.includes(d)) session.keys.push(d)
  }
  function keyDown(e) {
    if (
      !e.repeat &&
      Object.keys(directions)
        .concat([
          'Space',
          'Enter',
          'KeyR',
          'KeyE',
          'KeyP',
          'KeyM',
          'KeyF',
          'KeyB',
          'KeyG',
          'KeyQ',
          'Escape',
          'Digit1',
          'Digit2',
          'Digit3',
        ])
        .includes(e.code)
    )
      link.input('key', e.code)
    if (
      document.activeElement?.matches('button:focus-visible,summary:focus-visible') &&
      ['Space', 'Enter'].includes(e.code) &&
      (!session.state.run || session.panel)
    )
      return
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (e.repeat && session.panel && ['Enter', 'Space'].includes(e.code)) {
      e.preventDefault()
      return
    }
    if (session.panel && e.code === 'Enter' && document.activeElement?.matches('.box')) {
      e.preventDefault()
      if (session.panel === 'pause' || session.panel === 'map' || session.panel === 'bag') act('resume')
      else if (session.panel === 'receipt') act('close')
      return
    }
    if (e.code === 'Escape') {
      if (e.repeat) return
      if (!session.panel) act(session.state.run ? 'pause' : 'settings')
      else if (session.panel === 'pause' || session.panel === 'bag' || session.panel === 'map')
        act('resume')
      else if (session.panel === 'forfeit') act('pause')
      else if (session.panel === 'discard') act('bag')
      else if (session.panel !== 'gift') act('close')
      return
    }
    if (session.panel === 'map' && e.code === 'KeyM' && !e.repeat) {
      act('resume')
      return
    }
    if (session.panel === 'bag' && e.code === 'KeyB' && !e.repeat) {
      act('resume')
      return
    }
    if (session.panel) {
      if (e.repeat) return
      if (session.panel === 'map' && e.code === 'KeyQ') act('cyclePin')
      if (session.panel === 'map' && e.code === 'KeyG') act('goPin')
      if (e.code === 'KeyP' && session.panel === 'pause') act('resume')
      if (session.panel === 'gift' && /^Digit[1-3]$/.test(e.code))
        act('gift' + (Number(e.code.at(-1)) - 1))
      if (session.panel === 'forfeit' && e.code === 'KeyN') act('pause')
      return
    }
    if (e.code === 'Enter' && !session.state.run) {
      e.preventDefault()
      if (!e.repeat) act('start')
      return
    }
    if (!session.state.run) return
    const d = directions[e.code]
    if (d || ['Space', 'KeyR', 'KeyE', 'KeyP', 'KeyF', 'KeyB', 'KeyM'].includes(e.code)) {
      e.preventDefault()
      if (e.repeat) return
      unlock()
      if (e.code === 'KeyM') act('map')
      else if (e.code === 'KeyB') act('bag')
      else if (d) steer(d)
      else if (e.code === 'Space') {
        session.journey = null
        session.target = -1
        session.follow = false
        session.mining = true
        session.buffered = 99
      } else if (e.code === 'KeyF') {
        if (session.state.run.charges) act('blast')
        else toast(owns(session.state.built, 0) ? '本趟的爆破已用完' : '在营地建造爆破台即可使用')
      } else if (e.code === 'KeyP') act('pause')
      else if (e.code === 'KeyR') act('route')
      else if (e.code === 'KeyE' && session.state.run.at === home) act('return')
    }
  }
  function keyUp(e) {
    if (directions[e.code] || e.code === 'Space') link.input('release', e.code)
    session.keys = session.keys.filter((d) => d !== directions[e.code])
    if (e.code === 'Space') session.mining = false
  }
  function pointerMove(e) {
    if (e.pointerType !== 'mouse' || session.panel) return
    if (!session.state.run) {
      canvas.style.cursor = campSpot(e) ? 'pointer' : 'default'
    } else {
      session.hover = pointerCell(e)
      canvas.style.cursor =
        session.hover >= 0 &&
        session.state.run.map[session.hover] !== 10 &&
        inSight(session.state.run, session.hover)
          ? 'pointer'
          : 'default'
    }
  }
  listen(canvas, 'pointerleave', () => {
    session.hover = -1
  })
  // Press and release on a world cell. Holding previews its value without
  // sending the miner there. Sliding away cancels the selection.

  function pointerDown(e) {
    if (e.button !== 0 || session.panel || !e.isPrimary) return
    if (!session.state.run) {
      const action = campSpot(e)
      if (action) act(action)
      return
    }
    unlock()
    session.stop()
    const i = pointerCell(e)
    if (i < 0 || session.state.run.map[i] === 10) {
      toast('这里是坚硬的基岩')
      return
    }
    if (!inSight(session.state.run, i)) {
      toast('矿灯照不到那里，先走近一些')
      return
    }
    if (!engine.attach) canvas.setPointerCapture(e.pointerId)
    session.preview = { i, id: e.pointerId, x: e.clientX, y: e.clientY, run: session.state.run }
    session.hover = i
    meters()
  }
  function pointerUp(e) {
    if (!session.preview || e.pointerId !== session.preview.id) return
    const p = session.preview
    session.hover = -1
    session.preview = null
    if (
      !session.panel &&
      session.state.run &&
      p.run === session.state.run &&
      Math.hypot(p.x - e.clientX, p.y - e.clientY) < 23
    ) {
      session.target = p.i
      link.input('cell', p.i)
    }
  }
  listen(canvas, 'pointercancel', () => {
    session.preview = null
    session.hover = -1
  })

  // 场景输入由当前引擎接收。对话框和方向盘始终属于页面。
  if (engine.attach) {
    engine.attach({
      key(code, pressed, repeat) {
        if (document.activeElement !== canvas || !code) return
        const keyEvent = { code, repeat, preventDefault() {} }
        if (pressed) keyDown(keyEvent)
        else keyUp(keyEvent)
      },
      point(kind, clientX, clientY, pointerId, touch) {
        const event = {
          clientX,
          clientY,
          pointerId,
          button: 0,
          isPrimary: true,
          pointerType: touch ? 'touch' : 'mouse',
        }
        if (kind === 'down') pointerDown(event)
        else if (kind === 'up') pointerUp(event)
        else if (kind === 'move') pointerMove(event)
        else {
          session.preview = null
          session.hover = -1
        }
      },
    })
    listen(document, 'keydown', (e) => {
      if (e.target !== canvas) keyDown(e)
    })
    listen(document, 'keyup', (e) => {
      if (e.target !== canvas) keyUp(e)
    })
  } else {
    listen(document, 'keydown', keyDown)
    listen(document, 'keyup', keyUp)
    listen(canvas, 'pointermove', pointerMove)
    listen(canvas, 'pointerdown', pointerDown)
    listen(canvas, 'pointerup', pointerUp)
  }
  function shiftPad(next) {
    if (!session.padContact || session.padContact.d === next) return
    const { d, box } = session.padContact
    session.keys = session.keys.filter((k) => k !== d)
    box.querySelector('[data-dir="' + d + '"]')?.classList.remove('pressed')
    session.padContact.d = next
    if (d) link.input('release', d)
    if (next) {
      steer(next)
      box.querySelector('[data-dir="' + next + '"]')?.classList.add('pressed')
    }
  }
  listen(root, 'pointermove', (e) => {
    if (session.panel || !session.padContact || e.pointerId !== session.padContact.id) return
    const box = session.padContact.box.getBoundingClientRect()
    const dx = e.clientX - box.left - box.width / 2,
      dy = e.clientY - box.top - box.height / 2
    const d =
      Math.max(Math.abs(dx), Math.abs(dy)) < 13
        ? 0
        : Math.abs(dx) > Math.abs(dy)
          ? Math.sign(dx)
          : Math.sign(dy) * W
    shiftPad(d)
  })
  listen(root, 'pointerdown', (e) => {
    const b = e.target.closest('button')
    if (b && b.dataset.act !== 'mute' && !session.state.mute) unlock()
    if (!b || session.panel || !session.state.run) return
    if (b.dataset.dir || b.dataset.act === 'dig') {
      b.setPointerCapture(e.pointerId)
      unlock()
      if (b.dataset.dir) {
        if (session.padContact) shiftPad(0)
        session.padContact = { id: e.pointerId, box: b.closest('.pad'), d: 0 }
        shiftPad(+b.dataset.dir)
      } else {
        link.input('action', 'dig')
        session.journey = null
        session.target = -1
        session.follow = false
        session.mining = true
        session.buffered = 99
      }
    }
  })
  for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'])
    listen(root, evt, (e) => {
      const b = e.target.closest?.('button')
      if (session.padContact && session.padContact.id === e.pointerId) {
        shiftPad(0)
        session.padContact = null
      }
      if (b?.dataset.act === 'dig' && session.mining) {
        link.input('release', 'dig')
        session.mining = false
      }
    })
}

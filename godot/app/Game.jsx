'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { mountGame } from '../game/runtime/mount.js'
import { CampHUD, MineHUD } from './ui/Hud.jsx'
import { Dialog } from './ui/Dialog.jsx'

export default function Game() {
  const root = useRef(null),
    canvas = useRef(null),
    file = useRef(null)
  const instance = useRef(null)
  const [view, setView] = useState(null)

  const [problem, report] = useState('')
  const [loading, progress] = useState('正在准备矿车…')
  useEffect(() => {
    const life = new AbortController()
    // 第一次严格模式挂载会立即清理。把异步引擎启动留给仍存活的实例。
    Promise.resolve()
      .then(async () => {
        if (life.signal.aborted) return
        const { openWorld } = await import('../game/render/world.js')
        if (life.signal.aborted) return
        const engine = await openWorld(canvas.current, life.signal, progress)
        if (life.signal.aborted) {
          engine?.dispose()
          return
        }
        try {
          instance.current = mountGame(root.current, canvas.current, file.current, setView, engine)
        } catch (err) {
          engine.dispose()
          throw err
        }
      })
      .catch((err) => {
        if (!life.signal.aborted) {
          console.error(err)
          report(
            err.message === 'WebGL 2 或 WebAssembly 不可用'
              ? '需要支持 WebGL 2 和 WebAssembly 的浏览器，请检查硬件加速设置。'
              : '矿洞加载失败，请检查游戏文件是否完整，然后刷新重试。',
          )
        }
      })
    return () => {
      life.abort()
      instance.current?.dispose()
      instance.current = null
    }
  }, [])
  useLayoutEffect(() => {
    instance.current?.decorate()
  }, [view?.version, view?.pin])

  function click(event) {
    const button = event.target.closest('button[data-act]')
    if (!button || button.disabled) return
    const action = button.dataset.act
    if (action !== 'dig' && action !== 'hold') instance.current?.act(action)
  }

  return (
    <div ref={root} onClick={click}>
      <canvas tabIndex={-1} id="scene" ref={canvas} aria-label="贪婪矿工的灯火营地与矿洞" />
      <main id="hud" inert={!!view?.panel}>
        {view ? (
          view.meter ? (
            <MineHUD meter={view.meter} />
          ) : (
            <CampHUD s={view.profile} />
          )
        ) : (
          <div className="loading" role="status">
            {problem || loading}
          </div>
        )}
      </main>
      <div id="toast" role="status">
        {view?.message}
      </div>
      <div id="warning" role="alert">
        {view?.warning}
      </div>
      <section id="overlay">{view?.panel && <Dialog key={view.panel} view={view} />}</section>
      <input ref={file} id="import" type="file" accept=".json,application/json" hidden />
      <noscript>请启用 JavaScript 开始探险。</noscript>
    </div>
  )
}

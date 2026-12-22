let script
let previous = Promise.resolve()

function loadRuntime() {
  if (!script)
    script = new Promise((resolve, reject) => {
      const node = document.createElement('script')
      node.src = '/godot/miner.js'
      node.async = true
      node.onload = resolve
      node.onerror = () => {
        node.remove()
        script = undefined
        reject(new Error('无法读取 Godot Web 引擎'))
      }
      document.head.appendChild(node)
    })
  return script
}

// 先让引擎取完模块，再启动场景。慢速读取期间显示进度，避免计入初始化耗时。
// 只读同一响应的分流，原始字节交给 Engine.startGame 使用。
async function prepareModule(signal, progress) {
  const source = await window.Engine.load('/godot/miner')
  if (!source.body) throw new Error('引擎文件为空')
  const reader = source.clone().body.getReader()
  const size = source.headers.has('content-encoding') ? 0 : Number(source.headers.get('content-length'))
  const magic = [0, 97, 115, 109]
  let loaded = 0,
    shown = -1
  try {
    while (!signal.aborted) {
      const { done, value } = await reader.read()
      if (done) break
      for (let i = 0; i < value.length && loaded + i < magic.length; i++) {
        if (value[i] !== magic[loaded + i]) throw new Error('引擎文件格式不正确')
      }
      loaded += value.length
      const mark = size ? Math.min(99, Math.floor((loaded * 100) / size)) : Math.floor(loaded / 1048576)
      if (mark !== shown) {
        shown = mark
        progress('正在装载矿车 · ' + mark + (size ? '%' : ' MB'))
      }
    }
    if (signal.aborted) return
    if (loaded < 8 || (size && loaded !== size)) throw new Error('引擎文件不完整')
    progress('正在点亮矿灯…')
  } finally {
    reader.releaseLock()
  }
}

// 同一文档内一次只挂载一个 Godot 主循环。重新打开时等待前一个实例释放。
export async function openWorld(canvas, signal, progress) {
  await previous
  if (signal.aborted) return
  await loadRuntime()
  if (signal.aborted) return
  if (typeof WebAssembly === 'undefined' || !window.Engine.isWebGLAvailable(2)) {
    throw new Error('WebGL 2 或 WebAssembly 不可用')
  }
  const engine = new window.Engine({
    executable: '/godot/miner',
    canvas,
    canvasResizePolicy: 0,
    focusCanvasOnStart: true,
  })
  let frame,
    controls,
    packet = '',
    stopped = false,
    started = false,
    quit = false
  let release
  previous = new Promise((resolve) => {
    release = resolve
  })
  const host = {
    advance() {
      if (stopped || !frame) return ''
      frame(performance.now())
      const current = packet
      packet = ''
      return current
    },
    key(code, pressed, repeat) {
      if (!stopped) controls?.key(code, pressed, repeat)
    },
    point(kind, x, y, index, touch) {
      if (!stopped) controls?.point(kind, x * innerWidth, y * innerHeight, index, touch)
    },
  }
  window.LanternMine = host
  function finish() {
    if (window.LanternMine === host) delete window.LanternMine
    release()
  }
  function dispose() {
    stopped = true
    frame = controls = null
    if (started && !quit) {
      quit = true
      engine.requestQuit()
    }
  }
  signal.addEventListener('abort', dispose, { once: true })
  try {
    canvas.width = 480
    canvas.height = 264
    await prepareModule(signal, progress)
    if (stopped) {
      window.Engine.unload()
      finish()
      return
    }
    await engine.startGame({
      canvas,
      executable: '/godot/miner',
      mainPack: '/godot/miner.pck',
      canvasResizePolicy: 0,
      onExit: finish,
    })
    started = true
    if (stopped) {
      dispose()
      return
    }
  } catch (error) {
    window.Engine.unload()
    finish()
    throw error
  }
  return {
    attach(input) {
      controls = input
    },
    start(step) {
      frame = step
    },
    present(scene) {
      packet = JSON.stringify(scene)
    },
    resize(width, height) {
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
    },
    dispose,
  }
}

// 适配器只接收不可变的命令与状态摘要，不持有游戏对象或存档。
export function createLink(engine, open, settings) {
  let seq = 0,
    port
  try {
    if (settings?.enabled) port = open?.(settings)
  } catch {
    port = null
  }
  function close() {
    const current = port
    port = null
    try {
      current?.close?.()
    } catch {}
  }
  function send(type, name, payload) {
    if (!port) return
    const message = Object.freeze({
      v: 1,
      engine,
      seq: ++seq,
      type,
      name,
      payload: Object.freeze(payload),
    })
    try {
      const result = port.send(message)
      result?.catch?.(close)
    } catch {
      close()
    }
  }
  function input(name, value) {
    send('input', name, { value })
  }
  function state(name, s) {
    const r = s.run
    const record = r ?? s.receipt
    send('state', name, {
      trip: s.trips,
      seed: r?.seed ?? null,
      cell: r?.at ?? null,
      cargo: record?.bag.reduce((count, n) => count + n, 0) ?? 0,
      depth: record?.best ?? 0,
      finds: record?.finds ?? 0,
      challenge: record?.hard ?? false,
      oxygen: r ? Math.ceil(r.air) : 0,
      coins: s.cash,
      paid: s.receipt?.pay ?? 0,
      won: s.receipt?.won ?? null,
      capacity: r?.cap ?? 0,
      power: r?.power ?? 0,
    })
  }
  return { input, state, close }
}

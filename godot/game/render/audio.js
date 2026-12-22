export function createAudio(session) {
  let audio
  function unlock() {
    if (session.state.mute) return
    try {
      if (!audio) {
        try {
          audio = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' })
        } catch {
          audio = new AudioContext()
        }
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {})
    } catch {}
  }
  function tone(f, to, d = 0.12, v = 0.05, type = 'sine', delay = 0) {
    if (!audio || session.state.mute || audio.state !== 'running') return
    const o = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime + delay
    o.type = type
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(to, t + d)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(v, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    o.connect(g)
    g.connect(audio.destination)
    o.start(t)
    o.stop(t + d + 0.02)
  }
  function sound(event) {
    switch (event) {
      case 'click':
        tone(520, 680, 0.08)
        break
      case 'walk':
        tone(130, 64, 0.07, 0.027, 'triangle')
        break
      case 'low':
        tone(660, 500, 0.19, 0.035, 'sine')
        tone(495, 370, 0.27, 0.04, 'sine', 0.21)
        break
      case 'warn':
        tone(370, 220, 0.24, 0.06, 'triangle')
        tone(370, 220, 0.24, 0.06, 'triangle', 0.3)
        break
      case 'hit':
      case 'rock':
      case 'ore':
        tone(192, 45, 0.15, 0.12, 'triangle')
        tone(1230, 780, 0.09, 0.03, 'square')
        if (event === 'ore') {
          tone(880, 880, 0.22, 0.065, 'sine', 0.05)
          tone(1320, 1320, 0.31, 0.04, 'sine', 0.14)
        }
        break
      case 'hurt':
      case 'fall':
        tone(145, 20, 0.48, 0.08, 'sawtooth')
        break
      case 'lost':
      case 'win':
      case 'buy':
        const notes =
          event === 'lost' ? [392, 330, 233, 196] : event === 'buy' ? [523, 784] : [523, 659, 784, 1047]
        notes.forEach((f, i) => tone(f, f, 0.35, 0.08, 'triangle', i * 0.11))
    }
  }

  function suspend() {
    if (audio?.state === 'running') audio.suspend().catch(() => {})
  }
  function dispose() {
    const current = audio
    audio = null
    if (current && current.state !== 'closed') current.close().catch(() => {})
  }
  return { unlock, sound, suspend, dispose }
}

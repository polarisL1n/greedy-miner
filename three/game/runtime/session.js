import { W, home, route } from '../core/grid.js'

export function createSession(state, motionPreference) {
  let trail = [],
    trailAt = -1,
    trailRun = null
  function returnPath(r) {
    if (r !== trailRun || trailAt !== r.at) {
      trailRun = r
      trailAt = r.at
      trail = route(r, home)
    }
    return trail
  }

  const session = {
    state,
    panel: '',
    pending: null,
    dropIndex: -1,
    resumeRoute: false,
    pins: [],
    pinIndex: 0,
    target: -1,
    hover: -1,
    guided: -1,
    follow: false,
    journey: null,
    preview: null,
    padContact: null,
    keys: [],
    buffered: 0,
    mining: false,
    steady: () => session.state.calm ?? motionPreference.matches,
    firstVein: () => home + W - 2,
    learning: (r) => !session.state.wins && !session.state.cores && !r.begun,
    returnPath,
    invalidateTrail() {
      trailAt = -1
      trailRun = null
      trail = []
    },
    stop() {
      const contact = session.padContact
      if (contact) contact.box.querySelector('.pressed')?.classList.remove('pressed')
      session.padContact = null
      session.guided = session.hover = session.target = -1
      session.preview = session.journey = null
      session.mining = session.follow = false
      session.keys = []
      session.buffered = 0
    },
  }
  return session
}

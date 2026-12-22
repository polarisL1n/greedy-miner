import { createLink } from '../link.js'
import { settings } from './config.js'
import { openLocal } from './local.js'

export function connectGame() {
  return createLink('three', openLocal, settings)
}

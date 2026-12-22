import { fresh } from '../core/economy.js'

import { validate } from './profile.js'
export const KEY = 'greedy-miner.godot.1'

// 每次挂载只跟踪自己上一次读写的内容。发现另一页已经更新时，停止自动覆盖。
export function createStore(host) {
  let warning = '',
    saved = null,
    blocked = false
  function restore() {
    let raw
    try {
      raw = host.localStorage.getItem(KEY)
      saved = raw
    } catch {
      blocked = true
      warning = '存储不可用，本次进度仅在当前页面保留'
      return fresh()
    }
    if (raw === null) return fresh()
    try {
      const obj = JSON.parse(raw)
      if (validate(obj)) return obj
    } catch {}
    blocked = true
    warning = '存档异常，已启用临时进度，旧档未覆盖'
    return fresh()
  }
  function changed() {
    blocked = true
    warning = '另一页面已改动存档，本页停止写入，请先导出或刷新'
  }
  function save(state, replace = false) {
    if (blocked && !replace) return false
    try {
      if (!replace && host.localStorage.getItem(KEY) !== saved) {
        changed()
        return false
      }
      const data = JSON.stringify(state)
      if (data !== saved || replace) host.localStorage.setItem(KEY, data)
      saved = data
      blocked = false
      warning = ''
      return true
    } catch {
      warning = '无法自动存档，请在离开前导出备份'
      return false
    }
  }
  function onStorage(event) {
    if (event.key !== KEY && event.key !== null) return false
    try {
      if (host.localStorage.getItem(KEY) === saved) return false
    } catch {}
    changed()
    return true
  }
  return {
    restore,
    save,
    onStorage,
    get warning() {
      return warning
    },
  }
}

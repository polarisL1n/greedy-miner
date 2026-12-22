import { validate } from './profile.js'

// 只在玩家确认后才会写入进度。离开设置或卸载页面会作废未完成的读取。
export function attachBackups(input, signal, { isReady, offer, report }) {
  const downloads = new Map()
  function revoke(url) {
    URL.revokeObjectURL(url)
    clearTimeout(downloads.get(url))
    downloads.delete(url)
  }
  signal.addEventListener(
    'abort',
    () => {
      for (const url of downloads.keys()) revoke(url)
    },
    { once: true },
  )

  let request = 0
  input.addEventListener(
    'change',
    async () => {
      const file = input.files?.[0]
      input.value = ''
      if (!file || !isReady()) return
      const id = ++request
      const active = () => !signal.aborted && request === id && isReady()
      try {
        if (file.size > 120000) throw new Error()
        const data = JSON.parse(await file.text())
        if (!active()) return
        if (!validate(data)) throw new Error()
        offer(data)
      } catch {
        if (active()) report('备份无效，当前进度未改变')
      }
    },
    { signal },
  )

  function download(state) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }))
    downloads.set(
      url,
      setTimeout(() => revoke(url), 30000),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = '贪婪矿工-three-' + Date.now() + '.json'
    // 先将下载链接放进文档。延迟释放 URL，让浏览器有时间接收文件。
    a.hidden = true
    document.body.append(a)
    try {
      a.click()
    } finally {
      a.remove()
    }
  }
  return {
    download,
    cancelRead() {
      request++
    },
  }
}

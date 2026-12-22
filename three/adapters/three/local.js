// 场景事件交给同页面板或本地观察器。
export function openLocal({ channel }) {
  return {
    send(message) {
      window.dispatchEvent(new CustomEvent(channel, { detail: message }))
    },
  }
}

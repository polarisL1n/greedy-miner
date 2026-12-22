// 经过 JSON 往返，保持脚本桥两端的数据都是可序列化的值。
export function openLocal({ channel }) {
  return {
    send(message) {
      const packet = JSON.parse(JSON.stringify(message))
      window.dispatchEvent(new CustomEvent(channel, { detail: packet }))
    },
  }
}

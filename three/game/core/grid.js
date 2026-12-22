// Room geometry and economy. Cells are indices, positive values are walls.
const W = 31,
  H = 69,
  N = W * H,
  home = W * 2 + 15
const X = (i) => i % W,
  Y = (i) => Math.floor(i / W)
const near = (i) => [i - W, i + 1, i + W, i - 1].filter((j) => j >= 0 && j < N && dist(i, j) === 1)
const dist = (a, b) => Math.abs(X(a) - X(b)) + Math.abs(Y(a) - Y(b))
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
const depth = (i) => Math.max(0, (Y(i) - 2) * 2)
const layer = (i) => Math.min(3, Math.floor(depth(i) / 32))
function rng(seed) {
  let a = seed | 0
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) | 0
    return (a >>> 0) / 4294967296
  }
}
// Breadth-first routes only step onto open ground. A wall destination targets its nearest open face.
function route(r, to, lit = null) {
  if (to < 0 || to >= N || r.map[to] === 10) return null
  const start = r.at,
    todo = [start],
    prev = new Int16Array(N).fill(-1)
  prev[start] = start
  for (let h = 0; h < todo.length; h++) {
    let i = todo[h]
    if (i === to || (r.map[to] > 0 && dist(i, to) === 1)) {
      const steps = []
      while (i !== start) {
        steps.push(i)
        i = prev[i]
      }
      return steps.reverse()
    }
    for (const j of near(i))
      if (prev[j] === -1 && r.map[j] <= 0 && (!lit || lit[j])) {
        todo.push(j)
        prev[j] = i
      }
  }
  return null
}

export { W, H, N, home, X, Y, near, dist, clamp, depth, layer, rng, route }

import { W, H, N, home, X, near, clamp, layer, rng } from './grid.js'
import { plans } from './catalog.js'
import { markSeams } from './relics.js'

function cave(seed, seams = []) {
  const rand = rng(seed),
    int = (n) => Math.floor(rand() * n)
  const map = Array(N).fill(10),
    path = []
  const open = (x, y) => {
    if (x > 0 && x < W - 1 && y > 0 && y < H - 1) map[y * W + x] = 0
  }
  let x = 15
  for (let y = 2; y < H - 1; y++) {
    if (y > 6 && rand() < 0.45) x = clamp(x + int(3) - 1, 7, W - 8)
    path[y] = y * W + x
    const l = int(3),
      r = int(3)
    for (let j = -1 - l; j <= 1 + r; j++) open(x + j, y)
    if (y % 4 === 0) {
      const sign = rand() < 0.5 ? 1 : -1,
        steps = 4 + int(10)
      let ax = x,
        ay = y
      for (let t = 0; t < steps; t++) {
        ax = clamp(ax + sign, 2, W - 3)
        open(ax, ay)
        ay = clamp(ay + int(3) - 1, 3, H - 3)
        open(ax, ay)
        open(ax, ay + 1)
      }
      for (let j = -2; j <= 2; j++)
        for (let k = -2; k <= 2; k++) if (j * j + k * k < 6) open(ax + j, ay + k)
    }
  }
  // Caves widen into a fungal basin, split around basalt ribs and end in
  // three connected crystal vaults. The original spine is never removed.
  const terrain = rng(seed ^ 0x1943f41)
  const side = terrain() > 0.5 ? 1 : -1
  const ellipse = (cx, cy, rx, ry) => {
    for (let dy = -ry; dy <= ry; dy++)
      for (let dx = -rx; dx <= rx; dx++)
        if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1) open(cx + dx, cy + dy)
  }
  for (const j of [20, 27, 31]) {
    const d = j === 27 ? side : -side
    ellipse(X(path[j]) + 3 * d, j, 4 + Math.floor(terrain() * 3), 3)
  }
  for (let j = 36; j <= 47; j++) {
    const a = X(path[36]) + side * (5 + Math.round(Math.sin(j * 0.8)))
    open(a, j)
    open(a + side, j)
    open(a + side * 2, j)
    if (j === 36 || j === 41 || j === 47) {
      for (let u = Math.min(a, X(path[j])); u <= Math.max(a, X(path[j])); u++) open(u, j)
    }
  }
  for (const j of [54, 60, 65]) {
    const d = j === 60 ? -side : side
    const a = X(path[j])
    for (let k = 0; k < 7; k++) open(a + d * k, j)
    ellipse(a + d * 6, j, 3, 3)
  }
  for (let i = W; i < N - W; i++) {
    if (!X(i) || X(i) === W - 1 || map[i] === 0) continue
    const z = layer(i),
      exposed = near(i).some((j) => !map[j])
    let ore = 2 * z + (rand() < 0.3 ? 1 : 0)
    if (rand() < 0.26) ore = clamp(ore + (rand() < 0.7 ? -1 : 1), 0, 7)
    map[i] = rand() < (exposed ? 0.33 : 0.12) ? 2 + ore : 1
  }
  for (let j = -2; j <= 2; j++) map[home + j] = 0
  map[home + W - 1] = 0
  map[home + W] = 0
  map[home + W + 1] = 0
  map[home + W - 2] = 2
  map[home + W + 2] = 3
  map[home - 3] = 2
  map[home + 3] = 2
  map[home - W] = 10
  for (const y of [11, 28, 45, 60]) map[path[y]] = -1
  for (const y of [18, 35, 52]) map[path[y]] = -2
  map[path[66] + 1] = 9
  // Each lens is on a short, guaranteed spur off the main gallery.
  for (const [, metres] of plans) {
    const p = path[2 + metres / 2],
      side = rand() < 0.5 ? -1 : 1
    for (let j = 1; j <= 3; j++) map[p + side * j] = 0
    map[p + 4 * side] = -3
  }
  // One abandoned freight cart in each lower layer. Place a traversable rail
  // across the main gallery so a hurried trip can still salvage a rock sample.
  for (const y of [23, 39, 55]) {
    const centre = path[y]
    for (let j = -2; j <= 2; j++) map[centre + j] = 0
    map[centre] = -4
  }
  // Optional rich pockets reward leaving the shortest route.
  const vein = rng(seed ^ 0x8819075)
  for (const row of [8, 27, 43, 61]) {
    const tier = layer(path[row]),
      dir = vein() < 0.5 ? -1 : 1
    const deposit = 3 + tier * 2
    let exposed = 0
    for (let j = 0; j < 5; j++) {
      const b = row + (j % 3) - 1
      for (let n = 4; n <= 10; n++) {
        const a = X(path[b]) + dir * (n + (j > 2 ? 2 : 0))
        if (a <= 0 || a >= W - 1) break
        const i = b * W + a
        if (map[i] > 0 && map[i] < 10 && near(i).some((h) => map[h] <= 0)) {
          map[i] = Math.min(9, deposit - (exposed % 2 === 1 ? 1 : 0))
          exposed++
          break
        }
      }
    }
  }
  // Fill disconnected pockets so every visible floor can be visited on foot.
  const reachable = new Uint8Array(N),
    queue = [home]
  reachable[home] = 1
  for (let j = 0; j < queue.length; j++)
    for (const k of near(queue[j])) {
      if (!reachable[k] && map[k] <= 0) {
        reachable[k] = 1
        queue.push(k)
      }
    }
  for (let j = 0; j < N; j++) if (!reachable[j] && map[j] === 0) map[j] = 1
  markSeams(map, path, seed, seams)
  return map
}

export { cave }

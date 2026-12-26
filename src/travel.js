// Grid centres are 10 m apart. Inset the 4 m deck by the post and the player's radius.
export const STEP = 10
export const LIMIT = 1.52
export function point(level, index) {
  return {x: (index % level.size) * STEP, z: Math.floor(index / level.size) * STEP}
}
export function passable({size, cells}, x, z) {
  const i = Math.round(x / STEP), j = Math.round(z / STEP)
  if (i < 0 || j < 0 || i >= size || j >= size) return false
  const mask = cells[j * size + i], dx = x - i * STEP, dz = z - j * STEP
  const col = Math.abs(dx) <= LIMIT, row = Math.abs(dz) <= LIMIT
  return !!((col && row) || (col && (mask & (dz < 0 ? 1 : 4))) ||
    (row && (mask & (dx < 0 ? 8 : 2))))
}

// Separate axes to slide along rails. Bounding each substep prevents skipping corners.
export function move(level, player, dx, dz) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08))
  const {x, z} = player
  for (let i = 0; i < n; i++) {
    if (passable(level, player.x + dx / n, player.z)) player.x += dx / n
    if (passable(level, player.x, player.z + dz / n)) player.z += dz / n
  }
  return Math.hypot(player.x - x, player.z - z)
}
export function pickups(level, random = Math.random) {
  const coins = []
  const start = point(level, level.start)
  for (const d of [4.15, 8.3, 13.5]) coins.push({x:start.x, z:start.z - d,offset:[-.35,.36,.05][coins.length]})
  level.cells.forEach((mask, i) => {
    const {x, z} = point(level, i)
    if (i !== level.start && i !== level.goal && i !== level.start - level.size &&
        (!(mask & (mask - 1)) || random() < .32)) coins.push({x,z})
    for (const dir of [2,4]) {
      if (!(mask & dir) || random() > .45) continue
      if (dir === 4 && x === start.x && z >= start.z - 20) continue
      const d = 3.5 + random() * 3
      coins.push({x:x+(dir===2?d:0),z:z+(dir===4?d:0)})
    }
  })
  return coins
}

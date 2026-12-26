import test from 'node:test'
import assert from 'node:assert/strict'
import { levels } from '../src/mazes.js'
import { LIMIT, STEP, move, passable, pickups, point } from '../src/travel.js'

const directions = [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]]
function close(got, expected) {
  assert.ok(Math.abs(got - expected) < 1e-6, `expected ${expected}, got ${got}`)
}

for (const level of levels) {
  test(`${level.name} • every road is traversable both ways, every closed edge stops a full stride`, () => {
    level.cells.forEach((mask, index) => {
      const {x,z} = point(level, index)
      for (const [bit, dx, dz] of directions) {
        const player = {x,z}
        const distance = move(level, player, dx*STEP, dz*STEP)
        assert.ok(passable(level, player.x, player.z))
        if (!(mask & bit)) {
          assert.ok(distance <= LIMIT + 1e-6 && distance > LIMIT - .081)
          assert.equal(passable(level, x + dx*(LIMIT+.01), z + dz*(LIMIT+.01)), false)
          continue
        }
        close(distance, STEP)
        close(player.x, x + dx*STEP)
        close(player.z, z + dz*STEP)
        // Test rail boundaries, including the seam between neighboring cells.
        for (const k of [2.5, 4.99, 5, 5.01, 7.5]) {
          for (const sign of [-1, 1]) {
            const at = r => passable(level, x + dx*k + dz*sign*r, z + dz*k - dx*sign*r)
            assert.ok(at(LIMIT-.01) && !at(LIMIT+.01))
          }
        }
        close(move(level, player, -dx*STEP, -dz*STEP), STEP)
        close(player.x, x)
        close(player.z, z)
      }
    })
  })

  test(`${level.name} • diagonal movement slides against rails and turns through junctions`, () => {
    level.cells.forEach((mask, index) => {
      const {x,z} = point(level, index)
      for (const [from, ax, az] of directions) {
        for (const [to, bx, bz] of directions) {
          if (!(mask & from) || !(mask & to) || ax*bx + az*bz) continue
          const player = {x:x+ax*STEP/2, z:z+az*STEP/2}
          move(level, player, (bx-ax)*STEP/2, (bz-az)*STEP/2)
          const offset = bx*(player.x-x) + bz*(player.z-z)
          assert.ok(offset > LIMIT && offset < STEP/2)
          move(level, player, bx*(STEP-offset), bz*(STEP-offset))
          close(player.x, x+bx*STEP)
          close(player.z, z+bz*STEP)
        }
      }
    })
  })

  test(`${level.name} • rewards lie on reachable roads before the tower and cover dead ends`, () => {
    // Flood from the start without crossing the finish trigger. Include partial approaches.
    const visited = new Set([level.start]), paths = []
    const goal = point(level, level.goal)
    for (const cell of visited) {
      const {x,z} = point(level, cell)
      for (const [dir, dx, dz] of directions) {
        if (!(level.cells[cell] & dir)) continue
        const next = cell + dx + level.size*dz
        paths.push({x,z,dx,dz})
        if (next !== level.goal) visited.add(next)
      }
    }
    assert.equal(visited.size, level.cells.length-1)
    const sparse = pickups(level, () => .999)
    const dense = pickups(level, () => 0)
    assert.ok(dense.length > sparse.length)
    for (const [cell, mask] of level.cells.entries()) {
      if ((mask & (mask-1)) || cell === level.start || cell === level.goal) continue
      const p = point(level, cell)
      assert.ok(sparse.some(c => c.x === p.x && c.z === p.z))
    }
    for (const coins of [sparse, dense, pickups(level, () => .44)]) {
      assert.equal(new Set(coins.map(c => [c.x,c.z].join(','))).size, coins.length)
      for (const coin of coins) {
        assert.ok(passable(level, coin.x, coin.z))
        assert.ok(Math.hypot(coin.x-goal.x, coin.z-goal.z) > 3)
        assert.ok(paths.some(({x,z,dx,dz}) => {
          const u = coin.x - x, v = coin.z - z
          const d = u*dx + v*dz
          return u*dz === v*dx && d >= 0 && d <= STEP
        }))
      }
    }
  })
}

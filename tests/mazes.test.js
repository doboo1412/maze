import test from 'node:test'
import assert from 'node:assert/strict'
import { levels } from '../src/mazes.js'

function graph({ cells, size }) {
  assert.equal(cells.length, size * size)
  return cells.map((mask, cell) => {
    assert.ok(mask > 0 && mask <= 15, `Invalid road at ${cell}`)
    const neighbors = []
    for (const [direction, opposite, delta] of [[1, 4, -size], [2, 8, 1], [4, 1, size], [8, 2, -1]]) {
      if (!(mask & direction)) continue
      const next = cell + delta
      if (Math.abs(delta) === 1) assert.equal(Math.floor(cell / size), Math.floor(next / size))
      assert.ok(cells[next] & opposite, `Broken link ${cell} → ${next}`)
      neighbors.push(next)
    }
    return neighbors
  })
}

function distances(roads, sources) {
  const queue = [...sources]
  const dist = new Map(queue.map(cell => [cell, 0]))
  for (const cell of queue) {
    for (const next of roads[cell]) {
      if (dist.has(next)) continue
      dist.set(next, dist.get(cell) + 1)
      queue.push(next)
    }
  }
  return dist
}

function measure(level) {
  const { start, goal, size } = level
  const roads = graph(level)
  const remaining = distances(roads, [goal])
  assert.equal(remaining.size, size * size)
  assert.equal(Math.floor(start / size), size-1)
  assert.deepEqual(roads[start], [start - size])
  assert.equal(level.cells[start - size], 1 | 4)
  assert.equal(roads[goal].length, 1)
  const route = [start]
  while (route.at(-1) !== goal) {
    const cell = route.at(-1)
    const steps = roads[cell].filter(n => remaining.get(n) < remaining.get(cell))
    assert.equal(steps.length, 1, `Ambiguous shortest path at ${cell}`)
    route.push(steps[0])
  }
  return {
    length: route.length - 1,
    decisions: route.filter(cell => roads[cell].length >= 3).length,
    depth: Math.max(...distances(roads, route).values()),
  }
}

test('橘风浅湾 has a 20 m runway and four choices en route to the lighthouse', () => {
  const first = levels[0]
  assert.deepEqual(measure(first), { length: 8, decisions: 4, depth: 4 })
  assert.equal(first.cells[first.start - first.size], 1 | 4)
  assert.equal(first.cells[first.start - first.size * 2], 2 | 4 | 8)
})

test('five unique layouts in each difficulty, ordered by distance, choices, and detour depth', () => {
  assert.equal(levels.length, 15)
  for (const key of ['name', 'seed', 'cells']) {
    assert.equal(new Set(levels.map(level => String(level[key]))).size, 15)
  }
  let previous
  for (const [i, level] of levels.entries()) {
    const tier = Math.floor(i/5)
    assert.equal(level.difficulty, tier)
    assert.equal(level.name.length, 4)
    assert.ok(level.size >= [5,6,8][tier] && level.size <= [6,8,10][tier])
    const stats = measure(level)
    assert.ok(stats.length >= [8,15,27][tier] && stats.length <= [12,23,40][tier])
    if (previous) {
      const minIncrease = i%5 === 0 ? 1 : 0
      assert.ok(stats.length > previous.length, level.name)
      assert.ok(stats.decisions >= previous.decisions + minIncrease, level.name)
      assert.ok(stats.depth >= previous.depth + minIncrease, level.name)
    }
    previous = stats
  }
})

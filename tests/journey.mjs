// Run against the Vite dev server with GAME_URL=http://127.0.0.1:5175/ node tests/journey.mjs
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { url, out } from './browser.mjs'
import { chromium } from 'playwright'
import { levels } from '../src/mazes.js'
import { point, passable } from '../src/travel.js'

const quick = process.argv.includes('--quick')
const difficulties = ['简单', '中等', '困难']
const viewport = { width: 1280, height: 720 }
const scores = {}, report = [], errors = []
if (!quick) assert.deepEqual(difficulties.map((_, i) => levels.filter(l => l.difficulty === i).length), [5,5,5])

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport })
page.setDefaultTimeout(10000)
page.on('pageerror', e => errors.push(e.message))
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })

const mode = name => page.locator('body[data-mode="' + name + '"]').waitFor()
const text = selector => page.locator(selector).innerText()
const click = (name, index) => {
  const attr = index === undefined ? '' : '[data-index="' + index + '"]'
  return page.locator('[data-action="' + name + '"]' + attr + ':visible').click()
}
const shot = name => page.screenshot({ path: out + '/' + name + '.png' })
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('soda-v1')).cleared)

// Exclude load, the baked shadow pass and screenshot encoding from frame intervals.
const sample = count => page.evaluate(async n => {
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  await frame()
  let prev = await frame()
  const times = []
  for (let i = 0; i < n; i++) {
    const t = await frame()
    times.push(t - prev)
    prev = t
  }
  const { render, memory } = window.state.w.stats
  return {
    calls: render.calls, triangles: render.triangles, ...memory,
    frameMs: times.map(t => Number(t.toFixed(2))),
  }
}, count)

async function checkStart(i) {
  const level = levels[i]
  await mode('play')
  assert.equal(await page.locator('#fx i:visible').count(), 0, 'Previous celebration carried into the next level')
  assert.equal(await text('#name'), level.name)
  assert.equal(await text('#number'), difficulties[level.difficulty] + ' · 第 0' + (1 + i % 5) + ' 关')
  assert.equal(await text('#left'), String(3 - level.difficulty))
  assert.equal(await text('#collected'), '0')
  const {x,z,used} = await page.evaluate(() => window.state.p)
  assert.deepEqual({x,z}, point(level, level.start))
  assert.equal(used, 0)
}

async function collectFirstCoin() {
  await page.keyboard.down('w')
  try {
    await page.waitForFunction(() => window.state.p.count > 0)
  } finally {
    await page.keyboard.up('w')
  }
  await page.waitForFunction(() => window.state.p.speed < .01)
  const count = await page.evaluate(() => window.state.p.count)
  assert.equal(await text('#collected'), String(count))
  await shot('01-collected')
}

async function checkHint(level, tag) {
  await click('map')
  await mode('map')
  const map = await sample(0)
  const left = 2 - level.difficulty
  assert.equal(await text('#map small'), '剩余 ' + left + ' 次')
  for (const [selector, cell] of [['#player', level.start], ['#target', level.goal]]) {
    const box = await page.locator(selector).boundingBox()
    assert(box && box.x > 0 && box.y > 0 && box.x + box.width < viewport.width &&
      box.y + box.height < viewport.height, selector + ' outside viewport')
    const [x,y] = await page.evaluate(pos => window.state.w.project(pos), point(level, cell))
    assert(Math.hypot(box.x + box.width / 2 - x, box.y + box.height / 2 - y) < 1, selector + ' misplaced')
  }
  await shot(tag + '-map')
  await click('resume')
  await mode('play')
  assert.equal(await text('#left'), String(left))
  if (left === 0) {
    await page.keyboard.press('m')
    await page.locator('#toast.show').waitFor()
    await mode('play')
  }
  assert.equal(await page.evaluate(() => window.state.p.used), 1)
  return map
}

async function walkToFinish(level) {
  const goal = point(level, level.goal)
  const direction = level.cells[level.goal]
  const [dx,dz] = {1:[0,-1], 2:[1,0], 4:[0,1], 8:[-1,0]}[direction]
  const approach = {x:goal.x + dx*3.3, z:goal.z + dz*3.3, yaw:Math.atan2(dx,dz)}
  assert(passable(level, approach.x, approach.z))
  await page.evaluate(pos => Object.assign(window.state.p, pos), approach)
  await sample(0)
  await mode('play')
  await page.keyboard.down('w')
  try {
    await mode('win')
  } finally {
    await page.keyboard.up('w')
  }
  const {x,z,walked,count} = await page.evaluate(() => window.state.p)
  assert(walked > 0 && Math.hypot(x - goal.x, z - goal.z) < 3)
  assert.equal(await text('.result h1'), level.name + ' · 通关！')
  return { direction, count }
}

try {
  await page.goto(url.href)
  await mode('home')
  await shot('entry-home')
  await click('restart')
  await checkStart(0)
  // Interleave difficulties so that choosing a level really switches scenes,
  // even when the previous check ended on the "next level" button.
  const order = quick ? [0] : [0,5,10,1,6,11,2,7,12,3,8,13,4,9,14]
  for (const i of order) {
    const level = levels[i], tag = String(i + 1).padStart(2, '0')
    await click('levels')
    await mode('levels')
    await click('tab', level.difficulty)
    if (!quick) assert.equal(await page.locator('.levels button').count(), 5)
    await click('choose', i)
    await checkStart(i)
    const play = await sample(12)
    assert.equal(await page.locator('#fx i').count(),0)
    await shot(tag + '-play')
    const map = await checkHint(level, tag)
    if (i === 0) await collectFirstCoin()
    const {direction,count} = await walkToFinish(level)
    assert(await page.locator('#fx i').count()>0)
    if(i===0) {
      for(const [width,height] of [[320,568],[375,810],[844,390],[568,320]]) {
        await page.setViewportSize({width,height})
        await sample(1)
        const box=await page.locator('.result').boundingBox()
        assert(box.x>=0 && box.x+box.width<=width && box.y+box.height<=height, 'Result cropped')
        await shot('result-'+width)
      }
      await page.setViewportSize(viewport)
    }
    if (i === 0) assert(count > 0)
    scores[i] = count
    assert.deepEqual(await saved(), scores)
    assert((await text('.result .navy')).includes('已通关 ' + Object.keys(scores).length + '/' + levels.length))
    await sample(12)
    await shot(tag + '-win')
    report.push({i, name:level.name, direction, count, play, map})
    console.log(tag, level.name, 'draws', play.calls, 'tris', play.triangles, 'map', map.triangles,
      'geo', play.geometries, 'textures', play.textures)
    if (i + 1 < levels.length) {
      await click('next')
      await checkStart(i + 1)
    } else {
      await click('exit')
      await mode('home')
      await shot('home')
      await click('restart')
      await checkStart(i)
    }
  }
  await page.reload()
  await mode('home')
  assert.deepEqual(await saved(), scores)
  await click('levels')
  await mode('levels')
  for (const tab of quick ? [0] : [0,1,2]) {
    await click('tab', tab)
    assert.equal(await page.locator('.levels button svg').count(), quick ? 1 : 5)
    await shot('scores-' + tab)
  }
  await click('tab', 0)
  await click('choose', 0)
  await checkStart(0)
  assert.deepEqual(errors, [])
  const times = report.flatMap(row => row.play.frameMs).sort((a,b) => a-b)
  console.log('Passed', report.length, 'levels. Headless rAF intervals in ms', {
    median: times[Math.floor(times.length / 2)], p95: times[Math.floor(times.length * .95)],
  })
} catch (error) {
  await shot('failed').catch(() => {})
  console.error(errors)
  throw error
} finally {
  await browser.close()
  await writeFile(out + (quick ? '/quick.json' : '/journey.json'), JSON.stringify({viewport, report, errors}, null, 2))
}

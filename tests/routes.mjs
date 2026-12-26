// Walk every shortest route with the game's real input listeners, collisions,
// camera, rendering and victory trigger. No player positions are written.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { levels } from '../src/mazes.js'
import { point, passable } from '../src/travel.js'
import { url, out } from './browser.mjs'

function instructions(level) {
  const { size, cells, start, goal } = level
  const queue = [start]
  const prev = new Map([[start, null]])
  const deltas = [-size, 1, size, -1]
  for (const i of queue) {
    if (i === goal) break
    for (const [dir, delta] of deltas.entries()) {
      const next = i + delta
      if ((cells[i] & (1 << dir)) && !prev.has(next)) {
        prev.set(next, i)
        queue.push(next)
      }
    }
  }
  assert(prev.has(goal))
  const route = []
  for (let i = goal; i !== start; i = prev.get(i)) {
    route.unshift({ ...point(level, i), dir: deltas.indexOf(i - prev.get(i)) })
  }
  return route
}

const browser = await chromium.launch({channel:'chrome', headless:true})
const page = await browser.newPage({viewport:{width:800,height:500}})
const errors = []
page.on('pageerror', e => errors.push(e.message))
page.on('console', msg => { if (msg.type()==='error') errors.push(msg.text()) })
try {
  // 64 ms is the application's maximum physics timestep. Keep drawing
  // each frame, including turns, while simulating a low framerate.
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = cb => request(t => cb(t*5))
  })
  await page.goto(url.href)
  await page.waitForSelector('body[data-mode="home"]')
  await page.locator('[data-action="restart"]:visible').click()
  for (const [id, level] of levels.entries()) {
    if (id) await page.locator('[data-action="next"]').click()
    await page.waitForSelector('body[data-mode="play"]')
    assert.equal(await page.locator('#name').innerText(), level.name)
    const route = instructions(level)
    const result = await page.evaluate(async route => {
      const {p} = window.state
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
      const key = (code, down) => document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
      const won = () => document.body.dataset.mode === 'win'
      const checkpoints = []
      let facing = 0
      let peakSpeed = 0
      for (const node of route) {
        const delta = (node.dir + 4 - facing) % 4
        if (delta) {
          const code = [null, 'KeyE', 'Space', 'KeyQ'][delta]
          key(code, true)
          key(code, false)
          facing = node.dir
          let n = 0
          while (Math.cos(p.yaw + facing*Math.PI/2) < .9999999) {
            if (++n > 40) throw Error('Failed turn at '+p.x+','+p.z)
            await frame()
          }
        }
        key('KeyW',true)
        let n = 0
        // At 6.45 m/s the last full step is at most .413 m, followed
        // by .23–.40 m of braking travel.
        const axis = node.dir % 2 ? 'x' : 'z'
        const sign = node.dir === 1 || node.dir === 2 ? 1 : -1
        while (!won() && (node[axis]-p[axis])*sign > .46) {
          if (++n > 150) throw Error('Blocked at '+p.x+','+p.z+' toward '+JSON.stringify(node))
          await frame()
          peakSpeed = Math.max(peakSpeed, Math.hypot(p.vx,p.vz))
        }
        key('KeyW',false)
        let braking = 0
        while (!won() && Math.hypot(p.vx,p.vz) > .01) {
          if (++braking > 60) throw Error('Failed to stop at '+JSON.stringify(node))
          await frame()
        }
        checkpoints.push({x:p.x,z:p.z})
        if (won()) break
      }
      return { won:won(), walked:p.walked, count:p.count, used:p.used, checkpoints, peakSpeed }
    }, route)
    console.log(level.name, result.walked.toFixed(1)+' m', result.count+' coins', result.checkpoints.length+' checkpoints')
    assert(result.won && result.count>=3 && result.used===0)
    assert(Math.abs(result.peakSpeed-6.45)<.01, level.name+' unexpected cruise speed '+result.peakSpeed)
    assert.equal(result.checkpoints.length, route.length)
    for (const [index,{x,z}] of result.checkpoints.entries()) {
      assert(passable(level,x,z))
      const node=route[index]
      const radius=index===route.length-1 ? 2.94 : .56
      assert(Math.hypot(node.x-x,node.z-z)<=radius, level.name+' missed checkpoint '+index)
    }
    assert.deepEqual(errors,[])
  }
  assert.equal(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('soda-v1')).cleared).length), 15)
  console.log('All 15 routes completed from spawn.')
} catch (e) {
  await page.screenshot({path:out+'/route-failed.png'}).catch(()=>{})
  throw e
} finally {
  await browser.close()
}

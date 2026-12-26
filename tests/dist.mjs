import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { out } from './browser.mjs'

const server = await preview({preview:{host:'127.0.0.1',port:4185}})
let browser
try {
  browser = await chromium.launch({ channel:'chrome', headless:true })
  const page = await browser.newPage({viewport:{width:1280,height:720}})
  const errors = [], audio = new Set(), textures = new Set()
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => { if (msg.type()==='error') errors.push(msg.text()) })
  page.on('response', res => {
    if (!res.ok()) errors.push(res.url()+' '+res.status())
    const path = new URL(res.url()).pathname
    if (path.startsWith('/audio/')) audio.add(path)
    if (path.startsWith('/textures/')) textures.add(path)
  })
  const wait = mode => page.waitForSelector('body[data-mode="'+mode+'"]')
  await page.goto(new URL('?test',server.resolvedUrls.local[0]).href)
  await wait('home')
  await page.locator('[data-action=restart]:visible').click()
  await wait('play')
  assert.equal(await page.evaluate(()=>typeof window.state),'undefined')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>Number(document.querySelector('#collected').textContent)>0)
  await page.keyboard.up('w')
  await page.keyboard.press('Escape')
  await wait('pause')
  await page.locator('[data-action=levels]:visible').click()
  await page.locator('[data-action=tab][data-index="2"]').click()
  await page.locator('[data-action=choose][data-index="14"]').click()
  await wait('play')
  assert.equal(await page.locator('#name').innerText(),'星灯群岛')
  await page.keyboard.press('m')
  await wait('map')
  await page.setViewportSize({width:844,height:390})
  await page.screenshot({path:out+'/dist-map.png'})
  await page.keyboard.press('Escape')
  await wait('play')
  await page.keyboard.press('Escape')
  await wait('pause')
  await page.locator('[data-action=exit]').click()
  await wait('home')
  await page.locator('[data-action=restart]:visible').click()
  await wait('play')
  assert.equal(await page.locator('#name').innerText(),'星灯群岛')
  assert.deepEqual(errors,[])
  assert.equal(textures.size,9)
  assert.equal(audio.size,11)
  console.log('Production smoke passed. Loaded',textures.size,'textures and',audio.size,'audio files.')
} finally {
  await browser?.close()
  await server.close()
}

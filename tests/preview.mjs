import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import { url, out } from './browser.mjs'
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1440,height:850}})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('pageerror',m=>errors.push(m.message))
 await page.goto(url.href)
 const shot=async name=>{await page.waitForTimeout(300);await page.screenshot({path:out+'/'+name+'.png'})}
 const key=k=>page.keyboard.press(k)
 const read=()=>page.evaluate(()=>window.state.p)
 const action=a=>page.locator('[data-action="'+a+'"]:visible').first().click()
 await page.waitForSelector('body[data-mode="home"]')
 await shot('preview-home')
 await action('restart')
 await page.waitForSelector('body[data-mode="play"]')
 await shot('entry2')
 console.log(await page.evaluate(()=>window.state.w.stats.render))
 await key('Escape')
 await action('minus')
 await shot('pause')
 await action('resume')
 await key('m')
 await shot('mapp')
 for(const [mark,expected] of [['#player',700],['#target',150]]){
   const box=await page.locator(mark).boundingBox()
   assert(Math.abs(box.x+box.width/2-720)<8 && Math.abs(box.y+box.height/2-expected)<12)
 }
 assert.equal((await read()).used,1)
 await key('m')
 await key('m')
 await key('Escape')
 assert.equal((await read()).used,2)
 await key('m')
 assert.equal((await read()).used,2)
 await page.setViewportSize({width:390,height:844})
 await shot('mobile')
 if(!process.argv.includes('--quick')){
   await page.setViewportSize({width:1160,height:710})
   const walk=async (key,axis,target,sign)=>{
     await page.keyboard.down(key)
     try {
       await page.waitForFunction(([axis,t,s])=>document.body.dataset.mode==='win'||(window.state.p[axis]-t)*s>-.8,[axis,target,sign],{timeout:12000})
     } finally {
       await page.keyboard.up(key)
     }
     await page.waitForFunction(()=>window.state.p.speed<.01)
     const p=await read()
     if(await page.locator('body').getAttribute('data-mode')!=='win') assert(Math.abs(p[axis]-target)<1.5)
     console.log(key,p.x,p.z,p.yaw,p.count)
   }
   const rotate=async k=>{
     const target=(await read()).yaw+({q:Math.PI/2,e:-Math.PI/2,Space:Math.PI})[k]
     await key(k)
     await page.waitForFunction(yaw=>Math.cos(window.state.p.yaw-yaw)>.9999999,target)
   }
   await walk('w','z',20,-1)
   await shot('crossing')
   await rotate('q')
   await walk('w','x',0,-1)
   await rotate('q')
   await walk('w','z',30,1)
   await shot('deadend')
   const count=(await read()).count
   await rotate('Space')
   await walk('w','z',20,-1)
   assert.equal((await read()).count,count)
   await rotate('e')
   await walk('w','x',40,1)
   await rotate('q')
   await walk('w','z',10,-1)
   await rotate('q')
   await walk('w','x',30,-1)
   await rotate('e')
   await walk('w','z',0,-1)
   await rotate('q')
   await walk('w','x',20,-1)
   await page.waitForSelector('body[data-mode="win"]')
   await shot('win')
   await action('levels')
   await shot('selection')
 }
}finally{
 console.log(errors)
 await browser.close()
 assert.equal(errors.length,0)
}

import './game.css'
import './welcome.css'
import { createWorld } from './world.js'
import { DEFAULT_PACE, RUN, WALK_SPEED, paces, stride } from './pace.js'
import { levels } from './mazes.js'
import { point, move, pickups } from './travel.js'
import { GameAudio } from './audio.js'
import { $, mount, flyCoin, confetti, icon, modes, num, welcome } from './ui.js'

const audio = new GameAudio()
const keys = new Set()
const pad = { x:0, y:0 }
const canvas = $('#world')
let world, player, level, coins, goal, mode, id, time=0, winTime=0, tab=0, backTo='play'
let drag, turn, messageTimeout, redraw=true
let pace=DEFAULT_PACE
const sprinting=()=>keys.has('ShiftLeft')||keys.has('ShiftRight')
const activePace=()=>sprinting()?RUN:pace
function showPace(){
  const current=activePace()
  for(const b of document.querySelectorAll('#paces button')){
    b.setAttribute('aria-pressed',Number(b.dataset.index)===current)
  }
}
function selectPace(i){
  if(pace===i)return
  pace=i
  showPace()
  audio.play('click')
}
const clamp=(a,min,max)=>Math.max(min,Math.min(max,a))
const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
let save = { cleared:{}, limits:{}, muted:false }
try { Object.assign(save,JSON.parse(localStorage.getItem('soda-v1'))) } catch {}
function persist(){
  try{ localStorage.setItem('soda-v1',JSON.stringify(save)) }catch{}
}
const limit=()=>save.limits[id]??(3-level.difficulty)
const remaining=()=>Math.max(0,limit()-player.used)
const info=i=>modes[levels[i].difficulty]+' · 第 '+num(i%5+1)+' 关'
function hud(){
  $('#name').textContent=level.name
  $('#number').textContent=info(id)
  $('#collected').textContent=player.count
  $('#left').textContent=remaining()
  $('#sound').innerHTML=icon(save.muted?'muted':'sound')
  $('#sound').setAttribute('aria-label',save.muted?'开启声音':'关闭声音')
  $('#sound').title=$('#sound').getAttribute('aria-label')
}
function resetInput(){
  keys.clear()
  showPace()
  pad.x=pad.y=0
  $('#pad i').style.transform=''
  pad.pointer=drag=null
  if(player)player.vx=player.vz=player.speed=0
}
function setMode(next){
  redraw=true
  for(const animation of $('#fx').getAnimations({subtree:true}))animation.cancel()
  $('#fx').replaceChildren()
  resetInput()
  mode=next
  document.body.dataset.mode=next
  for(const selector of ['header','#controls','#touch','#paces'])$(selector).hidden=mode!=='play'
  $('#toast').classList.remove('show')
  $('#map').hidden=mode!=='map'
  $('#panel').hidden=mode==='play'||mode==='map'
  $('#panel').classList.toggle('win',mode==='win')
  audio.setPaused(!['play','win','home'].includes(mode))
  if(!$('#panel').hidden)renderPanel()
  if(mode==='map')markers()
}
function start(i){
  id=i;level=levels[id];tab=level.difficulty
  coins=pickups(level)
  goal=point(level,level.goal)
  player={...point(level,level.start),pitch:-.074,yaw:0,phase:0,speed:0,used:0,count:0,walked:0,
    vx:0,vz:0,finishAngle:Math.PI-Math.log2(level.cells[level.goal])*Math.PI*.5}
  turn=null
  world.load(level,id,coins)
  $('#controls').classList.remove('gone')
  hud()
  setMode('play')
}
function message(text){
  $('#toast').textContent=text
  $('#toast').classList.add('show')
  clearTimeout(messageTimeout)
  messageTimeout=setTimeout(()=>$('#toast').classList.remove('show'),2100)
}
const button=(action,text,cls='soft',extra='')=>'<button data-action="'+action+'" class="'+cls+'" '+extra+'>'+text+'</button>'
function renderPanel() {
  const close=button('back',icon('close'),'close round','aria-label="返回"')
  let content=''
  if(mode==='pause') {
    content=`${close}<h1>暂停冒险</h1><p>${level.name} · 沿栈桥找到灯塔</p>
      <div class="shortcuts">1 / 2 / 3 切换速度　按住 Shift 临时跑步</div>
      <div class="stepper"><span>本关提示次数</span>
        ${button('minus',icon('minus'),'','aria-label="减少提示" '+(limit()===0?'disabled':''))}
        <b>${limit()}</b>
        ${button('plus',icon('plus'),'','aria-label="增加提示" '+(limit()===9?'disabled':''))}
      </div>
      <div class="menu">
      ${button('resume','继续游戏','primary')}
      ${button('levels','选择关卡')}
      <div class="row">${button('restart','重新开始')}${button('sound',icon(save.muted?'muted':'sound')+(save.muted?'开启声音':'关闭声音'))}</div>
      ${button('exit','退出游戏','leave')}</div>`
  } else if(mode==='levels'){
    content=`${close}<h1>选择关卡</h1>
    <div class="tabs">${modes.map((name,i)=>button('tab',name,i===tab?'active':'','data-index="'+i+'"')).join('')}</div>
    <div class="levels">${levels.map((l,i)=>l.difficulty!==tab?'':button('choose',
      '<b>'+num(i%5+1)+'</b>'+l.name+'<span>'+(i===id&&backTo!=='home'?'当前关卡':'')+'</span>'+(save.cleared[i]!=null?icon('done'):''),
      i===id&&backTo!=='home'?'active':'','data-index="'+i+'"')).join('')}</div>`
  } else if(mode==='home'){
    $('#panel').innerHTML=welcome(save.muted,Object.keys(save.cleared).length,levels.length)
    return
  } else if(mode==='help'){
    content=`${close}<h1>怎么玩</h1>
      <p>沿着栈桥，把泡泡的信送到红白灯塔。<br>岔路和尽头也藏着金币，路过就能收集。</p>
      <div class="helpRows">
        <p><b>移动与转向</b><span class="forKeys">WASD 移动，拖动画面看风景。<br>Q / E 转弯，空格掉头。</span><span class="forTouch">用左侧摇杆移动，拖动画面转向，点右下角的箭头掉头。</span></p>
        <p><b>运动模式</b>点选走路、快走或跑步。<span class="forKeys">也可以按 1、2、3 切换，按住 Shift 临时跑步。</span></p>
        <p><b>全景提示</b>点地图查看位置和终点。在暂停菜单里可调整每关的提示次数。</p>
      </div>${button('back','知道了','primary')}`
  } else if(mode==='win'){
    $('#panel').innerHTML=`<div class="result">
    <h1>${level.name} · 通关！</h1>
    <div class="navy"><img src="/coin.svg" alt="金币">${player.count} 枚　·　提示 ${player.used} 次　·　已通关 ${Object.keys(save.cleared).length}/${levels.length}</div>
    <div class="row">${button('levels','选择关卡')}${id===levels.length-1?button('exit','返回首页','primary'):button('next','下一关','primary')}</div></div>`
    return
  }
  $('#panel').innerHTML='<section class="dialog" role="dialog" aria-modal="true">'+content+'</section>'
}
function markers(){
  for(const [name,pos] of [['#target',goal],['#player',player]]){
    const [x,y]=world.project(pos)
    $(name).style.left=x+'px';$(name).style.top=y+'px'
  }
  $('#player').style.rotate=-player.yaw+'rad'
  $('#map small').textContent='剩余 '+remaining()+' 次'
}
function lookAtMap(){
  if(mode==='map'){setMode('play');return}
  if(mode!=='play')return
  if(!remaining()){message('提示已用完，可在暂停菜单调整次数');return}
  player.used++
  hud()
  audio.play('map')
  setMode('map')
}
function action(name,i) {
  switch(name){
    case 'pace':selectPace(i);return
    case 'map': lookAtMap();return
    case 'pause': setMode('pause'); break
    case 'resume': setMode('play'); break
    case 'turn': rotate(Math.PI);return
    case 'help':setMode('help');break
    case 'back': setMode(mode==='levels'?backTo:mode==='help'?'home':'play'); break
    case 'exit': setMode('home');break
    case 'restart': start(id);break
    case 'next':start(id+1);break
    case 'levels': backTo=mode;tab=level.difficulty;setMode('levels');break
    case 'choose':
      if(i===id && (backTo==='play'||backTo==='pause'))setMode('play')
      else start(i)
      break
    case 'tab':tab=i;renderPanel();break
    case 'plus':case 'minus':
      save.limits[id]=clamp(limit()+(name==='plus'?1:-1),0,9)
      persist();hud();renderPanel();break
    case 'sound':
      save.muted=!save.muted
      audio.setMuted(save.muted)
      persist()
      if(mode!=='home')hud()
      if(mode==='pause')renderPanel()
      if(mode==='home'){
        const sound=$('#homeSound')
        sound.innerHTML=icon(save.muted?'muted':'sound')
        sound.setAttribute('aria-label',save.muted?'开启声音':'关闭声音')
      }
      break
  }
  audio.play('click')
}
function rotate(delta){
  if(turn || mode!=='play')return
  turn={start:player.yaw,delta,elapsed:0,duration:Math.abs(delta)>2?.34:.23}
  audio.play('turn')
}
function input() {
  document.addEventListener('pointerdown',()=>audio.unlock())
  // Secondary touches don't reliably generate a click while a thumb holds the stick.
  $('#paces').addEventListener('pointerdown',e=>{
    const b=e.target.closest('button')
    if(mode==='play' && b && e.pointerType==='touch' && !e.isPrimary){
      e.preventDefault()
      selectPace(Number(b.dataset.index))
    }
  })
  document.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b || b.disabled || b.closest('[hidden]'))return
    b.blur()
    action(b.dataset.action,Number(b.dataset.index))
  })
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    audio.unlock()
    if(e.code==='Escape'&&!e.repeat) {
      if(['levels','pause','help'].includes(mode))action('back')
      else if(mode==='map')action('resume')
      else if(mode==='play')action('pause')
      return
    }
    if(mode==='home' && e.code==='Enter' && !e.repeat && !e.target.closest('button')){
      e.preventDefault()
      action('restart')
      return
    }
    if(e.code==='KeyM'&&!e.repeat){lookAtMap();return}
    if(mode!=='play'||(e.code==='Space'&&e.target.closest('button')))return
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault()
    if(e.repeat)return
    if(/^(?:Digit|Numpad)[123]$/.test(e.code)){
      selectPace(Number(e.code.at(-1))-1)
      return
    }
    if(e.code==='Space')rotate(Math.PI)
    if(e.code==='KeyQ'||e.code==='KeyE')rotate(e.code==='KeyQ'?Math.PI/2:-Math.PI/2)
    keys.add(e.code)
    if(e.code.startsWith('Shift'))showPace()
  })
  window.addEventListener('keyup',e=>{
    keys.delete(e.code)
    if(e.code.startsWith('Shift'))showPace()
  })
  window.addEventListener('blur',resetInput)
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')setMode('pause')})
  canvas.onpointerdown=e=>{
    if(mode!=='play'||drag||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,pointer:e.pointerId}
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==drag?.pointer||mode!=='play')return
    const gain=e.pointerType==='touch'?.006:.004
    turn=null
    player.yaw-=(e.clientX-drag.x)*gain
    player.pitch=clamp(player.pitch-(e.clientY-drag.y)*gain,-1.12,1.15)
    drag.x=e.clientX;drag.y=e.clientY
  }
  canvas.onlostpointercapture=()=>{drag=null}
  const stick=$('#pad')
  stick.onpointerdown=e=>{
    if(pad.pointer!=null)return
    pad.pointer=e.pointerId
    stick.setPointerCapture(e.pointerId)
    stick.onpointermove(e)
  }
  stick.onpointermove=e=>{
    if(e.pointerId!==pad.pointer)return
    const box=stick.getBoundingClientRect(),x=e.clientX-box.left-box.width*.5,y=e.clientY-box.top-box.height*.5
    const norm=Math.max(34,Math.hypot(x,y))
    pad.x=x/norm;pad.y=y/norm
    $('#pad i').style.transform='translate('+pad.x*33+'px,'+pad.y*33+'px)'
  }
  stick.onlostpointercapture=()=>{pad.pointer=null;pad.x=pad.y=0;$('#pad i').style.transform=''}
  window.addEventListener('resize',()=>{
    redraw=true
    world.resize()
    if(mode==='map')markers()
  })
}
const held=key=>keys.has(key)?1:0
function update(dt){
  const p=player
  if(turn){
    turn.elapsed+=dt
    const k=Math.min(1,turn.elapsed/turn.duration)
    p.yaw=turn.start+turn.delta*k*k*(3-2*k)
    if(k===1)turn=null
  }else p.yaw+=(held('ArrowLeft')-held('ArrowRight'))*dt*2.36
  const f=held('KeyW')+held('ArrowUp')-held('KeyS')-held('ArrowDown')-pad.y
  const r=held('KeyD')-held('KeyA')+pad.x
  const speed=WALK_SPEED*paces[activePace()].factor
  const s=speed/Math.max(1,Math.hypot(f,r))
  const u=Math.sin(p.yaw),v=Math.cos(p.yaw)
  p.vx=damp(p.vx,(r*v-f*u)*s,16,dt)
  p.vz=damp(p.vz,(-r*u-f*v)*s,16,dt)
  const d=move(level,p,p.vx*dt,p.vz*dt)
  const actual=d/dt
  p.speed=damp(p.speed,Math.min(1,actual/(WALK_SPEED*paces[RUN].factor)),13,dt)
  p.walked+=d
  const last=p.phase
  p.phase+=d*Math.PI/stride(actual)
  if(Math.floor(last/Math.PI)!==Math.floor(p.phase/Math.PI))audio.play('step',p.speed)
  if(p.walked>3)$('#controls').classList.add('gone')
  for(const coin of coins) {
    if(coin.taken||Math.hypot(p.x-coin.x,p.z-coin.z)>1.63)continue
    coin.taken=true;p.count++
    $('#collected').textContent=p.count
    world.burst(coin.x+(coin.offset||0),1.04,coin.z)
    flyCoin()
    audio.play('coin')
  }
  if(Math.hypot(goal.x-p.x,goal.z-p.z)<2.94) {
    save.cleared[id]=Math.max(save.cleared[id]||0,player.count)
    persist()
    winTime=0
    audio.play('win')
    setMode('win')
    confetti()
  }
}
let prev=0
function frame(now) {
  const dt=clamp((now-prev)/1000,.001,.064)
  prev=now
  if(mode==='play')update(dt)
  if(mode==='win')winTime+=dt
  const cover=mode==='home'||mode==='help'||(mode==='levels'&&backTo==='home')
  const animate=mode==='play'||mode==='win'||mode==='home'
  if(animate)time+=dt
  if(redraw || animate){
    world.draw(time,mode==='play'?dt:0,player,cover?'home':mode,winTime)
    redraw=false
  }
  requestAnimationFrame(frame)
}
async function run(){
  $('#hud').innerHTML='<div id="toast" class="navy show">正在前往汽水群岛…</div>'
  world=await createWorld(canvas)
  mount()
  if(save.muted)audio.setMuted(true)
  input()
  id=0
  level=levels[id]
  world.resize()
  setMode('home')
  if(import.meta.env.DEV && location.search==='?test')window.state={get p(){return player},w:world,get coins(){return coins}}
  requestAnimationFrame(frame)
}
run().catch(error=>{
  console.error(error)
  $('#hud').innerHTML='<div id="panel"><div class="dialog"><h1>无法载入海岛</h1><p>请检查网络与浏览器的 WebGL 2 硬件加速设置。</p><button class="primary">重试</button></div></div>'
  $('#hud button').onclick=()=>location.reload()
})

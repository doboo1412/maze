import {paces} from './pace.js'

const symbols={
  play:'<path fill="currentColor" stroke-width="3" d="M6 3.8Q6 2 8 3L21 11Q22.5 12 21 13L8 21Q6 22 6 20Z"/>',
  help:'<path d="M6.7 8A5.25 5.1 0 0112 3a5.1 4.8 0 015.3 4.4c.4 5-5.3 4.5-5.3 7.6"/><circle cx="12" cy="20" r="1.7" stroke="none" fill="currentColor"/>',
  islands:'<g stroke-width="2" fill="currentColor"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></g>',
  walk:'<circle cx="13" cy="4" r="2.4" fill="currentColor" stroke="none"/><path d="m6 13 1-4 5-1 4 5h2M12 8l-1 6 4 3 1 5M11 14l-2 5-3 2"/>',
  brisk:'<circle cx="15" cy="4" r="2.4" fill="currentColor" stroke="none"/><path d="m6 11 3-3 5 1 3 4 4-1m-7-3-3 5 5 3 1 5M11 14l-3 5-5 1"/>',
  run:'<circle cx="17" cy="4" r="2.4" fill="currentColor" stroke="none"/><path d="m6 11 4-4 5 2 2 4 5-1M15 9l-5 5 6 2-2 6M10 14l-4 4-5-2"/>',
  sound:'<path fill="currentColor" d="M2 10a2 2 0 012-2h3l5-4q2-1.4 2 1v14q0 2.4-2 1l-5-4H4a2 2 0 01-2-2z"/><path d="M17 9q2.3 3 0 6M20 5.5q5.4 6.5 0 13"/>',
  muted:'<path fill="currentColor" d="M2 10a2 2 0 012-2h3l5-4q2-1.4 2 1v14q0 2.4-2 1l-5-4H4a2 2 0 01-2-2z"/><path d="m17 10 5 5m0-5-5 5"/>',
  pause:'<g fill="currentColor" stroke="none"><rect x="4.5" y="3" width="5.8" height="18" rx="2"/><rect x="13.7" y="3" width="5.8" height="18" rx="2"/></g>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>',
  plus:'<path d="M4 12h16M12 4v16"/>', minus:'<path d="M4 12h16"/>',
  done:'<path d="m3 12 6 6 12-12"/>',
  back:'<path d="M19 12H4m7-7-7 7 7 7"/>',
  turn:'<path d="M19 21V11a7 7 0 0 0-14 0v5m-4-5 4 5 5-5"/>',
  chevron:'<path d="m5 9 7 7 7-7"/>',
  mouse:'<rect x="5.3" y="1.5" width="13.4" height="21" rx="6.7"/><path d="M12 6v4"/>',
  flag:'<path d="M5 22V3m0 1c7-5 9 4 16 0v10c-7 4-10-5-16 0" fill="#ff7543"/>',
  map:'<g stroke="#115776" stroke-width="1.4"><path fill="#89e799" d="M1 6l7-3 8 3 7-3v16l-7 3-8-3-7 3z"/><path fill="#fff4a3" d="M8 3v16l8 3V6z"/><path d="m3 18 4-4 5 2 6-3" stroke-dasharray="1 2" fill="none"/><path fill="#ff7546" d="M17 13s-4.5-5-4.5-8a4.5 4.5 0 019 0c0 3-4.5 8-4.5 8"/><circle cx="17" cy="5" r="1.5" fill="white" stroke="none"/></g>',
  locate:'<path fill="#ff7145" stroke="white" d="m12 1 9 21-9-4-9 4z"/>',
}
export const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor" fill="none">'+symbols[name]+'</svg>'
export const modes=['简单','中等','困难']
export const num=i=>String(i).padStart(2,'0')
export const keys=`<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移动</span>
<span><kbd>←</kbd><kbd>→</kbd> 转向</span>
<span><kbd>空格</kbd> 掉头</span>
<span>${icon('mouse')} 拖动视角</span>`
export const $=selector=>document.querySelector(selector)

export function welcome(muted,cleared,total){
  return `<section class="welcome" aria-label="汽水群岛开始页">
    <div class="homeTools">
      <button class="round" data-action="help" aria-label="怎么玩" title="怎么玩">${icon('help')}</button>
      <button class="round" id="homeSound" data-action="sound" aria-label="${muted?'开启声音':'关闭声音'}">${icon(muted?'muted':'sound')}</button>
    </div>
    <div class="homeMenu">
      <h1><img src="/isles.svg" alt="汽水群岛 · 海上迷宫"></h1>
      <nav aria-label="开始冒险">
        <button class="depart" data-action="restart">${icon('play')}开始冒险</button>
        <button class="choose" data-action="levels">${icon('islands')}选择关卡${cleared?`<small>${cleared}/${total}</small>`:''}</button>
      </nav>
    </div>
  </section>`
}

export function mount() {
  $('#hud').innerHTML=`
    <header>
      <button id="location" aria-label="选择关卡" title="选择关卡" data-action="levels">
        <span class="face"><img alt="" src="/pipi.svg"></span>
        <span class="nameplate"><strong id="name"></strong><small id="number"></small></span>
        ${icon('chevron')}
      </button>
      <div id="purse" aria-label="已收集金币"><img alt="金币" src="/coin.svg"><b id="collected">0</b></div>
      <button id="hint" data-action="map" title="全景提示 (M)">${icon('map')}<b>全景提示</b><em id="left"></em></button>
      <button id="sound" class="round" data-action="sound" aria-label="关闭声音"></button>
      <button class="round" data-action="pause" aria-label="暂停" title="暂停 (Esc)">${icon('pause')}</button>
    </header>
    <div id="paces" role="group" aria-label="运动模式">
      ${paces.map(({name,factor},i)=>`<button data-action="pace" data-index="${i}" title="${i+1} · ${name} ${factor}×" aria-keyshortcuts="${i+1}">${icon(['walk','brisk','run'][i])}<span>${name}</span><small>${factor}×</small></button>`).join('')}
    </div>
    <div id="controls" class="navy">${keys}</div>
    <div id="touch"><div id="pad"><i></i></div><button class="round" data-action="turn" aria-label="掉头">${icon('turn')}</button></div>
    <div id="map" hidden>
      <h2 class="navy">${icon('map')} 全景提示 <small></small></h2>
      <span id="player">${icon('locate')}</span><span id="target">${icon('flag')}</span>
      <button class="primary" data-action="resume">${icon('back')} 返回栈桥</button>
    </div>
    <div id="toast" class="navy" role="status"></div>
    <div id="panel" hidden></div>
    <div id="fx"></div>`
}
export function flyCoin() {
  const node=document.createElement('img')
  node.className='fly'
  node.src='/coin.svg'
  const target=$('#purse img').getBoundingClientRect()
  const x=target.left+target.width/2-innerWidth*.5,y=target.top+target.height/2-innerHeight*.68
  $('#fx').append(node)
  const anim=node.animate([
    {transform:'scale(.7)',opacity:0},
    {offset:.24,transform:'translate(0,-8vh) scale(1.15)',opacity:1},
    {offset:.6,transform:'translate('+x*.61+'px,'+y*.86+'px) scale(.95)',opacity:1},
    {transform:'translate('+x+'px,'+y+'px) scale(.56)',opacity:.9}
  ],{duration:540,easing:'ease-in-out'})
  anim.onfinish=()=>{node.remove();$('#purse').animate([{scale:1},{scale:1.14},{scale:1}],{duration:250})}
}
export function confetti(){
  for(let i=0;i<90;i++){
    const piece=document.createElement('i')
    piece.style.cssText='background:'+['#ffbd05','#ff6f55','#52efd0','#fff9c7'][i%4]+';left:'+Math.random()*100+'%'
    $('#fx').append(piece)
    piece.animate([{transform:'translateY(-5vh) rotate(0)'},{transform:'translate('+Math.random()*18+'vw,110vh) rotate(700deg)'}],
      {duration:1800+Math.random()*1700,delay:Math.random()*1050}).onfinish=()=>piece.remove()
  }
}

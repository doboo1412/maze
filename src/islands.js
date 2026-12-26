import {scenes} from './weather.js'
import {landmark,windmills} from './landmarks.js'
import * as T from 'three'
import { Batch, TAU } from './art.js'
import { point } from './travel.js'

const mint=0x16b88e, orange=0xff7721, vanilla=0xfff4d4, blue=0x165075
const turns=[0,Math.PI*.5,Math.PI,Math.PI*1.5]
const palmColors=[0x45ce49,0x13b979,0x95df38,0x2fce69,0x81d72d]
export function palm(b,x,y,z,h,lean,angle) {
  const a=b.add.bind(b)
  let top=[x,y-.16,z]
  for(let i=1;i<=8;i++){
    const t=i/8, shift=lean*t*(2-t)*h
    const next=[x+Math.cos(angle)*shift,y+t*h,z+Math.sin(angle)*shift]
    top[1]-=h*.007
    b.line(top,next,(.084-.031*t)*h,i%2?0xc36a32:0xb46131,'satin','trunk')
    top=next
  }
  const [cx,cy,cz]=top
  for(let j=0;j<12;j++){
    const r=angle+j*2.4, l=h*(j<7?.85:.62)
    a('leaf','leaf',palmColors[(j*3)%5],cx,cy,cz,l*1.08,l*.91,l,j<7?.30:-.31,r,Math.cos(j)*.17)
  }
  for(let i=0;i<3;i++)a('ball','satin',i===0?0xffa31a:orange,cx+h*.115*Math.cos(i*2),cy-h*.068,cz+h*.115*Math.sin(i*2),h*.102,h*.127,h*.097,.2)
}
function orangeTree(b,x,y,z,h,fruit) {
  const a=b.add.bind(b)
  b.line([x,y-.15,z],[x+.2,y+h*.7,z],.1*h,0x9f4c28,'satin','cone')
  for(const sign of [-1,1]){
    b.line([x+.12,y+h*.26,z],[x+sign*h*.34,y+h*.6,z],h*.06,0x8a472d)
    a('ball','satin',sign===1?0x18b970:0x35bf60,x+sign*.28*h,y+h*.68,z,.38*h,.32*h,.4*h)
  }
  a('ball','satin',0x67d937,x+h*.09,y+h*.95,z,h*.49,h*.42,h*.5)
  for(let i=0;i<10;i++){
    const r=i*2.40
    const fx=x+h*Math.cos(r)*.53,fz=z+h*Math.sin(r)*.41,fy=y+h*(.52+.2*(i%3))
    a('ball','gloss',i%3===0?0xffaf14:fruit,fx,fy,fz,h*.097,h*.1,h*.097)
    a('bud','satin',0x177843,fx+.04*h,fy+.102*h,fz,h*.067,h*.028,h*.044,0,0,.52)
  }
}
export function tuft(b,x,y,z,size,flower) {
  const a=b.add.bind(b)
  for(let i=0;i<7;i++){
    const s=size*(.71+.28*Math.cos(i*5))
    a('leaf','leaf',palmColors[(i+2)%5],x,y-.08,z,s*1.26,s,s,-.15-(i%3)*.32,i*2.4)
  }
  if(!flower)return
  const s=size*.18
  for(let j=0;j<5;j++){
    const r=TAU*j/5
    a('bud','satin',flower,x+Math.sin(r)*s,y+s*(3.5+Math.cos(r)*.82),z+Math.cos(r)*s*.5,s*.78,s,s*.56,.5,0,-r)
  }
  a('bud','satin',0xffb211,x,y+s*3.6,z+s*.46,s*.61)
}

export function orchard(level, geo, mats, parent, random, variant, shore) {
  geo.trunk??=new T.CylinderGeometry(.89,1,1,16)
  const weather=scenes[variant]
  const rotors=[]
  const coves = new Batch(geo,mats), trees = new Batch(geo,mats)
  const a=coves.add.bind(coves), add=trees.add.bind(trees)
  const extent=(level.size-1)*10, start=point(level,level.start)
  function island(x,z,r,h,type,angle=0) {
    shore(x,z,r,angle)
    a('block','stone',0xe39155,x,h*.45-1.08,z,r*1.88,h+1.8,r*1.88,0,angle)
    a('block','stone',0xffe5b9,x,h-.47,z,r*1.97,.72,r*1.97,0,angle)
    a('block','grass',0xdbfff3,x,h-.18,z,r*2,.52,r*2,0,angle)
    for(let i=0;i<6;i++){
      const t=i*2.4,s=.28+r*.13
      a('bud','grass',i%2?0xa6fffb:0xffffff,x+Math.cos(t)*r*.83,h-.12,z+Math.sin(t)*r*.83,s,s*.69,s)
    }
    if(type===1)palm(trees,x,h,z,r*1.72,.29,angle)
    if(type===2)orangeTree(trees,x,h,z,r*1.37,weather.fruit)
    if(type>=5)landmark(trees,type,x,h+.08,z,Math.min(1.06,r*.43),rotors)
    if(type===3) {
      for(let i=-1;i<=1;i++) {
        const k=h+(i===0?2.2:1.18)*r
        add('block','stone',0xffb971,x+i*r*.55,k*.5,z,.75*r,k,r,0,.1,-i*.12)
        add('ball','grass',0xb9ffd9,x+i*r*.60,k-.08,z,.47*r,.44,.58*r)
      }
    }
    if(type===4) {
      add('block','stone',0xfff7ee,x,h+1,z,r*1.5,2.3,r*1.5)
      add('cone','satin',variant%2?0xff5551:0x18b090,x,h+2.52,z,r*1.26,1.4,r*1.26)
      add('ball','satin',0xffce39,x,h+3.38,z,.34)
      for(const t of turns){
        add('block','satin',blue,x+Math.sin(t)*r*.76,h+.97,z+Math.cos(t)*r*.76,.84,1.89,.15,0,t)
        add('ball','gloss',0xffbe25,x+Math.sin(t)*r*.8,h+1.2,z+Math.cos(t)*r*.8,.24,.24,.08,0,t)
      }
    }
    for(let i=0;i<4;i++){
      const t=i*1.55
      tuft(trees,x+r*.69*Math.cos(t),h,z+r*.69*Math.sin(t),r*(type>=5?.21:.26+random()*.31),i%2?0:(i?weather.petals:vanilla))
    }
    for(let k=0;k<6;k++){
      const t=k*.98
      const s=.17+random()*.35
      a('bud','stone',k%2?0xffdeb0:0xfff3da,x+r*1.13*Math.cos(t),-1.08,z+r*1.15*Math.sin(t),s*1.3,s*1.5,s)
    }
  }
  for(let x=5;x<extent;x+=10)for(let z=5;z<extent;z+=10){
    const entry=Math.abs(x-start.x)===5 && z===start.z-5
    if(entry) {
      const left=x<start.x
      island(x+(left?-.79:.75),z+(left?-.8:.1),2.14,left?.18:.37,weather.entry[left?0:1],left?.03:0)
      continue
    }
    const k=random()
    const second=z===start.z-15 && Math.abs(x-start.x)===5
    if(k<.11 && !second) continue
    let type=k<.28?0:k<.49?1:k<.71?2:k<.9?3:4
    if(variant && k>.91) type=5+(Math.floor((x+z)/10)+variant)%3
    if(second)type=weather.entry[x<start.x?2:3]
    island(x,z,1.97+random()*.67,random()*1.45-.38,type,random()>.5?Math.PI:0)
  }
  for(let j=0;j<level.size-1;j++) {
    for(const [x,z] of [[-7,j*10+4],[extent+8,j*10+7],[j*10+6,-8],[j*10+4,extent+9]]) {
      if(random()<.23)continue
      island(x,z,3.6,random()*2.7,1+Math.floor(random()*4),random()*TAU)
    }
  }
  // Vegetation follows only the closed ends of a road. No leaves clip the playable centre.
  level.cells.forEach((mask,i)=>{
    if(i===level.goal)return
    if ((mask & (mask-1))===0 && i!==level.start) {
      const p=point(level,i), rotation=turns[Math.log2(mask)]
      const x=p.x-Math.sin(rotation)*2, z=p.z+Math.cos(rotation)*2
      for(const d of [-.47,.47]) a('pole','satin',0x9b5132,x+d*Math.cos(rotation),.53,z+d*Math.sin(rotation),.064,1.1,.064)
      a('block','satin',0xe45536,x,1.08,z,1.52,.43,.16,0,-rotation)
      a('block','satin',vanilla,x,1.08,z,.78,.13,.18,0,-rotation)
    }
    const {x,z}=point(level,i)
    for(let j=0;j<4;j++){
      if(mask & 1<<j) continue
      if(i!==level.start && random()<.64)continue
      const angle=turns[j]
      const cx=x+Math.sin(angle)*3.13, cz=z-Math.cos(angle)*3.13
      const s=i===level.start?1.36:.94
      a('ball','stone',0xffcb97,cx,-.88,cz,1.12,1.02,1.13)
      tuft(trees,cx,.07,cz,s,i%2===0?0xff5d65:vanilla)
    }
  })
  coves.build(parent)
  const canopy = new T.Group()
  trees.build(canopy)
  canopy.userData.animate=windmills(canopy,geo,mats,rotors)
  parent.add(canopy)
  return canopy
}

export function tower(level,geo,mats,parent){
  const {x,z}=point(level,level.goal)
  const b=new Batch(geo,mats), a=b.add.bind(b)
  const red=0xff4439, navy=0x13557b
  // Ringed tapered lighthouse with curved eaves and four portholes.
  for(let i=0;i<5;i++) {
    const rt=1.68-i*.139
    const key='tier'+i
    geo[key]??=new T.CylinderGeometry(rt-.139,rt,1.81,36)
    a(key,'satin',i%2?red:0xfff5dc,x,.9+i*1.8,z,1)
    if(i%2===0)for(const t of turns){
      const u=Math.sin(t),v=Math.cos(t)
      a('cylinder','satin',navy,x+u*(rt-.02),.98+i*1.8,z+v*(rt-.02),.39,.16,.39,Math.PI/2,t)
      a('cylinder','gloss',0x40d3ed,x+u*(rt+.07),.98+i*1.8,z+v*(rt+.07),.275,.05,.275,Math.PI/2,t)
    }
  }
  function drum(y,r,h,c,m='satin'){
    a('cylinder',m,c,x,y,z,r,h,r)
  }
  drum(.23,1.84,.46,navy);drum(9,1.69,.38,navy);drum(9.19,1.76,.17,vanilla)
  drum(10.3,.93,2.1,0xffed79,'light')
  for(let j=0;j<12;j++){
    const u=Math.cos(j*TAU/12),v=Math.sin(j*TAU/12)
    a('pole','satin',navy,x+u*1.51,9.75,z+v*1.51,.048,1,.048)
    if(j%2===0)a('pole','satin',navy,x+u*.94,10.22,z+v*.94,.07,2.2,.07)
  }
  a('hoops','satin',red,x,10.2,z,1.52,1.52,.86,Math.PI/2)
  drum(11.26,1.42,.26,navy)
  a('ball','gloss',red,x,11.47,z,1.46,1.02,1.46)
  drum(12.96,.074,1.65,navy)
  a('ball','gloss',0xffc134,x,13.88,z,.21)
  a('block','satin',red,x+.7,13.38,z,1.36,.67,.12,0,0,.05)
  const dir=Math.log2(level.cells[level.goal])*Math.PI/2
  const u=Math.sin(dir),v=-Math.cos(dir)
  for(const [offset,color,w,h] of [[1.59,navy,1.71,2.58],[1.71,mint,1.43,2.33]]){
    a('block','satin',color,x+u*offset,h/2,z+v*offset,w,h,.27,0,-dir)
    a('ball','satin',color,x+u*offset,h-.16,z+v*offset,w/2,w/2,.135,0,-dir)
  }
  a('ball','gloss',0xffc431,x+u*1.96,1.29,z+v*1.96,.14)
  b.build(parent)
}

import { Batch } from './art.js'
import * as T from 'three'
import { point } from './travel.js'

const oak=0xb16a41, cream=0xffedc0
const halfPI=Math.PI/2

// Each cell owns the junction and the three metres extending to each neighbour.
export function deck(level,geo,mats,parent,random,weather) {
  // Model one continuous sagging rope, with x stretched for the two span lengths.
  const curve = new T.QuadraticBezierCurve3(
    new T.Vector3(-1.75,0,0), new T.Vector3(0,-.44,0), new T.Vector3(1.75,0,0))
  geo.rope ??= new T.TubeGeometry(curve, 8, .043, 10)
  geo.ropeFar ??= new T.TubeGeometry(curve, 4, .043, 5)
  geo.nail = geo.pole
  geo.foot = geo.bud
  geo.trim = geo.cylinder
  geo.cap = geo.ball
  geo.capFar = geo.bud
  geo.trimFar = geo.pole
  const posts=new Set()
  const b=new Batch(geo,mats), a=b.add.bind(b)
  function post(x,z){
    const key=x+','+z
    if(posts.has(key))return
    posts.add(key)
    a('pole','satin',oak,x,-.22,z,.148,2.34,.148)
    a('pole','satin',0x824331,x,.83,z,.162,.18,.162)
    a('cylinder','gloss',0x19b8b4,x,.948,z,.166,.14,.166)
    a('cap',weather.lanterns?'light':'satin',weather.lanterns?0xffef94:0xf7bb7e,x,1.018,z,.165,weather.lanterns?.135:.045,.165)
    for(let j=0;j<2;j++)a('trim','satin',cream,x,.66+j*.089,z,.17,.079,.17)
    a('foot','satin',0x6a4631,x,.003,z,.238,.01,.238)
  }
  function span(x1,z1,x2,z2) {
    post(x1,z1);post(x2,z2)
    const length=Math.abs(x2-x1)+Math.abs(z2-z1)
    a('rope','satin',cream,(x1+x2)/2,.725,(z1+z2)/2,length/3.5,1,1,0,x1===x2?halfPI:0)
  }
  function plank(x,z,angle) {
    const tone=[0xfff6e7,0xffe5cb,0xfff4db,0xf0dec3,0xffeeee,0xffffff][Math.floor(random()*6)]
    a('plank','wood',tone,x,-.095,z,1+random()*.008,1,1,0,angle)
    for(const sign of [-1,1]) {
      const offset=1.72*sign
      a('nail','satin',0x966647,x+Math.cos(angle)*offset,.001,z+Math.sin(angle)*offset,.036,.009,.036)
    }
  }
  level.cells.forEach((mask,i)=>{
    const {x,z}=point(level,i)
    const sideways = !(mask & 5)
    const dir=sideways?halfPI:0
    for(let j=0;j<8;j++){
      const u=j*.5-1.75
      plank(x+(sideways?u:0),z+(sideways?0:u),dir)
    }
    a('box','satin',oak,x,-.28,z,3.93,.29,3.93)
    for(const [bit,dx,dz] of [[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]]) {
      const sx=x+dx*2,sz=z+dz*2
      if(mask&bit) {
        a('box','satin',oak,x+dx*3.5,-.28,z+dz*3.5,dx?3:3.93,.29,dx?3.93:3)
        for(let j=0;j<6;j++)plank(sx+dx*(j*.5+.25),sz+dz*(j*.5+.25),dx?halfPI:0)
        for(const s of [-2,2])span(sx+dz*s,sz+dx*s,x+dx*5+dz*s,z+dz*5+dx*s)
      } else span(sx-dz*2,sz-dx*2,sx+dz*2,sz+dx*2)
    }
  })
  b.build(parent)
}

import * as T from 'three'
import { Batch, rng, TAU } from './art.js'
import { seaAndSky } from './environment.js'
import { shoreline } from './shore.js'
import { scenes } from './weather.js'
import { balloon } from './balloon.js'
import { palm, tuft, tower } from './islands.js'
import { updateStatic } from './lod.js'

// A compact waterfront set for the title. Kept separate from the live level,
// so the camera can never give away a maze or move the player.
export function harbor(geo,mats,bunny) {
  const scene = new T.Scene()
  const weather=scenes[0]
  scene.fog = new T.FogExp2(0xbcefff,.022)
  const camera = new T.PerspectiveCamera(44,1,.055,370)
  const key=new T.DirectionalLight(0xfff3db,2.62)
  key.position.set(-4,7,4)
  const rim=new T.DirectionalLight(0xffecaa,1.66)
  rim.position.set(3,4,-6)
  const fill=new T.HemisphereLight(0xe1f6ff,0xb5dbff,1.54)
  scene.add(key,rim,fill)
  const shore=shoreline({size:5,cells:[]})
  const environment=seaAndSky(scene,0,geo,mats,612,weather,shore,23)
  const random=rng(793)
  const air=balloon(geo,mats)
  scene.add(air)
  const port=new T.Group(), lightHouse=new T.Group()
  scene.add(port,lightHouse)
  const b=new Batch(geo,mats), a=b.add.bind(b)
  function islet(x,z,r,h,trees){
    const y=h+.08
    if(trees)shore.add(x,z,r,0)
    a('block','stone',0xe89960,x,h*.5-1,z,1.88*r,h+2,1.88*r)
    a('block','stone',0xffdda8,x,h-.45,z,1.96*r,.69,1.96*r)
    a('block','grass',0xd1fff4,x,h-.18,z,2*r,.54,2*r)
    for(let i=0;i<12;i++){
      const t=i*TAU/12,u=Math.sin(t),v=Math.cos(t)
      a('ball','grass',i%2?0x89e3c7:0xc5ffd2,x+u*r*.84,h-.08,z+v*r*.84,r*.19,r*.11,r*.19)
      const s=.21+random()*.48
      a('bud','stone',0xffe8bb,x+u*r*1.1,-1.06,z+v*r*1.1,s*1.4,s*1.85,s)
      if(i%2===0)tuft(b,x+u*r*.68,y,z+v*r*.68,r*.39,i%3===0?0xff613e:0xfffffa)
    }
    for(let i=0;i<trees;i++)palm(b,x+(i?-.22:.17)*r,y,z+(i?.2:0)*r,r*(i?1.13:1.79),.32,i?3.5:-.4)
  }
  islet(-11,-13.8,3.4,.42,2)
  islet(-8.9,-22,2.85,.78,1)
  islet(12.6,-13,3.28,.22,2)
  islet(17,-23,4.5,.77,1)
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const height=1.6+random()*(side>0?2.45:5.5)
      const x=(8+i*3)*side
      a('block','stone',0xffbb7a,x,height*.46-1,-27+i,4.7,height+1.5,5,0,.21,side*.07)
      a('ball','grass',0xacffdb,x,height-.6,-27+i,2.47,.79,2.9)
    }
  }
  b.build(scene,false)
  islet(0,0,3.4,.43,0)
  b.build(lightHouse,false)
  const beacon = new T.Group()
  tower({size:1,goal:0,cells:[4]},geo,mats,beacon)
  beacon.position.y=.48
  lightHouse.add(beacon)
  // Sun-warmed timber landing, lashings, brass studs and a slack rope.
  const rope=new T.QuadraticBezierCurve3(new T.Vector3(0,0,0),new T.Vector3(1.05,-.46,0),new T.Vector3(2.1,0,0))
  geo.portRope=new T.TubeGeometry(rope,18,.035,8)
  for(let i=0;i<11;i++){
    const z=i*.485-1.31
    a('plank','wood',[0xfff5ea,0xffede3,0xffe4cc,0xfce3d1][i%4],0,-.095,z,.66,1,.97)
    for(const s of [-1,1])a('pole','satin',0x905d43,s*1.16,.001,z,.024,.009,.024)
  }
  for (const x of [-1.05,1.05]){
    a('cylinder','satin',0x9a5130,x,-.2,-1.21,.137,1.82,.137)
    a('cylinder','satin',0x0abcb4,x,.721,-1.21,.148,.117,.148)
    a('ball','satin',0xffc367,x,.784,-1.21,.142,.047,.142)
    for(let i=0;i<3;i++) a('hoops','satin',0xfff5dc,x,.405+i*.059,-1.21,.145,.145,.145,Math.PI/2)
  }
  a('portRope','satin',0xfff2d0,-1.05,.484,-1.21,1)
  b.build(port,false)
  const contact=new T.Mesh(new T.CircleGeometry(1,56),
    new T.MeshBasicMaterial({color:0x763b1f,transparent:true,opacity:.27,depthWrite:false}))
  contact.rotation.x=-Math.PI/2
  contact.scale.set(.51,.25,1)
  contact.position.set(.04,.008,-.022)
  port.add(contact)
  const leaves=new T.Group(), fringe=new T.Group()
  palm(b,2.5,-.62,-2.48,3.98,.42,2.73)
  b.build(leaves,false)
  scene.add(leaves)
  for (let i=0;i<6;i++){
    const x=1.33+random()*.4
    a('ball','grass',0x77ddb1,x,-.32,1.5-i*.62,.54,.44,.48)
    tuft(b,x,.12,1.5-i*.62,.61+random()*.19,[0xff5d42,0xfff8ef,0xffaa15][i%3])
  }
  b.build(fringe,false)
  scene.add(fringe)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  return function draw(renderer,time,width,height){
    const t=reduced.matches ? .2 : time
    const aspect=width/height, portrait=aspect<.96
    const depth=portrait?5.16:3.71
    camera.fov=portrait?50:44
    camera.aspect=aspect
    camera.position.set(.028*Math.sin(t*.39),portrait?1.27:1.31,depth)
    camera.rotation.set(portrait?-.053:-.098+.003*Math.sin(t*.47),0,0)
    camera.updateProjectionMatrix()
    const frame=2*Math.tan(camera.fov*Math.PI/360)
    const u=frame*aspect
    const x=portrait?0:depth*u*.205
    port.position.x=x*1.24
    contact.position.x=.04+x-port.position.x
    fringe.position.x=portrait ? .1 : port.position.x
    leaves.position.x=(depth+1.7)*u*.55+1.5
    leaves.position.y=portrait ? 1.18 : .89
    bunny.body.position.set(x,0,0)
    bunny.body.rotation.y=portrait ? .08 : -Math.atan2(x,depth)+.095
    bunny.body.visible=true
    bunny.welcome(t)
    if(bunny.body.parent!==scene)scene.add(bunny.body)
    beacon.scale.setScalar(portrait ? .32 : .52)
    lightHouse.position.set((portrait ? -.364 : .036)*u*(depth+23),0,-23)
    air.scale.setScalar(portrait ? .68 : Math.min(.94,aspect*.61))
    air.position.set((portrait ? .326 : .339)*u*(depth+12)+.13*Math.sin(.56*t),
      (portrait ? 3.17 : 3.63)+.13*Math.sin(t*.77),-12)
    air.rotation.y=Math.atan2(-air.position.x,depth+12)
    air.rotation.z=.066*Math.sin(t*.86)
    environment(t,camera)
    updateStatic(scene,camera)
    renderer.render(scene,camera)
  }
}

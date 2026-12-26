import {shoreline} from './shore.js'
import {harbor} from './harbor.js'
import {scenes} from './weather.js'
import {updateStatic} from './lod.js'
import * as T from 'three'
import {geometrySet,loadMaterials,rng} from './art.js'
import {seaAndSky} from './environment.js'
import {orchard,tower} from './islands.js'
import {balloon} from './balloon.js'
import {makeBunny, makePaws} from './bunny.js'
import {deck} from './deck.js'
import {point} from './travel.js'
import {rewards} from './coins.js'

export async function createWorld(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  const camera = new T.PerspectiveCamera(65,1,.055,370)
  const mapCam = new T.OrthographicCamera(-1,1,1,-1,.1,370)
  const mats=await loadMaterials(), geo=geometrySet(mats)
  const paws=makePaws(),bunny=makeBunny()
  const drawHome=harbor(geo,mats,bunny)
  camera.add(paws.group)
  const fill=new T.DirectionalLight(0xfff5dc,0)
  fill.position.set(1,2,3)
  camera.add(fill,fill.target)
  let scene, reward, canopy, air, environment, extent=0, goal, start, light, index
  function load(level,id,coins){
    if(scene){
      scene.remove(camera,bunny.body)
      scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
      light.shadow.dispose()
      environment.dispose()
    }
    index=id
    const weather=scenes[id]
    scene=new T.Scene()
    scene.fog=new T.FogExp2(weather.haze,.014)
    extent=(level.size-1)*10
    const center=extent/2,rand=rng(level.seed)
    start=point(level,level.start)
    goal=point(level,level.goal)
    light=new T.DirectionalLight(weather.sun,weather.intensity)
    light.position.set(center-36,57,center+21)
    light.target.position.set(center,0,center)
    const span=extent*.71+10
    Object.assign(light.shadow.camera,{left:-span,right:span,bottom:-span,top:span,near:.5,far:150})
    light.shadow.camera.updateProjectionMatrix()
    light.castShadow=true
    light.shadow.mapSize.set(2048,2048)
    light.shadow.bias=-.00018
    light.shadow.normalBias=.027
    light.shadow.radius=2.2
    const hemi=new T.HemisphereLight(weather.fill,weather.bounce,weather.ambient)
    const bounce=new T.DirectionalLight(0xbbeeff,weather.night?.17:.5)
    bounce.position.set(6,3,-6)
    scene.add(light,light.target,hemi,bounce,camera,bunny.body)
    const shore=shoreline(level)
    environment=seaAndSky(scene,center,geo,mats,level.seed,weather,shore)
    deck(level,geo,mats,scene,rand,weather)
    canopy=orchard(level,geo,mats,scene,rand,id,shore.add)
    tower(level,geo,mats,scene)
    air=balloon(geo,mats)
    air.scale.setScalar(2.26)
    scene.add(air)
    reward=rewards(coins,geo,mats,scene)
    renderer.shadowMap.needsUpdate=true
    resize()
  }
  let aspect=1, width=1, height=1
  function resize() {
    width=window.innerWidth;height=window.innerHeight;aspect=width/height
    renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2700000/(width*height))))
    renderer.setSize(width,height,false)
    camera.aspect=aspect
    camera.updateProjectionMatrix()
    // On short landscape screens the map buttons sit beside the board.
    const sideControls=height<=570 && width>=540 && aspect>=1.5
    const mapSize=sideControls?Math.min(width-272,height-24):Math.min(width-48,height-188)
    const half=(extent/2+4)*height/Math.max(120,mapSize)
    const center=extent/2
    Object.assign(mapCam,{left:-half*aspect,right:half*aspect,top:half,bottom:-half})
    mapCam.position.set(center,145,center+10)
    mapCam.lookAt(center,0,center)
    mapCam.updateProjectionMatrix()
    mapCam.updateMatrixWorld()
    paws.setAspect(aspect)
  }
  function project({x,z},y=0){
    const v=new T.Vector3(x,y,z).project(mapCam)
    return [(v.x+1)*width/2, (1-v.y)*height/2]
  }
  function draw(t,dt,p,mode,winTime) {
    if(mode==='home'){
      drawHome(renderer,t,width,height)
      return
    }
    if(bunny.body.parent!==scene)scene.add(bunny.body)
    const map=mode==='map',win=mode==='win'
    const eye=map?mapCam:camera
    canopy.visible=!map
    if(!map)canopy.userData.animate?.(t)
    air.visible=!map
    scene.fog.density=map?0:.015
    const v=Math.max(.42,Math.min(1,aspect/1.45))
    const offset=[6.25,-4.2,4.8,-4.8,-5,3,-3.8,2.6,0,-5.5,1.7,-4,2.2,-3,4.2][index]
    air.position.set(start.x+offset*Math.max(.74,v)+.54*Math.sin(t*.28+index),12.2+.28*Math.sin(t*.72),start.z-29)
    air.rotation.y=Math.atan2(start.x-air.position.x,start.z-air.position.z)
    environment(t,eye)
    reward.update(t,dt,p,map||win)
    bunny.body.visible=win
    paws.update(t,p.phase,win||map?0:p.speed)
    fill.intensity=win?1.7:map?1.3:scenes[index].night?.52:.14
    if(win) {
      const u=Math.sin(p.finishAngle), z=Math.cos(p.finishAngle)
      bunny.body.position.set(goal.x+u*3.4,0,goal.z+z*3.4)
      bunny.body.rotation.y=p.finishAngle
      bunny.cheer(winTime)
      camera.position.set(goal.x+u*6.45,1.16,goal.z+z*6.45)
      camera.lookAt(bunny.body.position.x,height<570?.23:.50,bunny.body.position.z)
      camera.fov=height<570?69:61
    } else {
      const sway=Math.sin(p.phase)*.029*p.speed
      camera.position.set(p.x+Math.cos(p.yaw)*sway,1.61+.038*Math.sin(p.phase*2)*p.speed+.006*Math.sin(t*2),p.z-Math.sin(p.yaw)*sway)
      camera.rotation.set(p.pitch+.003*Math.sin(p.phase*2)*p.speed,p.yaw,-sway*.24,'YXZ')
      camera.fov=(aspect<1?73:63)+p.speed*3.6
    }
    camera.updateProjectionMatrix()
    updateStatic(scene,eye)
    renderer.render(scene,eye)
  }
  return {load,draw,resize,project,burst:(...args)=>reward.burst(...args),stats:renderer.info}
}

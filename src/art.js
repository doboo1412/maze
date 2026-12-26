import * as T from 'three'
import { partition } from './lod.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const TAU = Math.PI*2
export function rng(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
const loader = new T.TextureLoader()
export async function loadMaterials() {
  const plain = opts => new T.MeshStandardMaterial(opts)
  const mats = {
    satin:plain({roughness:.62}), gloss:plain({roughness:.29}), 
    light:new T.MeshBasicMaterial(), mist:new T.MeshLambertMaterial(),
    gold:plain({metalness:.29,roughness:.28,emissive:0xff9900,emissiveIntensity:.42}),
  }
  await Promise.all(['wood','grass','stone'].map(async kind => {
    const [map,normalMap,roughnessMap] = await Promise.all(['color','normal','rough'].map(async type => {
      const tx = await loader.loadAsync('/textures/'+kind+'-'+type+'.webp')
      tx.wrapS = tx.wrapT = T.RepeatWrapping
      tx.anisotropy = 8
      if (type==='color') tx.colorSpace = T.SRGBColorSpace
      const r = kind==='wood' ? [1.3,.18] : [2.3,1.65]
      tx.repeat.set(...r)
      return tx
    }))
    const n = kind === 'wood' ? 1.05 : .36
    mats[kind] = plain({map,normalMap,roughnessMap,normalScale:new T.Vector2(n,n)})
    if(kind==='wood') mats.wood.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        #ifdef USE_INSTANCING
          vec2 offset = fract(instanceMatrix[3].xz * mat2(.491,.315,.731,.391));
          vMapUv += offset; vNormalMapUv += offset; vRoughnessMapUv += offset;
        #endif`)
    }
  }))
  return mats
}

function frond() {
  // A broad curved leaf with a raised midrib.
  const pos = [], idx = []
  for (let i=0;i<=10;i++) {
    const t = i/10, w = .195 * Math.sin(t*Math.PI)**.65
    for(let j=-1;j<=1;j++) pos.push(j*w, .52*Math.sin(t*Math.PI*.94)-.15*t + (j===0?.46*w:0), t)
    if(i>0) for(let j=0;j<2;j++) {
      const a=3*i+j
      idx.push(a-3,a,a-2,a-2,a,a+1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos,3))
  const colors=pos.map((_,i)=>.52+.48*Math.sqrt(Math.floor(i/9)/10))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx);g.computeVertexNormals()
  return g
}
export function geometrySet(mats) {
  mats.leaf = new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.52,vertexColors:true})
  const geo = {
    ball:new T.SphereGeometry(1,16,11), bud:new T.SphereGeometry(1,9,6),
    globe:new T.SphereGeometry(1,32,22), cylinder:new T.CylinderGeometry(1,1,1,16),
    pole:new T.CylinderGeometry(1,1,1,10), cone:new T.CylinderGeometry(.65,1,1,24),
    tip:new T.ConeGeometry(1,1,20), box:new T.BoxGeometry(1,1,1),
    block:new RoundedBoxGeometry(1,1,1,2,.19),
    plank:new RoundedBoxGeometry(4,.19,.493,1,.04),
    ring:new T.TorusGeometry(1,.22,10,40), hoops:new T.TorusGeometry(1,.09,6,20),
    leaf:frond()
  }
  // End grain and bevel contact tint on each plank.
  const p=geo.plank.attributes.position, c=[]
  for(let i=0;i<p.count;i++) {
    const shade = (Math.abs(p.getX(i))>1.95?.83:1) * (p.getY(i)<.09?.78:1)
    c.push(shade,shade,shade)
  }
  geo.plank.setAttribute('color',new T.Float32BufferAttribute(c,3))
  mats.wood.vertexColors=true
  return geo
}
const dummy = new T.Object3D(), up = new T.Vector3(0,1,0)
const vec = new T.Vector3()
export class Batch {
  constructor(geo,mats) {
    this.geo=geo;this.mats=mats;this.data=new Map()
  }
  add(shape,mat,color,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0) {
    dummy.position.set(x,y,z); dummy.scale.set(w,h,d)
    dummy.rotation.set(rx,ry,rz,'YXZ')
    this.record(shape,mat,color)
  }
  line(a,b,r,color,mat='satin',shape='pole') {
    vec.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    dummy.position.set(...a).addScaledVector(vec,.5)
    dummy.scale.set(r,vec.length(),r)
    dummy.quaternion.setFromUnitVectors(up,vec.normalize())
    this.record(shape,mat,color)
  }
  record(shape,mat,color) {
    const key=shape+':'+mat
    if(!this.data.has(key))this.data.set(key,{shape,mat,items:[]})
    dummy.updateMatrix()
    this.data.get(key).items.push([dummy.matrix.clone(),new T.Color(color)])
  }
  build(parent,shadow=true) {
    for(const {shape,mat,items} of this.data.values()){
      const mesh=new T.InstancedMesh(this.geo[shape],this.mats[mat],items.length)
      items.forEach(([mx,c],i)=>{mesh.setMatrixAt(i,mx);mesh.setColorAt(i,c)})
      mesh.castShadow=shadow && mat!=='light'
      mesh.receiveShadow=mat!=='light'
      mesh.name=shape+'-'+mat
      parent.add(mesh)
      if(mesh.castShadow || mat==='mist' || mat==='cloud') partition(parent,mesh,shape,this.geo)
    }
    this.data.clear()
  }
}

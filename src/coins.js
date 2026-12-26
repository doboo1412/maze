import * as T from 'three'
import { TAU } from './art.js'

function starShape() {
  const s=new T.Shape()
  for(let i=0;i<10;i++){
    const r=i%2?.48:1, t=i*TAU/10
    const x=Math.sin(t)*r, y=Math.cos(t)*r
    if(i===0)s.moveTo(x,y)
    else s.lineTo(x,y)
  }
  s.closePath()
  return s
}
const starGeo=new T.ExtrudeGeometry(starShape(),{depth:.12,bevelThickness:.075,bevelSize:.057,bevelSegments:2})
const rim=new T.TorusGeometry(.287,.04,9,36)
const disk=new T.CylinderGeometry(.318,.318,.099,32)
const shadow=new T.CircleGeometry(.27,20)
const shadeMat=new T.MeshBasicMaterial({color:0x722f1c,transparent:true,opacity:.23,depthWrite:false})
const matrix=new T.Object3D()
const getMatrix = (x,y,z,s,rx=0,ry=0,rz=0) => {
  matrix.position.set(x,y,z);matrix.scale.setScalar(s)
  matrix.rotation.set(rx,ry,rz,'YXZ');matrix.updateMatrix()
  return matrix.matrix
}
export function rewards(list,geo,mats,parent) {
  function instances(shape,mat,color,count=list.length){
    const mesh=new T.InstancedMesh(shape,mat,count)
    if(color) for(let i=0;i<count;i++) mesh.setColorAt(i,new T.Color(color))
    mesh.frustumCulled=false
    parent.add(mesh)
    return mesh
  }
  const bases=instances(shadow,shadeMat)
  const faces=instances(disk,mats.gold,0xffaf08)
  const rims=instances(rim,mats.gold,0xffdf31)
  const stars=instances(starGeo,mats.gold,0xffef64)
  const gleam=instances(geo.bud,mats.light,0xffffeb,2*list.length)
  const dust=instances(geo.bud,mats.light,null,160)
  const glitter=instances(starGeo,mats.light,null,50)
  const sparks=[]
  function burst(x,y,z) {
    for(let i=0;i<30;i++) {
      const angle=i*2.4, v=1+Math.random()*1.8
      sparks.push({x,y,z,dx:Math.cos(angle)*v,dy:Math.random()*4,dz:Math.sin(angle)*v,
        age:0,star:i%4===0,r:.02+Math.random()*.048,color:new T.Color([0xfff575,0xffb32a,0xffffff][i%3])})
    }
  }
  function update(t,dt,player,hidden) {
    let n=0
    for(const {x:cx,z,taken,offset=0} of list) {
      const x=cx+offset
      const d=Math.hypot(player.x-x,player.z-z)
      if(taken || hidden || d>=17)continue
      const scale=Math.min(1,(17-d)/5)
      const y=.97+.09*Math.sin(t*2.8+x+z)
      const angle=Math.atan2(player.x-x,player.z-z)+Math.sin(t*2+x+z*.15)*.68
      const u=Math.sin(angle),v=Math.cos(angle)
      faces.setMatrixAt(n,getMatrix(x,y,z,scale,Math.PI/2,angle))
      rims.setMatrixAt(n,getMatrix(x+u*.054*scale,y,z+v*.054*scale,scale,0,angle))
      stars.setMatrixAt(n,getMatrix(x+u*.057*scale,y,z+v*.057*scale,.184*scale,0,angle))
      bases.setMatrixAt(n,getMatrix(x,.013,z,scale*(.9+.07*Math.sin(t*2.8+x+z)),-Math.PI/2))
      const s=scale*.123*Math.pow(.5+.5*Math.sin(t*4+z),4)
      for(let j=0;j<2;j++){
        getMatrix(x+v*.24+u*.11,y+.22,z-u*.24+v*.11,s,0,angle,j*Math.PI*.5)
        matrix.scale.set(s*.18,s,s*.18);matrix.updateMatrix()
        gleam.setMatrixAt(2*n+j,matrix.matrix)
      }
      n++
    }
    for(const mesh of [bases,faces,rims,stars,gleam]) {
      mesh.count=mesh===gleam?2*n:n
      mesh.instanceMatrix.needsUpdate=true
    }
    glitter.count=dust.count=0
    for(let j=sparks.length-1;j>=0;j--){
      const p=sparks[j], a=p.age+=dt
      if(a>.72){sparks.splice(j,1);continue}
      const mesh=p.star?glitter:dust
      if(hidden || mesh.count>=mesh.instanceMatrix.count) continue
      const x=p.x+p.dx*a, z=p.z+p.dz*a
      // Ease particles away as the running camera crosses the burst.
      const fade=Math.min(1,(Math.hypot(x-player.x,z-player.z)-.34)/.55)
      if(fade<=0)continue
      const s=p.r*(1-(a/.72)**2)*fade
      mesh.setMatrixAt(mesh.count,getMatrix(x,p.y+p.dy*a-4*a*a,z,s*(p.star?2:1),0,player.yaw,a*7))
      mesh.setColorAt(mesh.count++,p.color)
    }
    for(const m of [dust,glitter])if(m.count){m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}
  }
  return {update,burst}
}

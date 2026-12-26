import { DataTexture, LinearFilter } from 'three'
import { point } from './travel.js'

// Precompute two distance fields at load time. R is proximity to land, G is bridge shade.
export function shoreline(level) {
  const size=768, span=(level.size-1)*10+32
  const data=new Uint8Array(size*size*4)
  const resolution=size/span
  function stamp(x,z,w,h,angle,channel,falloff) {
    const centerX=(x+16)*resolution, centerZ=(z+16)*resolution
    const radius=(Math.hypot(w,h)+falloff)*resolution
    const sine=Math.sin(angle),cosine=Math.cos(angle)
    const endX=Math.min(size,Math.ceil(centerX+radius)),endZ=Math.min(size,Math.ceil(centerZ+radius))
    const round=channel===0?.46:.14
    for(let i=Math.max(0,Math.floor(centerZ-radius));i<endZ;i++){
      for(let j=Math.max(0,Math.floor(centerX-radius));j<endX;j++){
        const dx=(j+.5-centerX)/resolution, dz=(i+.5-centerZ)/resolution
        const u=Math.max(0,Math.abs(dx*cosine-dz*sine)-w+round)
        const v=Math.max(0,Math.abs(dx*sine+dz*cosine)-h+round)
        const dist=Math.max(0,Math.sqrt(u*u+v*v)-round)
        const k=4*(i*size+j)+channel
        data[k]=Math.max(data[k],255*(1-dist/falloff))
      }
    }
  }
  level.cells.forEach((mask,i)=>{
    const {x,z}=point(level,i)
    stamp(x+.7,z-.4,2,2,0,1,1.3)
    if(mask&2)stamp(x+5.7,z-.4,4,2,0,1,1.3)
    if(mask&4)stamp(x+.7,z+4.6,2,4,0,1,1.3)
  })
  const texture=new DataTexture(data,size,size)
  texture.magFilter=texture.minFilter=LinearFilter
  texture.needsUpdate=true
  return {texture,span,add:(x,z,r,angle)=>stamp(x,z,r*.94,r*.94,angle,0,1.58)}
}

import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const cream = 0xfff6dc, coral = 0xff5142, mango = 0xff8a21, lemon = 0xffd634
const mint = 0x12bf97, jade = 0x00878b, ink = 0x194870
const quarter = Math.PI / 2

// All measurements use the island's centre and grass line as the origin.
export function landmark(b, type, x, y, z, scale = 1, rotors) {
  function add(shape, color, u, v, w, sx, sy, sz, roll = 0, yaw = 0, pitch = 0, mat = 'satin') {
    b.add(shape, mat, color, x+u*scale, y+v*scale, z+w*scale, sx*scale, sy*scale, sz*scale,
      pitch, yaw, roll)
  }
  function drum(color, h, r, height, shape = 'cylinder') {
    add(shape, color, 0,h,0, r,height,r)
  }
  // Work in the local plane of each side. Positive depth points outward.
  function side(yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw)
    return (shape, color, u, h, depth, sx, sy, sz, roll = 0) =>
      add(shape, color, u*c+depth*s, h, depth*c-u*s, sx,sy,sz, roll,yaw)
  }
  if (type === 5) {
    mill(add, drum, side)
    b.geo.sails ??= sailsGeometry(b.geo)
    b.mats.sails ??= Object.assign(b.mats.satin.clone(), {vertexColors:true})
    const cy = y+3.56*scale, cz = z+1.31*scale
    if (rotors) rotors.push({x, y:cy, z:cz, scale, speed:.31+.035*Math.sin(x+z)})
    else b.add('sails','sails',0xffffff, x,cy,cz, scale,scale,scale, 0,0,.67)
  }
  if (type === 6) postOffice(add, drum, side)
  if (type === 7) lemonade(add, drum, side)
}

function mill(add, drum, side) {
  drum(cream, 1.72, 1.26, 3.5, 'cone')
  drum(jade, .12, 1.34, .34)
  drum(mint, .35, 1.28, .15)
  drum(jade, 3.39, 1.13, .17)
  drum(mint, 3.78, 1.07, 1.07, 'ball')
  drum(lemon, 4.75, .16, .17, 'ball')
  for (let j = 0; j < 4; ++j) {
    const face = side(j*quarter)
    face('ball', jade, 0,1.48,1.03, .43,.49,.13)
    face('ball', 0x64dff3, 0,1.48,1.09, .34,.39,.12)
    face('block', mint, 0,1.06,1.10, .99,.15,.25)
  }

  add('cylinder', ink, 0,3.56,.92, .24,.87,.24, 0,0,quarter)
  add('ball', jade, 0,3.56,1.34, .40,.40,.24)
  add('ball', lemon, 0,3.56,1.54, .245,.245,.14, 0,0,0, 'gloss')
}

// Merge the four sails once. Their pivot remains at the origin so rotation
// never changes the bounding sphere, even between widely spaced mills.
function sailsGeometry(geo) {
  const parts = []
  function part(shape, color, radius, w,h,d, angle) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone()
    g.scale(w,h,d).translate(0,radius,0).rotateZ(angle)
    const colors = new Float32Array(3*g.attributes.position.count)
    const paint = new T.Color(color)
    for (let i=0;i<colors.length;i+=3) paint.toArray(colors,i)
    g.setAttribute('color', new T.BufferAttribute(colors,3))
    parts.push(g)
  }
  for (let j=0;j<4;j++) {
    part(geo.pole, mango, .51, .085,.83,.085, j*quarter)
    part(geo.block, 0xff6a1a, 1.43, .58,1.73,.19, j*quarter)
    part(geo.block, cream, 1.85, .59,.19,.205, j*quarter)
  }
  return mergeGeometries(parts)
}

export function windmills(canopy, geo, mats, rotors) {
  if (!rotors.length) return () => {}
  const sails = new T.InstancedMesh(geo.sails, mats.sails, rotors.length)
  sails.name = 'Windmill sails'
  sails.instanceMatrix.setUsage(T.DynamicDrawUsage)
  sails.receiveShadow = true
  canopy.add(sails)
  const matrix = new T.Matrix4()
  function animate(t) {
    if (!canopy.visible) return
    for (let i=0;i<rotors.length;i++) {
      const {x,y,z,scale,speed} = rotors[i]
      const angle = .67 - speed*t
      const c = scale*Math.cos(angle), s = scale*Math.sin(angle)
      matrix.set(c,-s,0,x, s,c,0,y, 0,0,scale,z, 0,0,0,1)
      sails.setMatrixAt(i,matrix)
    }
    sails.instanceMatrix.needsUpdate = true
  }
  animate(0)
  return animate
}

function postOffice(add, drum, side) {
  drum(0xffb08b, 1.14, 1.25, 2.35)
  drum(coral, .17, 1.32, .34)
  // Seven shell ribs fan out from the hinge over the door.
  for (let j = -3; j <= 3; ++j) {
    const t = j*.29, d = 1.68 - .065*Math.abs(j)
    add('ball', j%2 ? 0xffd2af : cream, -d*Math.sin(t),1.09+d*Math.cos(t),0,
      .54,d+.10,1.12-.09*Math.abs(j), t)
  }
  for (const yaw of [0, Math.PI]) {
    const face = side(yaw)
    face('box', jade, 0,.82,1.16, 1.32,1.64,.31)
    face('box', mint, 0,.82,1.28, 1.08,1.64,.15)
    const dir = Math.cos(yaw)
    add('cylinder', jade, 0,1.63,1.16*dir, .66,.30,.66, 0,0,quarter)
    add('cylinder', mint, 0,1.63,1.28*dir, .54,.14,.54, 0,0,quarter)
    face('block', coral, 0,1.32,1.43, 1.01,.48,.19)
    face('box', ink, 0,1.35,1.54, .73,.11,.025)
    face('bud', lemon, .33,.81,1.37, .11,.11,.11)
    face('ball', 0xfffaff, 0,2.56,1.03, .28,.28,.28)
  }
  // Envelope signs on the narrow sides of the shell.
  for (const yaw of [quarter, -quarter]) {
    const face = side(yaw)
    face('block', coral, 0,1.01,1.19, 1.42,.98,.19)
    face('block', cream, 0,1.01,1.30, 1.24,.79,.09)
    for (const dir of [-1,1])
      face('box', coral, .29*dir,1.18,1.35, .74,.084,.04, dir*.58)
    face('bud', lemon, 0,.96,1.36, .13,.13,.07)
  }
}

function lemonade(add, drum, side) {
  drum(0xfda822, .46, 1.08, .53, 'ball')
  drum(lemon, 1.74, 1.08, 2.60)
  drum(lemon, 3.04, 1.08, .90, 'ball')
  drum(mango, 3.89, .53, .64)
  drum(jade, 4.15, .61, .14)
  drum(mint, 4.32, .67, .29)
  drum(cream, 4.47, .58, .06)
  drum(cream, 1.83, 1.10, 1.72)
  drum(mint, 1.83, 1.12, 1.51)
  for (let j = 0; j < 4; ++j) {
    const face = side(j*quarter)
    face('ball', cream, 0,1.79,1.09, .53,.41,.13, .53)
    face('ball', lemon, 0,1.79,1.16, .46,.34,.13, .53)
    face('bud', jade, .30,2.19,1.09, .115,.246,.058, -1.32)
    face('bud', cream, -.46,2.23,1.04, .092,.092,.06)
    face('bud', cream, -.62,2.08,.94, .056,.056,.04)
  }
  // Candy-striped drinking straw with a bent elbow.
  for (let i = 0; i < 4; ++i)
    drum(i%2 ? cream : coral, 4.60+i*.21, .126, .21)
  drum(coral, 5.33, .13, .13, 'ball')
  const bend = 1.04
  for (let i = 0; i < 5; ++i) {
    const d = (i+.5)*.218
    add('cylinder', i%2 ? coral : cream, Math.sin(bend)*d,5.33+Math.cos(bend)*d,0,
      .126,.218,.126, -bend)
  }
  add('cylinder', ink, Math.sin(bend)*1.09,5.33+Math.cos(bend)*1.09,0, .092,.008,.092,-bend)
}

import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const cream = 0xfff8e9, pink = 0xff9e9b, orange = 0xff9029, leather = 0xd8541d
const gold = 0xffbd41, mint = 0x15bfab, teal = 0x097c80, blue = 0x156296, ink = 0x173857
const { PI, sin, cos } = Math

function group(parent, x, y, z) {
  const node = new T.Group()
  node.position.set(x, y, z)
  parent.add(node)
  return node
}

// One draw per rigid part. Tint the undersides with cool bounce before merging.
function part() {
  const pieces = []
  function add(geometry, color, x, y, z, [rx = 0, ry = 0, rz = 0] = []) {
    geometry.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z)
    const { normal } = geometry.attributes
    const colors = new Float32Array(normal.count * 3)
    const c = new T.Color(color)
    for (let i = 0; i < normal.count; ++i) {
      const shade = Math.max(0, -normal.getY(i))
      colors[3*i] = c.r * (1 - 0.25 * shade)
      colors[3*i+1] = c.g * (1 - 0.14 * shade)
      colors[3*i+2] = c.b
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    pieces.push(geometry)
  }
  function oval(color, x, y, z, w, h, d, rotation, segments = 16) {
    add(new T.SphereGeometry(1, segments, Math.ceil(segments * .65)).scale(w, h, d),
      color, x, y, z, rotation)
  }
  function ring(color, x, y, z, r, thickness, rotation) {
    add(new T.TorusGeometry(r, thickness, 9, 32), color, x, y, z, rotation)
  }
  function stitch(color, radius, points) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    add(new T.TubeGeometry(path, 12, radius, 6), color, 0, 0, 0)
  }
  function box(color, x, y, z, w, h, d, radius, rz = 0) {
    const geometry = new RoundedBoxGeometry(w, h, d, 2, radius)
    // RoundedBoxGeometry uses triangle soup, unlike the other primitives.
    geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i))
    add(geometry, color, x, y, z, [0, 0, rz])
  }
  function attach(parent, roughness = .73) {
    const mesh = new T.Mesh(mergeGeometries(pieces),
      new T.MeshStandardMaterial({ vertexColors: true, roughness }))
    mesh.receiveShadow = mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }
  return { oval, ring, stitch, box, attach, add }
}

// Sleeve and mitten share a local +Y axis, with the shoulder at the origin.
function arm(parent, s) {
  const p = part()
  p.oval(orange, 0, .08, 0, .083, .138, .092)
  p.ring(leather, 0, .132, 0, .075, .008, [PI / 2])
  p.ring(cream, 0, .149, 0, .078, .008, [PI / 2])
  p.oval(mint, 0, .18, 0, .098, .057, .098)
  p.ring(teal, 0, .202, 0, .079, .009, [PI / 2])
  p.oval(gold, 0, .18, .095, .025, .025, .008)
  p.oval(cream, -.005, .186, .104, .006, .006, .003)
  p.oval(cream, 0, .266, 0, .094, .092, .087, [], 24)
  p.oval(cream, -.075*s, .257, .032, .039, .054, .045, [0, 0, .36*s])
  for (const i of [-1, 0, 1]) p.oval(cream, .044*i, .312 - i*i*.012, .018, .041, .05, .055)
  return p.attach(parent)
}

function face(head) {
  const p = part(), glass = part(), eyes = part()
  p.oval(cream, 0, 0, 0, .351, .319, .32, [], 36)
  // Oversized leather helmet, cut clear of the line of sight.
  p.add(new T.SphereGeometry(1, 40, 16, 0, 2*PI, 0, 1.49).scale(.38, .348, .356),
    orange, 0, .05, -.018)
  p.oval(orange, 0, .078, -.018, .387, .05, .356, [], 36)
  p.oval(leather, 0, .155, -.019, .383, .096, .345, [], 36)
  p.box(gold, 0, .19, .318, .112, .042, .036, .016)
  for (const s of [-1, 1]) {
    // Earpieces, cheeks, glints and the paired arcs of the smile.
    p.oval(leather, .329*s, .018, -.037, .094, .163, .155)
    p.oval(orange, .362*s, .021, -.035, .079, .142, .139)
    p.oval(gold, .429*s, .023, -.025, .018, .061, .061)
    p.oval(0xff9d98, .198*s, -.102, .247, .058, .024, .014, [0, .58*s])
    eyes.oval(ink, .132*s, -.04, .295, .038, .059, .021, [0, .34*s])
    eyes.oval(0xffffff, .132*s-.006, -.02, .315, .012, .015, .007)
    eyes.oval(0xd7ffff, .132*s+.01, -.059, .313, .006, .006, .004)
    p.stitch(ink, .0065, [[0,-.092,.31],[.023*s,-.116,.303],[.045*s,-.115,.302],[.062*s,-.099,.301]])
    const tilt = [-.38, .4*s]
    p.oval(ink, .149*s, .207, .274, .15, .15, .068, tilt, 28)
    glass.ring(gold, .162*s, .224, .305, .12, .018, tilt)
    glass.oval(blue, .161*s, .222, .305, .11, .11, .046, tilt, 28)
    const lens = new T.Euler(...tilt, 0, 'YXZ')
    const glint = (x, y, z) => new T.Vector3(x, y, z).applyEuler(lens)
      .add(new T.Vector3(.161*s, .222, .305)).toArray()
    glass.oval(0x9af9ff, ...glint(-.032, .043, .04), .042, .013, .007, [...tilt, .68])
    glass.oval(0xe5ffff, ...glint(.016, .065, .036), .013, .013, .008, tilt)
  }
  p.oval(0xf57576, 0, -.08, .32, .029, .02, .016)
  p.oval(0xffdbbf, -.009, -.075, .335, .008, .004, .003)
  p.attach(head)
  glass.attach(head, .22)
  const lids = group(head, 0, -.04, 0)
  eyes.attach(lids, .32).position.y = .04
  return lids
}

function welcomeLetter(torso) {
  const p = part()
  p.box(0xe29a5e, 0, -.006, -.007, .479, .302, .051, .024)
  p.box(cream, 0, .005, .007, .474, .293, .052, .022)
  for (const s of [-1, 1]) {
    p.stitch(0xf1c698, .005, [[.214*s,-.118,.033],[.125*s,-.057,.033],[.061*s,-.019,.033]])
    p.stitch(0xd18a54, .008, [[.216*s,.12,.033],[.128*s,.057,.033],[.042*s,-.004,.033],[0,-.018,.033]])
  }
  // A domed heart-shaped wax seal with a bevel that catches the sunlight.
  const heart = new T.Shape()
  heart.moveTo(0,-.065)
  heart.bezierCurveTo(-.162,.029,-.035,.098,0,.037)
  heart.bezierCurveTo(.035,.098,.162,.029,0,-.065)
  const wax = new T.ExtrudeGeometry(heart, {
    depth:.013, bevelSize:.009, bevelThickness:.009, bevelSegments:3, curveSegments:14
  })
  wax.setIndex(Array.from({ length:wax.attributes.position.count }, (_, i) => i))
  p.add(wax, 0xff5034, 0, -.005, .043)
  p.oval(0xffc394, -.038,.03,.065, .014,.006,.004, [0,0,.56])
  // The thumb curls over the edge from the palm directly behind the letter.
  p.oval(cream, .219,-.018,-.009, .045,.059,.063)
  p.oval(cream, .19,-.008,.043, .051,.037,.032, [0,0,-.34])
  const letter = p.attach(torso, .56)
  letter.position.set(.145,.435,.365)
  letter.rotation.set(-.15,-.19,.13,'YXZ')
  letter.visible = false
  return letter
}

export function makeBunny() {
  const body = new T.Group()
  const torso = group(body, 0, 0, 0)
  const head = group(torso, 0, .994, .034)
  const eyes = face(head)
  const ears = [], arms = []
  const p = part()
  p.oval(orange, 0, .433, 0, .244, .286, .21, [], 24)
  p.oval(cream, 0, .418, .126, .177, .205, .099)
  p.box(blue, 0, .457, -.217, .476, .405, .194, .092)
  p.box(orange, 0, .523, -.28, .462, .187, .109, .051)
  p.box(cream, 0, .427, -.332, .184, .118, .022, .012)
  p.stitch(leather, .009, [[-.086,.474,-.345],[0,.418,-.345],[.086,.474,-.345]])
  p.oval(cream, 0, .252, -.238, .092, .086, .094)
  for (const s of [-1, 1]) {
    const ear = group(head, .144*s, .289, -.084)
    const e = part()
    e.oval(cream, 0, .245, 0, .112, .314, .083, [], 24)
    e.oval(pink, 0, .284, .052, .066, .226, .037, [], 24)
    e.attach(ear)
    ear.rotation.z = -.35*s
    ears.push(ear)
    const shoulder = group(torso, s*.22, .518, .02)
    arm(shoulder, s)
    shoulder.rotation.z = -2.22*s
    arms.push(shoulder)
    p.stitch(blue, .031, [[s*.195,.565,-.155],[s*.19,.606,.053],[s*.143,.495,.159],[s*.111,.329,.145]])
    p.box(gold, s*.133, .43, .175, .071, .059, .029, .015, -.24*s)
    p.oval(cream, s*.12, .235, 0, .104, .141, .09)
    p.oval(orange, s*.129, .13, .048, .118, .11, .161)
    p.oval(teal, s*.129, .046, .047, .123, .046, .164)
    p.ring(cream, s*.129, .193, .006, .095, .024, [PI/2])
    p.ring(gold, s*.129, .159, .006, .097, .011, [PI/2])
  }
  p.oval(teal, 0, .642, .024, .256, .084, .229)
  p.oval(mint, 0, .678, .022, .274, .086, .246)
  p.oval(mint, -.162, .598, .186, .081, .072, .071)
  p.oval(mint, -.215, .511, .189, .06, .124, .038, [0, 0, -.63])
  p.oval(gold, -.162, .598, .247, .039, .039, .015)
  p.attach(torso)
  const letter = welcomeLetter(torso)
  // Moving parts must never be baked into the level's static shadow map.
  body.traverse(node => { if (node.isMesh) node.castShadow = false })

  function welcome(t) {
    letter.visible = true
    const breath = sin(t*2.25)
    const wave = sin(t*7.1) * (.62 + .38*cos(t*1.78))
    torso.position.y = 0
    torso.scale.y = 1 + .013*breath
    head.rotation.set(-.065+.024*cos(t*2.25), -.11+.048*sin(t*1.37), .072+.043*sin(t*1.78))
    const phase = t % 8.6
    const blink = Math.min(Math.abs(phase-1.75),Math.abs(phase-4.62),Math.abs(phase-4.94))
    eyes.scale.y = 1 - .94*Math.exp(-((blink/.066)**2))
    ears[0].rotation.z = .37 + .058*sin(t*2.25-.6) + .035*wave
    ears[1].rotation.z = -.32 - .054*sin(t*2.25-1.18)
    arms[0].position.set(-.235,.555,.055)
    arms[0].scale.y = 1.12
    arms[0].rotation.set(.31+.06*wave, 0, .68+.25*wave, 'ZXY')
    arms[1].rotation.set(1.20, 0, -1.97, 'ZXY')
  }

  function cheer(t) {
    letter.visible = false
    arms[0].position.set(-.22,.518,.02)
    arms[0].scale.y = 1
    const beat = 6.1*t, hop = Math.max(0, sin(beat))
    torso.position.y = .105 * hop
    torso.scale.y = 1 + .038 * sin(beat)
    head.rotation.set(.065 * cos(beat), .126 * sin(beat/2), .115 * cos(beat/2))
    eyes.scale.y = 1 - .94 * Math.pow(Math.max(0, cos(2.6*t - 3)), 150)
    ears[0].rotation.z = .368 + .133 * sin(beat-.9)
    ears[1].rotation.z = -.29 - .121 * sin(beat-.47)
    arms[0].rotation.set(.58, 0, .89 + .28 * cos(2*beat), 'ZXY')
    arms[1].rotation.set(.39, 0, -1.98 + .24 * sin(beat), 'ZXY')
  }
  return { body, welcome, cheer }
}

export function makePaws() {
  const root = new T.Group()
  const paws = [-1, 1].map(s => {
    const paw = arm(root, s)
    paw.castShadow = paw.receiveShadow = false
    paw.scale.setScalar(.35)
    return paw
  })
  let spacing=1
  function setAspect(aspect) {
    spacing=aspect/1.78
    for(const hand of paws)hand.scale.setScalar(aspect<1?.265:.35)
  }
  root.visible = false
  function update(t, phase, speed) {
    root.visible = speed > .01
    const raised = 1 - (1 - speed) ** 3
    for (let i = 0; i < 2; ++i) {
      const s = i * 2 - 1, reach = sin(phase)*s, lift = cos(phase)*s
      const hand = paws[i]
      hand.position.set(s*(.291 - .009*reach)*spacing, -.318 + raised*(.074 + .019*reach), -.254 - .009*lift)
      hand.rotation.set(-.37 - .083*lift, -.13*s, s*(1.1 + .054*reach + .022*sin(t*4)), 'ZXY')
    }
  }
  return { group: root, update, setAspect }
}

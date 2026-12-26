import * as T from 'three'
import { Batch, TAU } from './art.js'

const coral = 0xff522e, cream = 0xfff4d7, mint = 0x00bfab, navy = 0x113c60
const gores = 12

// A single inflated fabric panel (or its scalloped sash), instanced around Y.
function panel(sash) {
  const pos = [], idx = [], cols = 10, rows = sash ? 3 : 18
  for (let j = 0; j <= rows; ++j) {
    for (let i = 0; i <= cols; ++i) {
      const u = i / cols, v = j / rows
      const bulge = Math.sin(Math.PI * u)
      const t = sash ? -.64 - .09 * bulge + .105 * v : -1.26 + 2.81 * v
      const r = Math.cos(t) * (1 + .20 * Math.sin(t)) * (.955 + .045 * bulge)
      const a = (u - .5) * TAU / gores
      const radius = sash ? r + .01 + .005 * Math.sin(v * Math.PI) : r
      pos.push(radius * Math.sin(a), 1.12 * Math.sin(t) - .12, radius * Math.cos(a))
      if (!i || !j) continue
      const k = j * (cols + 1) + i
      idx.push(k-cols-2, k-cols-1, k, k-cols-2, k, k-1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function balloon(geo, mats) {
  geo.balloonPanel ??= panel(false)
  geo.balloonSash ??= panel(true)
  const group = new T.Group(), b = new Batch(geo, mats)
  group.name = 'Sea breeze'
  const orb = (x, y, z, w, h, d, color, roll = 0) =>
    b.add('ball', 'satin', color, x, y, z, w, h, d, 0, 0, roll)
  const rim = (y, r, color) =>
    b.add('hoops', 'satin', color, 0, y, 0, r, r, r, Math.PI / 2)

  for (let i = 0; i < gores; ++i) {
    const a = i * TAU / gores
    b.add('balloonPanel', 'satin', i % 2 ? cream : coral, 0,0,0, 1,1,1, 0,a)
    b.add('balloonSash', 'satin', mint, 0,0,0, 1,1,1, 0,a)
  }
  orb(0, .99, 0, .20, .055, .20, mint)
  b.add('cylinder', 'satin', mint, 0,-1.22,0, .245,.17,.245)
  rim(-1.16, .26, cream)
  rim(-1.30, .23, navy)

  // A flared wicker gondola with a padded rail and four taut stays.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    b.line([.35*x,-1.00,.35*z], [.29*x,-2.13,.22*z], .018, navy)
  }
  b.add('cone', 'satin', 0xe99137, 0,-2.28,0, .37,.35,.37, Math.PI)
  rim(-2.11, .37, mint)
  rim(-2.19, .345, 0xffcd64)
  rim(-2.31, .30, 0xc67134)
  rim(-2.43, .26, 0x904629)
  b.line([.28,-2.19,0], [.52,-1.47,0], .021, 0x874734)
  b.add('tip', 'satin', coral, .735,-1.66,0, .123,.48,.05, 0,0,-1.78)
  orb(.52,-1.47,0, .052,.052,.052, 0xffcd42)

  // A fledgling with a salt-white crest and a raised wing.
  orb(0,-1.88,.135, .269,.258,.235, cream)
  orb(-.05,-1.635,.12, .048,.111,.055, cream, .45)
  orb(.02,-1.64,.12, .046,.082,.055, cream, -.39)
  for (const side of [-1,1]) {
    orb(side*.11,-1.86,.35, .033,.055,.025, navy)
    orb(side*.161,-1.936,.319, .044,.022,.017, 0xff8c71)
  }
  orb(0,-1.946,.364, .098,.054,.073, 0xff9128)
  orb(-.293,-1.946,.234, .082,.187,.066, cream, .67)
  orb(.221,-2.075,.303, .079,.062,.086, cream, -.28)
  b.build(group, false)
  return group
}

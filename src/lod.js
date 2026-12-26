import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Static, world-space batches. The intact batch is also the source for the
// one-time shadow pass, so a tree behind the player can still shade the road.
const shadowLayer = 1
const batches = new WeakMap()
const frustum = new T.Frustum()
const vp = new T.Matrix4()
const localVP = new T.Matrix4()
const cutoffMeters = { nail: 26, foot: 28, trim: 65, cap: 72 }

const simplify = {
  ball: () => new T.SphereGeometry(1, 9, 6),
  bud: () => new T.SphereGeometry(1, 6, 4),
  block: () => new RoundedBoxGeometry(1, 1, 1, 1, .19),
  plank: () => {
    const box = new T.BoxGeometry(4, .19, .493)
    const colors = new Float32Array(box.attributes.position.count * 3)
    return box.setAttribute('color', new T.BufferAttribute(colors.fill(1), 3))
  },
  pole: () => new T.CylinderGeometry(1, 1, 1, 6),
  cylinder: () => new T.CylinderGeometry(1, 1, 1, 7),
  cone: () => new T.CylinderGeometry(.65, 1, 1, 8),
  leaf: full => {
    // Retain every other row of the curved frond, including its midrib.
    const indices = []
    for (let i = 6; i < full.attributes.position.count; i += 6) {
      for (const a of [i, i + 1]) indices.push(a-6, a, a-5, a-5, a, a+1)
    }
    return full.clone().setIndex(indices)
  },
}

function visibleBatch(parent, source, geometry) {
  const mesh = new T.InstancedMesh(geometry, source.material, source.count)
  mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(source.count * 3), 3)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.name = source.name
  mesh.visible = false
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  parent.add(mesh)
  return mesh
}

export function partition(parent, source, shape, geo) {
  const key = shape + 'Far'
  const cutoff = cutoffMeters[shape] ?? Infinity
  if (source.count < 16) return
  source.layers.set(shadowLayer)
  const meshes = [visibleBatch(parent, source, source.geometry)]
  if (source.castShadow && (geo[key] || simplify[shape])) {
    geo[key] ??= simplify[shape](source.geometry)
    meshes.push(visibleBatch(parent, source, geo[key]))
  }
  const sectors = new Map()
  const bounds = new T.Box3()
  const matrix = new T.Matrix4()
  if (!source.geometry.boundingBox) source.geometry.computeBoundingBox()
  for (let i = 0; i < source.count; i++) {
    source.getMatrixAt(i, matrix)
    const e = matrix.elements
    const cell = Math.floor(e[12] / 5) + ':' + Math.floor(e[14] / 5)
    if (!sectors.has(cell)) sectors.set(cell, { bounds: new T.Box3(), items: [], lod: -1 })
    const sector = sectors.get(cell)
    sector.bounds.union(bounds.copy(source.geometry.boundingBox).applyMatrix4(matrix))
    sector.items.push(i)
  }
  batches.set(source, { meshes, sectors: Array.from(sectors.values()), cutoff })
}

function select(source, { meshes, sectors, cutoff }, camera) {
  // Use local frustum planes so the cloud bank can rotate as a group.
  const parent = source.parent
  parent.updateWorldMatrix(true, false)
  frustum.setFromProjectionMatrix(localVP.multiplyMatrices(vp, parent.matrixWorld))
  let changed = false
  for (const sector of sectors) {
    let lod = -1
    if (frustum.intersectsBox(sector.bounds)) {
      const dist = sector.bounds.distanceToPoint(camera.position)
      // A small hysteresis band keeps head bob from toggling meshes.
      if (dist <= cutoff) {
        lod = meshes.length > 1 && dist > (sector.lod === 0 ? 19 : 17) ? 1 : 0
      }
    }
    if (sector.lod !== lod) changed = true
    sector.lod = lod
  }
  if (!changed) return
  // Combine all visible sectors into two draws. No uploads while the set
  // stays unchanged, even if the camera is moving.
  for (const mesh of meshes) mesh.count = 0
  for (const { items, lod } of sectors) {
    if (lod < 0) continue
    const mesh = meshes[lod]
    for (const index of items) {
      mesh.instanceMatrix.copyAt(mesh.count, source.instanceMatrix, index)
      mesh.instanceColor.copyAt(mesh.count++, source.instanceColor, index)
    }
  }
  for (const mesh of meshes) {
    mesh.visible = mesh.count > 0
    if (!mesh.visible) continue
    for (const attr of [mesh.instanceColor, mesh.instanceMatrix]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, mesh.count * attr.itemSize)
      attr.needsUpdate = true
    }
  }
}

export function updateStatic(scene, camera) {
  camera.updateMatrixWorld()
  vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  scene.traverseVisible(object => {
    if (object.isDirectionalLight && object.castShadow) object.shadow.camera.layers.enable(shadowLayer)
    const batch = batches.get(object)
    if (batch) select(object, batch, camera)
  })
}

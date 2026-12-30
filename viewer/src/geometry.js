import * as THREE from 'three'
import { pitch } from './layout.js'

// Sample a horizontal cross-section. The inside corner of ISO Enter curves
// the opposite way and the bottom half starts a quarter unit farther in.
function perimeter(w, d, r, iso, inset) {
  const x = w / 2 - inset,
    z = d / 2 - inset
  const corners = [
    [-x + r, -z + r, 2],
    [x - r, -z + r, 3],
    [x - r, z - r, 0],
  ]
  if (iso) {
    const notch = -x + pitch / 4
    corners.push([notch + r, z - r, 1], [notch - r, -inset + r, 0, -1], [-x + r, -inset - r, 1])
  } else corners.push([-x + r, z - r, 1])

  const points = []
  for (const [cx, cz, quadrant, sign = 1] of corners) {
    for (let i = 0; i <= 8; i++) {
      const a = ((quadrant + (sign * i) / 8) * Math.PI) / 2
      points.push([cx + r * Math.cos(a), cz + r * Math.sin(a)])
    }
  }
  return points
}

// Loft rounded profiles. Vertex brightness approximates occlusion deep
// between adjacent keycaps and along the seams of the case.
function loft(w, d, rows, iso = false, dish = 0) {
  const positions = [],
    uvs = [],
    colors = [],
    indices = []
  let outline
  rows.forEach(([height, inset, radius, value, scale = 1], row) => {
    outline = perimeter(w, d, radius, iso, inset)
    const count = outline.length
    outline.forEach(([px, pz], i) => {
      const x = px * scale,
        z = pz * scale
      positions.push(x, height - dish * (1 - scale * scale), z)
      uvs.push(0.5 + x / w, 0.5 - z / d)
      colors.push(value, value, value)
      if (row > 0) {
        const a = (row - 1) * count + i,
          b = (row - 1) * count + ((i + 1) % count)
        indices.push(a, a + count, b, b, a + count, b + count)
      }
    })
  })

  const start = (rows.length - 1) * outline.length
  const triangles = THREE.ShapeUtils.triangulateShape(
    outline.map((p) => new THREE.Vector2(...p)),
    [],
  )
  for (const [a, b, c] of triangles) indices.push(start + a, start + c, start + b)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  // Keep the dished face smooth across the long triangles of wide caps.
  if (dish && !iso) {
    const normal = new THREE.Vector3()
    const { position, normal: normals } = geometry.attributes
    for (let i = 8 * outline.length; i < position.count; i++) {
      normal
        .set(
          (-2 * dish * position.getX(i)) / (w / 2 - 3.2) ** 2,
          1,
          (-2 * dish * position.getZ(i)) / (d / 2 - 3.2) ** 2,
        )
        .normalize()
      normals.setXYZ(i, normal.x, normal.y, normal.z)
    }
  }
  return geometry
}

const shapes = new Map()
export function keyShape({ w, d, code }) {
  const iso = code === 'Enter'
  const id = [w, d, iso].join('/')
  if (!shapes.has(id)) {
    const rows = [
      [-1.4, 0.58, 1.4, 0.18],
      [0.5, 0.52, 1.4, 0.36],
      [2, 0.75, 1.45, 0.58],
      [7.6, 1.88, 1.7, 0.85],
      [8.14, 2.04, 1.75, 0.93],
      [8.55, 2.27, 1.8, 0.97],
      [8.82, 2.6, 1.82, 1],
      [8.93, 2.96, 1.8, 1],
      [8.94, 3.2, 1.7, 1],
    ]
    if (!iso) {
      for (let i = 1; i < 9; i++) rows.push([8.94, 3.2, 1.7, 1, 1 - i / 9])
    }
    shapes.set(id, loft(w, d, rows, iso, code === 'Space' ? -0.35 : 0.46))
  }
  return shapes.get(id)
}

export function caseShape(w, d, h, radius, bevel) {
  return loft(w, d, [
    [0, bevel, radius - bevel, 0.5],
    [0.3 * bevel, 0.3 * bevel, radius - 0.3 * bevel, 0.73],
    [bevel, 0, radius, 0.8],
    [h - bevel, 0, radius, 0.97],
    [h - 0.55 * bevel, 0.09 * bevel, radius - 0.09 * bevel, 1],
    [h - 0.29 * bevel, 0.29 * bevel, radius - 0.29 * bevel, 1],
    [h - 0.08 * bevel, 0.57 * bevel, radius - 0.57 * bevel, 1],
    [h, bevel, radius - bevel, 1],
    [h, bevel + 0.4, radius - bevel - 0.4, 1],
  ])
}

import { BufferAttribute, Vector3 } from 'three'
import { referenceRing } from './bellProfile'

export const columns = 96
export const rows = 48
export const surfaceSize = 1 + rows * columns
const lip = [Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4].map(angle => ({
  inward: (1 - Math.cos(angle)) / 2, forward: Math.sin(angle) / 2,
}))
export const vertexCount = 2 * surfaceSize + lip.length * columns
const rim = surfaceSize - columns
export const thickness: readonly number[] = Array.from({ length: rows + 1 }, (_, i) => {
  const { h } = referenceRing(i / rows)
  return 0.035 + 0.155 * (1 - h * h) ** 2.2
})

export function closeShell(indices: number[], uv: BufferAttribute) {
  const region = new BufferAttribute(new Uint8Array(vertexCount), 1)
  const outerCount = indices.length
  for (let i = 0; i < outerCount; i += 3) {
    indices.push(surfaceSize + indices[i], surfaceSize + indices[i + 2], surfaceSize + indices[i + 1])
  }
  for (let i = 0; i < surfaceSize; i++) {
    uv.copyAt(surfaceSize + i, uv, i)
    region.setX(surfaceSize + i, 1)
  }
  let start = rim
  for (let k = 0; k <= lip.length; k++) {
    const end = k === lip.length ? surfaceSize + rim : 2 * surfaceSize + k * columns
    for (let i = 0; i < columns; i++) {
      const j = (i + 1) % columns
      if (k < lip.length) {
        uv.copyAt(end + i, uv, rim + i)
        region.setX(end + i, 2)
      }
      indices.push(start + i, end + j, end + i, start + i, start + j, end + j)
    }
    start = end
  }
  return region
}

export const lipCenter = 2 * surfaceSize + columns
const innerWall = { inward: 1, forward: 0 }

// The same section offset serves both the live mesh and delayed attachment samples.
export function shellOffset(row: number, direction: { x: number, z: number }, r: number, y: number,
  dr: number, dy: number, out: Vector3, section = row === rows ? lip[1] : innerWall) {
  const scale = thickness[row] / Math.sqrt(dr * dr + dy * dy)
  const radius = r + scale * (dy * section.inward + dr * section.forward)
  const height = y + scale * (-dr * section.inward + dy * section.forward)
  return out.set(radius * direction.x, height, radius * direction.z)
}

const point = new Vector3()

// Offset along the section normal, keeping scallops in their own angular
// sectors. The final shading normals come from the complete stitched mesh.
export function updateShell(p: BufferAttribute, directions: { x: number, z: number }[]) {
  p.setXYZ(surfaceSize, 0, p.getY(0) - thickness[0], 0)
  for (let row = 1; row <= rows; row++) {
    for (let col = 0; col < columns; col++) {
      const { x, z } = directions[col]
      const i = 1 + (row - 1) * columns + col
      const prev = row === 1 ? 0 : i - columns
      const next = row === rows ? i : i + columns
      const dr = (p.getX(next) - p.getX(prev)) * x + (p.getZ(next) - p.getZ(prev)) * z
      const dy = p.getY(next) - p.getY(prev)
      const r = p.getX(i) * x + p.getZ(i) * z
      const y = p.getY(i)
      shellOffset(row, directions[col], r, y, dr, dy, point, innerWall)
      p.setXYZ(surfaceSize + i, point.x, point.y, point.z)
      if (row === rows) {
        for (let k = 0; k < lip.length; k++) {
          shellOffset(row, directions[col], r, y, dr, dy, point, lip[k])
          p.setXYZ(2 * surfaceSize + k * columns + col, point.x, point.y, point.z)
        }
      }
    }
  }
}

// Barycentric interpolation on the current frame, using the same diagonal
// as the index buffer. Both corners of the first ring's upper edge are the apex.
export function surfacePoint(p: BufferAttribute, offset: number, u: number, angle: number, out: Vector3) {
  const v = Math.min(1, Math.max(0, u)) * rows
  const row = Math.min(rows - 1, Math.floor(v))
  const t = v - row
  const turns = angle / (2 * Math.PI)
  const column = (turns - Math.floor(turns)) * columns
  const i = Math.floor(column) % columns
  const j = (i + 1) % columns
  const s = (column - Math.floor(column)) * (row ? 1 : t)
  const start = offset + 1 + row * columns
  const a = row ? start - columns + i : offset
  const b = start + j
  const c = t >= s ? start + i : row ? start - columns + j : offset
  const wa = 1 - Math.max(t, s), wb = Math.min(t, s), wc = Math.abs(t - s)
  return out.set(
    wa * p.getX(a) + wb * p.getX(b) + wc * p.getX(c),
    wa * p.getY(a) + wb * p.getY(b) + wc * p.getY(c),
    wa * p.getZ(a) + wb * p.getZ(b) + wc * p.getZ(c),
  )
}

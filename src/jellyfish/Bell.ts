import { closeShell, columns, lipCenter, rows, shellOffset, surfacePoint, surfaceSize, updateShell, vertexCount } from './bellShell'
import { evaluate, referenceRing } from './bellProfile'
import { bellMaterial } from '../materials/tissue'
import { contraction } from '../animation/pulse'
import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage,
  Mesh, MeshPhysicalMaterial, Sphere, Vector3,
} from 'three'

const lobes = 16
const tau = 2 * Math.PI

const directions = Array.from({ length: columns }, (_, i) => {
  const angle = tau * i / columns
  // Uneven compliance around the rim stays attached to the same vertices.
  const softness = 0.65 * Math.sin(3 * angle) + 0.35 * Math.cos(5 * angle)
  return { x: Math.cos(angle), z: Math.sin(angle), scallop: Math.cos(lobes * angle), compliance: 1.06 + 0.24 * softness }
})

const apex = referenceRing(0)
const rings = Array.from({ length: rows }, (_, i) => {
  const ring = referenceRing((i + 1) / rows)
  return { ...ring, lagWeight: ring.h ** 3 }
})

function sample(row: number, column: number, pulse: number, out: Vector3, shoulder = pulse) {
  const ring = rings[row]
  const { x, z, scallop, compliance } = directions[column]
  const hem = ring.edge * scallop
  // Smoothly transfer the shoulder lead into a delayed, uneven hem response.
  // The frozen neutral height keeps this timing attached to the same tissue.
  const lag = ring.lagWeight * compliance
  const local = pulse + (0.45 - lag) * (shoulder - pulse)
  const d = 2 * local - 1
  const radial = evaluate(ring.radius, d) + 0.015 * hem
  const y = evaluate(ring.y, d) - 0.021 * hem
  return out.set(radial * x, y, radial * z)
}

// Reconstruct the same section tangent at any pulse, including past poses.
const before = new Vector3(), after = new Vector3()
function attachment(row: number, col: number, pulse: number, shoulder: number, out: Vector3) {
  const { x, z } = directions[col]
  sample(row - 1, col, pulse, out, shoulder)
  sample(row - 2, col, pulse, before, shoulder)
  const next = row === rows ? out : sample(row, col, pulse, after, shoulder)
  const dr = (next.x - before.x) * x + (next.z - before.z) * z
  return shellOffset(row, directions[col], out.x * x + out.z * z, out.y, dr, next.y - before.y, out)
}

// Interpolate along the actual polygon edge so attachments stay on the mesh.
const nextPoint = new Vector3()
export function marginPosition(angle: number, seconds: number, out = new Vector3()) {
  return sampleMargin(angle, contraction(seconds), contraction(seconds, true), out)
}

export function sampleMargin(angle: number, pulse: number, shoulder: number, out: Vector3) {
  const index = ((angle % tau + tau) % tau) / tau * columns
  const i = Math.floor(index)
  attachment(rows, i, pulse, shoulder, out)
  return out.lerp(attachment(rows, (i + 1) % columns, pulse, shoulder, nextPoint), index - i)
}

export class Bell extends Mesh<BufferGeometry, MeshPhysicalMaterial> {
  private readonly positions = new BufferAttribute(new Float32Array(vertexCount * 3), 3)
    .setUsage(DynamicDrawUsage)
  private readonly point = new Vector3()

  constructor() {
    super(new BufferGeometry(), bellMaterial())
    const uv = new BufferAttribute(new Float32Array(vertexCount * 2), 2)
    const indices: number[] = []
    uv.setXY(0, 0.5, 0.5)

    // Disk UVs let the fan and every ring share vertices across the seam.
    for (let row = 0; row < rows; row++) {
      const start = 1 + row * columns
      for (let i = 0; i < columns; i++) {
        const a = start + i
        const b = start + (i + 1) % columns
        const { x, z } = directions[i]
        const scale = rings[row].u / 2
        uv.setXY(a, 0.5 + scale * x, 0.5 + scale * z)
        if (row === 0) indices.push(0, b, a)
        else indices.push(a - columns, b, a, a - columns, b - columns, b)
      }
    }

    this.geometry.setAttribute('region', closeShell(indices, uv))
    this.geometry.setIndex(indices)
    this.geometry.setAttribute('uv', uv)
    this.geometry.setAttribute('position', this.positions)
    this.geometry.boundingSphere = new Sphere(new Vector3(), 1.5)
    this.geometry.setAttribute('normal', new BufferAttribute(new Float32Array(vertexCount * 3), 3)
      .setUsage(DynamicDrawUsage))
    this.update(0)
  }

  outerSurfacePosition(u: number, angle: number, out = new Vector3()) {
    return surfacePoint(this.positions, 0, u, angle, out)
  }

  innerSurfacePosition(u: number, angle: number, out = new Vector3()) {
    return surfacePoint(this.positions, surfaceSize, u, angle, out)
  }

  rimAttachmentPosition(angle: number, out = new Vector3()) {
    const column = ((angle % tau + tau) % tau) / tau * columns
    const i = Math.floor(column)
    out.fromBufferAttribute(this.positions, lipCenter + i)
    nextPoint.fromBufferAttribute(this.positions, lipCenter + (i + 1) % columns)
    return out.lerp(nextPoint, column - i)
  }

  update(seconds: number) {
    const pulse = contraction(seconds)
    const shoulder = contraction(seconds, true)
    this.positions.setXYZ(0, 0, evaluate(apex.y, 2 * (pulse + 0.45 * (shoulder - pulse)) - 1), 0)
    let vertex = 1
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < columns; i++) {
        const p = sample(row, i, pulse, this.point, shoulder)
        this.positions.setXYZ(vertex++, p.x, p.y, p.z)
      }
    }
    updateShell(this.positions, directions)
    this.positions.needsUpdate = true
    this.geometry.computeVertexNormals()
    const normal = this.geometry.attributes.normal
    normal.setXYZ(0, 0, 1, 0)
    normal.setXYZ(surfaceSize, 0, -1, 0)
  }
}

// Sample four vertices on the fifth ring, just inside the crown.
export function oralArmRoot(index: number, seconds: number, out: Vector3) {
  return attachment(5, columns / 16 + index * columns / 4, contraction(seconds), contraction(seconds, true), out)
}

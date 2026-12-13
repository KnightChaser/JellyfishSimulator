import { bellMaterial } from '../materials/tissue'
import { contraction } from '../animation/pulse'
import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage,
  Mesh, MeshPhysicalMaterial, Sphere, Vector3,
} from 'three'

const columns = 96
const rows = 48
const lobes = 16
const tau = 2 * Math.PI
const vertexCount = 1 + rows * columns

const directions = Array.from({ length: columns }, (_, i) => {
  const angle = tau * i / columns
  return { x: Math.cos(angle), z: Math.sin(angle), scallop: Math.cos(lobes * angle) }
})

// The upper bell starts drawing in before the rim. The rim itself still
// follows the shared pulse exactly, including the cached tentacle anchors.
const shoulderLead = 0.065
const crownY = (pulse: number) => 0.60 + 0.34 * pulse
const rings = Array.from({ length: rows }, (_, i) => {
  const u = (i + 1) / rows
  const a = u * Math.PI / 2
  return {
    u, span: Math.sin(a), rise: Math.cos(a),
    skirt: u ** 4, edge: u ** 9,
  }
})

function sample(row: number, column: number, pulse: number, out: Vector3, shoulder = pulse) {
  const { span, rise, skirt, edge } = rings[row]
  const { x, z, scallop } = directions[column]
  // A broad, shallow saucer becomes a tall dome. The trailing skirt
  // flares during the stroke, then tucks under the contracted shoulders.
  const squeeze = shoulder + (pulse - shoulder) * skirt
  const radial = span * (1.29 - 0.46 * squeeze - 0.17 * pulse * skirt)
    + 0.019 * edge * scallop
  const rimY = 0.17 - 0.39 * pulse
  const y = rimY + (crownY(pulse) - rimY) * rise - 0.025 * edge * scallop
  return out.set(radial * x, y, radial * z)
}

// Interpolate along the actual polygon edge so attachments stay on the mesh.
const nextPoint = new Vector3()
export function marginPosition(angle: number, seconds: number, out = new Vector3()) {
  const index = ((angle % tau + tau) % tau) / tau * columns
  const i = Math.floor(index)
  const pulse = contraction(seconds)
  sample(rows - 1, i, pulse, out)
  return out.lerp(sample(rows - 1, (i + 1) % columns, pulse, nextPoint), index - i)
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

    this.geometry.setIndex(indices)
    this.geometry.setAttribute('uv', uv)
    this.geometry.setAttribute('position', this.positions)
    this.geometry.boundingSphere = new Sphere(new Vector3(), 1.4)
    this.geometry.setAttribute('normal', new BufferAttribute(new Float32Array(vertexCount * 3), 3)
      .setUsage(DynamicDrawUsage))
    this.update(0)
  }

  update(seconds: number) {
    const pulse = contraction(seconds)
    const shoulder = contraction(seconds + shoulderLead)
    this.positions.setXYZ(0, 0, crownY(pulse), 0)
    let vertex = 1
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < columns; i++) {
        const p = sample(row, i, pulse, this.point, shoulder)
        this.positions.setXYZ(vertex++, p.x, p.y, p.z)
      }
    }
    this.positions.needsUpdate = true
    this.geometry.computeVertexNormals()
  }
}

// Sample four vertices on the fifth ring, just inside the crown.
export function oralArmRoot(index: number, seconds: number, out: Vector3) {
  return sample(4, 6 + index * columns / 4, contraction(seconds), out, contraction(seconds + shoulderLead))
}

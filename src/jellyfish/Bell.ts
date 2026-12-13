import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage,
  Mesh, MeshPhongMaterial, Sphere, Vector3,
} from 'three'

const columns = 96
const rows = 48
const lobes = 16
const radius = 1
const height = 0.85
const tau = 2 * Math.PI
export const pulsePeriod = 3.6
const vertexCount = 1 + rows * columns

function contraction(seconds: number) {
  const wave = 0.5 - 0.5 * Math.cos(tau * seconds / pulsePeriod)
  return wave * wave
}

const directions = Array.from({ length: columns }, (_, i) => {
  const angle = tau * i / columns
  return { x: Math.cos(angle), z: Math.sin(angle), scallop: Math.cos(lobes * angle) }
})

// Broaden the shoulders, then curl the lower skirt inward during the pulse.
const rings = Array.from({ length: rows }, (_, i) => {
  const u = (i + 1) / rows
  const a = u * Math.PI / 2
  return {
    u,
    r: radius * Math.sin(a) * (1 + 0.08 * Math.cos(a) ** 2 - 0.045 * u ** 8),
    y: height * Math.cos(a),
    skirt: u ** 4,
    edge: u ** 9,
  }
})

function sample(row: number, column: number, pulse: number, out: Vector3) {
  const { r, y, skirt, edge } = rings[row]
  const { x, z, scallop } = directions[column]
  const radial = r + radius * (0.019 * edge * scallop - 0.19 * skirt * pulse)
  return out.set(radial * x, y - height * (0.034 * edge * scallop + 0.12 * skirt * pulse), radial * z)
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

export class Bell extends Mesh<BufferGeometry, MeshPhongMaterial> {
  private readonly positions = new BufferAttribute(new Float32Array(vertexCount * 3), 3)
    .setUsage(DynamicDrawUsage)
  private readonly point = new Vector3()

  constructor() {
    super(new BufferGeometry(), new MeshPhongMaterial({
      color: 0xd8d8d8, shininess: 24, side: DoubleSide,
    }))
    const uv = new BufferAttribute(new Float32Array(vertexCount * 2), 2)
    const indices: number[] = []
    this.positions.setXYZ(0, 0, height, 0)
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
    this.geometry.boundingSphere = new Sphere(new Vector3(), Math.hypot(radius * 1.1, height))
    this.geometry.setAttribute('normal', new BufferAttribute(new Float32Array(vertexCount * 3), 3)
      .setUsage(DynamicDrawUsage))
    this.update(0)
  }

  update(seconds: number) {
    const pulse = contraction(seconds)
    let vertex = 1
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < columns; i++) {
        const p = sample(row, i, pulse, this.point)
        this.positions.setXYZ(vertex++, p.x, p.y, p.z)
      }
    }
    this.positions.needsUpdate = true
    this.geometry.computeVertexNormals()
  }
}

// Sample four vertices on the fifth ring, just inside the crown.
export function oralArmRoot(index: number, seconds: number, out: Vector3) {
  return sample(4, 6 + index * columns / 4, contraction(seconds), out)
}

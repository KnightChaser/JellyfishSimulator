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
  // Uneven compliance around the rim stays attached to the same vertices.
  const softness = 0.65 * Math.sin(3 * angle) + 0.35 * Math.cos(5 * angle)
  return { x: Math.cos(angle), z: Math.sin(angle), scallop: Math.cos(lobes * angle), softness }
})

// Neutral dimensions and full-stroke displacement in local scene units.
const profile = {
  domeEnd: 0.45,
  skirtStart: 0.65,
  radius: 1.06,
  taper: 0.085,
  domeSqueeze: 0.16,
  skirtSweep: 0.56,
  crown: 0.77,
  crownLift: 0.12,
  margin: -0.025,
  marginLift: 0.10,
  curl: 0.065,
  hemLift: 0.030,
  hemLag: 0.68,
  variation: 0.35,
  shoulderDrop: 0.16,
  foldRadius: 0.15,
  foldLift: 0.13,
  liftBias: 0.35,
  scallopRadius: 0.019,
  scallopHeight: 0.025,
}

const crownY = (pulse: number) => profile.crown + profile.crownLift * (pulse - 0.5)

// Precompute a smooth crossfade with zero slope and curvature at both joins.
const rings = Array.from({ length: rows }, (_, i) => {
  const u = (i + 1) / rows
  const a = u * Math.PI / 2
  const t = Math.max(0, Math.min(1, (u - profile.domeEnd) / (profile.skirtStart - profile.domeEnd)))
  const lower = t ** 3 * (10 - 15 * t + 6 * t * t)
  return {
    // A broad shoulder with zero displacement and slope at both ends.
    fold: 16 * u ** 2 * (1 - u) ** 2,
    u, span: Math.sin(a), rise: Math.cos(a),
    flex: lower * u ** 4, upper: 1 - lower, lower, sweep: u ** 3, skirt: u ** 4, edge: u ** 9,
  }
})
type Ring = typeof rings[number]

// Ease into the fold just above neutral, then track the stroke linearly.
// This avoids a velocity kink on the way in and a second bulge on release.
function foldAmount(pulse: number) {
  const active = Math.max(0, pulse - 0.5)
  const knee = 0.04
  return active < knee ? active * active / (2 * knee) : active - knee / 2
}

function radialProfile(ring: Ring, pulse: number, shoulder: number) {
  const local = ring.upper * shoulder + ring.lower * pulse
  const neutral = profile.radius * ring.span - profile.taper * ring.skirt
  // A small dome displacement plus a sweep concentrated in the distal rings.
  const dome = profile.domeSqueeze * ring.span * (local - 0.5)
  const skirt = profile.skirtSweep * ring.sweep * (pulse - 0.5)
  return neutral - dome - skirt + ring.fold * profile.foldRadius * foldAmount(shoulder)
}

function verticalProfile(ring: Ring, pulse: number, shoulder: number) {
  const neutral = profile.margin + (profile.crown - profile.margin) * ring.rise
  const crown = (crownY(pulse) - profile.crown) * ring.rise
  const shoulderShift = profile.shoulderDrop * ring.span ** 2 * ring.rise * (shoulder - 0.5)
  const lift = profile.marginLift * ring.skirt * (pulse - 0.5)
  // Raise the upper side of the shoulder more than the trailing skirt.
  const fold = ring.fold * profile.foldLift * (1 - profile.liftBias * ring.u)
  return neutral + crown - shoulderShift + lift + fold * foldAmount(shoulder)
}

function sample(row: number, column: number, pulse: number, out: Vector3, shoulder = pulse) {
  const ring = rings[row]
  const { x, z, scallop, softness } = directions[column]
  const hem = ring.edge * scallop
  // The shoulder leads the stroke. Use that lead to delay the free edge
  // within the same phase, with no extra motion at rest or at the extrema.
  const compliance = 1 + profile.variation * softness
  const lag = profile.hemLag * compliance * (shoulder - pulse)
  const curl = ring.flex * (pulse - 0.5) * compliance
  const radial = radialProfile(ring, pulse, shoulder) + profile.scallopRadius * hem
    + ring.flex * profile.skirtSweep * lag - profile.curl * curl
  const y = verticalProfile(ring, pulse, shoulder) - profile.scallopHeight * hem
    + profile.hemLift * curl - ring.flex * profile.marginLift * lag
  return out.set(radial * x, y, radial * z)
}

// Interpolate along the actual polygon edge so attachments stay on the mesh.
const nextPoint = new Vector3()
export function marginPosition(angle: number, seconds: number, out = new Vector3()) {
  return sampleMargin(angle, contraction(seconds), contraction(seconds, true), out)
}

export function sampleMargin(angle: number, pulse: number, shoulder: number, out: Vector3) {
  const index = ((angle % tau + tau) % tau) / tau * columns
  const i = Math.floor(index)
  sample(rows - 1, i, pulse, out, shoulder)
  return out.lerp(sample(rows - 1, (i + 1) % columns, pulse, nextPoint, shoulder), index - i)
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
    const shoulder = contraction(seconds, true)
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
  return sample(4, 6 + index * columns / 4, contraction(seconds), out, contraction(seconds, true))
}

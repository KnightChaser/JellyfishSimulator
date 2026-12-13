import { contraction, flatTime, thrustTime } from '../animation/pulse'
import { strandColors, tentacleMaterial } from '../materials/tissue'
import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, MeshPhongMaterial, Sphere, Vector3,
} from 'three'
import { marginPosition } from './Bell'

const count = 32
const segments = 64
const sides = 8
const stride = (segments + 1) * sides
const tau = 2 * Math.PI
const circle = Array.from({ length: sides }, (_, i) => ({
  x: Math.cos(tau * i / sides), y: Math.sin(tau * i / sides),
}))

function makeStrands(seed: number) {
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  return Array.from({ length: count }, (_, i) => ({
    // Margin displacement is linear in contraction, so cache both extremes.
    spread: marginPosition(tau * i / count, flatTime),
    contracted: marginPosition(tau * i / count, thrustTime),
    length: 2.5 + 1.5 * random(),
    amplitude: 0.12 + 0.15 * random(),
    frequency: tau * (1.1 + 1.3 * random()),
    speed: 1.1 + 0.9 * random(),
    phase: tau * random(),
    offset: tau * random(),
  }))
}

function dynamicBuffer() {
  return new BufferAttribute(new Float32Array(count * stride * 3), 3).setUsage(DynamicDrawUsage)
}

export class Tentacles extends Mesh<BufferGeometry, MeshPhongMaterial> {
  private readonly strands = makeStrands(42)
  private readonly delays = new Float64Array(segments + 1)
  private readonly positions = dynamicBuffer()
  private readonly normals = dynamicBuffer()
  private readonly curve = Array.from({ length: segments + 1 }, () => new Vector3())
  private readonly tangent = new Vector3()
  private readonly axis = new Vector3()
  private readonly binormal = new Vector3()
  private readonly radial = new Vector3()

  constructor() {
    super(new BufferGeometry(), tentacleMaterial())
    const indices: number[] = []
    for (let strand = 0; strand < count; strand++) {
      for (let j = 0; j < segments; j++) {
        const start = strand * stride + j * sides
        for (let k = 0; k < sides; k++) {
          const a = start + k
          const b = start + (k + 1) % sides
          indices.push(a, b, a + sides, b, b + sides, a + sides)
        }
      }
    }
    this.geometry.setIndex(indices)
    this.geometry.setAttribute('color', strandColors(count, segments, sides))
    this.geometry.setAttribute('position', this.positions)
    this.geometry.setAttribute('normal', this.normals)
    this.geometry.boundingSphere = new Sphere(new Vector3(0, -2, 0), 2.9)
    this.update(0)
  }

  update(seconds: number) {
    const { curve, tangent, axis, binormal, radial } = this
    for (let j = 0; j <= segments; j++) {
      // Water drag attenuates the rim impulse toward each free tip.
      const s = j / segments
      const lag = s * (0.36 + 0.32 * s)
      this.delays[j] = 0.5 + (1 - 0.75 * s) * (contraction(seconds - lag) - 0.5)
    }
    let vertex = 0
    for (const strand of this.strands) {
      for (let j = 0; j <= segments; j++) {
        const s = j / segments
        // Propagate the pulse down the strand with zero delay at the root.
        const p = curve[j].lerpVectors(strand.spread, strand.contracted, this.delays[j])
        const wave = strand.frequency * s - strand.speed * seconds + strand.phase
        const amplitude = strand.amplitude * s
        p.x += amplitude * Math.sin(wave)
        p.y -= strand.length * s
        p.z += amplitude * Math.cos(wave + strand.offset)
      }

      for (let j = 0; j <= segments; j++) {
        const p = curve[j]
        tangent.subVectors(curve[Math.min(j + 1, segments)], curve[Math.max(0, j - 1)]).normalize()
        // The curve always descends, so crossing with Z never hits a pole.
        axis.set(-tangent.y, tangent.x, 0).normalize()
        binormal.crossVectors(tangent, axis)
        const radius = 0.012 - 0.008 * j / segments
        for (const { x, y } of circle) {
          radial.copy(axis).multiplyScalar(x).addScaledVector(binormal, y)
          this.normals.setXYZ(vertex, radial.x, radial.y, radial.z)
          radial.multiplyScalar(radius).add(p)
          this.positions.setXYZ(vertex++, radial.x, radial.y, radial.z)
        }
      }
    }
    this.positions.needsUpdate = true
    this.normals.needsUpdate = true
  }
}

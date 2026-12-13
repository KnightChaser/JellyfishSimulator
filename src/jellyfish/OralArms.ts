import { oralArmMaterial, armColors } from '../materials/tissue'
import { contraction } from '../animation/pulse'
import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, Group,
  Mesh, Sphere, Vector3,
} from 'three'
import { oralArmRoot } from './Bell'

const rows = 80
const stride = 24
const lengths = [2.7, 3.05, 2.45, 2.85]
const rootCap = (rows + 1) * stride
const tipCap = rootCap + 1
const section = Array.from({ length: stride }, (_, j) => {
  const angle = 2 * Math.PI * j / stride
  return { lateral: Math.cos(angle), depth: Math.sin(angle) }
})

function armGeometry() {
  const geometry = new BufferGeometry()
  const count = tipCap + 1
  const uv = new BufferAttribute(new Float32Array(count * 2), 2)
  const indices: number[] = []
  uv.setXY(rootCap, 0.5, 0)
  uv.setXY(tipCap, 0.5, 1)
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j < stride; j++) {
      const a = i * stride + j
      const b = i * stride + (j + 1) % stride
      // Project both sides onto the original width coordinate for seamless folds.
      uv.setXY(a, 0.5 + 0.5 * section[j].lateral, i / rows)
      if (i < rows) indices.push(a, b, a + stride, b, b + stride, a + stride)
      if (i === 0) indices.push(rootCap, b, a)
      if (i === rows) indices.push(tipCap, a, b)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('color', armColors(uv))
  geometry.setAttribute('uv', uv)
  for (const name of ['position', 'normal']) {
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(count * 3), 3)
      .setUsage(DynamicDrawUsage))
  }
  geometry.boundingSphere = new Sphere(new Vector3(0, -1.1, 0), 2.4)
  return geometry
}

export class OralArms extends Group {
  private readonly root = new Vector3()
  private readonly material = oralArmMaterial()
  readonly arms = lengths.map(() => new Mesh(armGeometry(), this.material))

  constructor() {
    super()
    this.add(...this.arms)
    this.update(0)
  }

  update(seconds: number) {
    for (const [index, arm] of this.arms.entries()) {
      oralArmRoot(index, seconds, this.root)
      const angle = Math.atan2(this.root.z, this.root.x)
      const positions = arm.geometry.getAttribute('position')
      const time = seconds * (0.85 + index * 0.09)
      for (let i = 0; i <= rows; i++) {
        const s = i / rows
        const wave = 11 * s - time + index * 2.4
        // The arms draw inward after the bell, with more lag near the tips.
        const response = contraction(seconds - 0.2 - 1.1 * s)
        const spread = (0.19 - 0.075 * response) * (1 - Math.exp(-6 * s))
        const x = this.root.x + spread * Math.cos(angle) + 0.17 * s * Math.sin(wave)
        const z = this.root.z + spread * Math.sin(angle) + 0.14 * s * Math.cos(wave * 1.2)
        const y = this.root.y * (1 - s) - lengths[index] * s

        // A horizontal cross-section stays transverse because y decreases strictly.
        const twist = angle + Math.PI / 2 + s * (9 + 0.85 * Math.sin(wave))
        const cos = Math.cos(twist), sin = Math.sin(twist)
        const width = (0.055 + 0.14 * (1 - Math.exp(-10 * s))) * (1 - 0.94 * s ** 2)
          * (1 + 0.16 * s * Math.sin(29 * s - time))
        // Bend a fleshy oval around the wavy midline. Both faces taper together.
        const thickness = width * (0.52 + 0.07 * Math.sin(23 * s - time + index))
        if (i === 0) positions.setXYZ(rootCap, x, y, z)
        if (i === rows) positions.setXYZ(tipCap, x, y - width, z)
        for (let j = 0; j < stride; j++) {
          const { lateral: v, depth } = section[j]
          const ripple = 54 * s - 1.4 * time + 2 * v + index
          const edge = v * v * Math.min(1, 5 * s)
          const lateral = width * v * (1 + 0.14 * edge * Math.cos(ripple))
          const fold = width * edge * (0.28 + 0.36 * Math.sin(ripple))
          const offset = fold + depth * thickness * (1 + 0.12 * Math.cos(ripple))
          // Set the first ring below the cap so only the anchor touches the dome.
          positions.setXYZ(i * stride + j,
            x + lateral * cos - offset * sin, i === 0 ? y - 0.018 : y, z + lateral * sin + offset * cos)
        }
      }
      positions.needsUpdate = true
      arm.geometry.computeVertexNormals()
    }
  }
}

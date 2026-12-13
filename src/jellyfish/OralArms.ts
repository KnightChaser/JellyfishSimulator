import { oralArmMaterial, ribbonColors } from '../materials/tissue'
import { contraction } from '../animation/pulse'
import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, Group,
  Mesh, Sphere, Vector3,
} from 'three'
import { oralArmRoot } from './Bell'

const rows = 80
const across = 8
const stride = across + 1
const lengths = [2.7, 3.05, 2.45, 2.85]

function ribbonGeometry() {
  const geometry = new BufferGeometry()
  const count = (rows + 1) * stride
  const uv = new BufferAttribute(new Float32Array(count * 2), 2)
  const indices: number[] = []
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= across; j++) {
      const a = i * stride + j
      uv.setXY(a, j / across, i / rows)
      if (i < rows && j < across) {
        indices.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1)
      }
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('color', ribbonColors(rows, across))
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
  readonly arms = lengths.map(() => new Mesh(ribbonGeometry(), this.material))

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
        for (let j = 0; j <= across; j++) {
          const v = 2 * j / across - 1
          const ripple = 54 * s - 1.4 * time + 2 * v + index
          const edge = v * v * Math.min(1, 5 * s)
          const lateral = width * v * (1 + 0.12 * edge * Math.cos(ripple))
          const fold = width * edge * (0.35 + 0.38 * Math.sin(ripple))
          // Keep the root edges inside the curved crown while its center stays attached.
          const inset = i === 0 ? 0.008 * Math.abs(v) : 0
          positions.setXYZ(i * stride + j,
            x + lateral * cos - fold * sin, y - inset, z + lateral * sin + fold * cos)
        }
      }
      positions.needsUpdate = true
      arm.geometry.computeVertexNormals()
    }
  }
}

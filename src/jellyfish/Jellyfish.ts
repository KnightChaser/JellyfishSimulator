import { extendTissue, tissueUniforms } from '../materials/extendTissue'
import { Group } from 'three'
import { contraction } from '../animation/pulse'
import { Bell } from './Bell'
import { OralArms } from './OralArms'
import { Tentacles } from './Tentacles'

export class Jellyfish extends Group {
  readonly bell = new Bell()
  readonly tentacles = new Tentacles()
  readonly oralArms = new OralArms()

  private readonly uniforms = tissueUniforms()

  constructor(useTissue = true) {
    super()
    if (useTissue) {
      extendTissue(this.bell.material, 'bell', this.uniforms)
      // All four ribbons share the same material.
      extendTissue(this.oralArms.arms[0].material, 'arm', this.uniforms)
    }
    this.add(this.bell, this.tentacles, this.oralArms)
    this.update(0)
  }

  dispose() {
    const meshes = [this.bell, this.tentacles, ...this.oralArms.arms]
    for (const mesh of meshes) mesh.geometry.dispose()
    // The four ribbons share one material.
    for (const material of new Set(meshes.map(mesh => mesh.material))) material.dispose()
    this.removeFromParent()
  }

  // Absolute seconds keep every component in sync even after dropped frames.
  update(time: number) {
    this.uniforms.uPulse.value = contraction(time)
    this.bell.update(time)
    this.tentacles.update(time)
    this.oralArms.update(time)

    // A small lift follows each contraction, superimposed on a slower drift.
    this.position.y = 0.11 * Math.sin(0.47 * time) + 0.09 * (contraction(time - 0.45) - 0.375)
    this.rotation.y = 0.055 * time + 0.08 * Math.sin(0.31 * time)
  }
}

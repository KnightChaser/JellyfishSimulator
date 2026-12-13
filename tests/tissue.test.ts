import { expect, it } from 'vitest'
import { MeshPhysicalMaterial, ShaderLib, type WebGLRenderer } from 'three'
import { flatTime, thrustTime } from '../src/animation/pulse'
import { Jellyfish } from '../src/jellyfish/Jellyfish'

it('extends both Three shaders while keeping the original output stage and live pulse', () => {
  const model = new Jellyfish()
  const bell = model.bell.material
  const arm = model.oralArms.arms[0].material
  expect(bell.customProgramCacheKey()).not.toBe(arm.customProgramCacheKey())
  let sharedPulse
  for (const material of [bell, arm]) {
    const source = material === bell ? ShaderLib.physical : ShaderLib.standard
    const shader = { ...source, uniforms: {} } as Parameters<typeof bell.onBeforeCompile>[0]
    material.onBeforeCompile(shader, {} as WebGLRenderer)
    expect(shader.vertexShader).toContain('vTissueUv = uv')
    expect(shader.vertexShader.includes('attribute float region')).toBe(material === bell)
    expect(shader.fragmentShader).toContain('float density =')
    expect(shader.fragmentShader).toContain('vec3 tissueN =')
    expect(shader.fragmentShader.match(/#include <colorspace_fragment>/g)).toHaveLength(1)
    const pulse = shader.uniforms.uPulse
    sharedPulse ??= pulse
    expect(pulse).toBe(sharedPulse)
    const version = material.version
    model.update(flatTime)
    expect(pulse.value).toBe(0)
    model.update(thrustTime)
    expect(pulse.value).toBeCloseTo(0.925)
    const recompiled = { ...source, uniforms: {} } as typeof shader
    material.onBeforeCompile(recompiled, {} as WebGLRenderer)
    for (const [key, uniform] of Object.entries(shader.uniforms)) {
      expect(recompiled.uniforms[key]).toBe(uniform)
    }
    expect(material.version).toBe(version)
  }
})

it('leaves PBR callbacks untouched in fallback mode', () => {
  const model = new Jellyfish(false)
  expect(model.bell.material.onBeforeCompile).toBe(MeshPhysicalMaterial.prototype.onBeforeCompile)
  expect(model.oralArms.arms[0].material.onBeforeCompile).toBe(MeshPhysicalMaterial.prototype.onBeforeCompile)
})

import { Color, type MeshStandardMaterial } from 'three'
import declarations from '../shaders/tissue.glsl?raw'
import surface from '../shaders/surface.glsl?raw'
import light from '../shaders/light.glsl?raw'

// Each jellyfish owns one pulse value shared by both program variants.
export function tissueUniforms() {
  return {
    uPulse: { value: 0 }, // normalized contraction, updated in place
    uNoiseScale: { value: 5.5 }, // lattice cells per UV unit
    uNoiseStrength: { value: 0.13 }, // roughness and fine color variation
    uRadialStrength: { value: 0.18 }, // canal radiance
    uFresnelPower: { value: 2.7 }, // grazing-angle falloff
    uRimStrength: { value: 0.34 },
    uScatter: { value: 0.055 }, // directional backlight gain
    uEdgeStrength: { value: 0.36 }, // ribbon fringe radiance
    uLavender: { value: new Color(0xd7aeff) },
    uBlue: { value: new Color(0x518aff) },
  }
}

export function extendTissue(
  material: MeshStandardMaterial, variant: 'bell' | 'arm', uniforms: ReturnType<typeof tissueUniforms>,
) {
  material.customProgramCacheKey = () => 'tissue-v1-' + variant
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying vec2 vTissueUv;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvTissueUv = uv;',
    )
    const define = variant === 'bell' ? '#define TISSUE_BELL\n' : ''
    shader.fragmentShader = define + declarations + '\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + surface)
      .replace('#include <opaque_fragment>', light + '\n#include <opaque_fragment>')
  }
}

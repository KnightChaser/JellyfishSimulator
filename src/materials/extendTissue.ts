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
    uRadialStrength: { value: 0.12 }, // canal radiance
    uFresnelPower: { value: 2.7 }, // grazing-angle falloff
    uRimStrength: { value: 0.18 },
    uScatter: { value: 0.045 }, // directional backlight gain
    uEdgeStrength: { value: 0.36 }, // ribbon fringe radiance
    uLavender: { value: new Color(0xd7aeff) },
    uBlue: { value: new Color(0x518aff) },
  }
}

export function extendTissue(
  material: MeshStandardMaterial, variant: 'bell' | 'arm', uniforms: ReturnType<typeof tissueUniforms>,
) {
  material.customProgramCacheKey = () => 'tissue-v2-' + variant
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    const bell = variant === 'bell'
    const attributes = bell ? 'attribute float region; varying vec2 vBoundary;\n' : ''
    // Decode at vertices so the outer-to-rim transition never crosses the inner ID.
    const boundary = bell ? 'vBoundary = vec2(region == 1.0, region == 2.0);' : ''
    shader.vertexShader = attributes + 'varying vec2 vTissueUv;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvTissueUv = uv;' + boundary,
    )
    const define = bell ? '#define TISSUE_BELL\n' : ''
    shader.fragmentShader = define + declarations + '\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + surface)
      .replace('#include <opaque_fragment>', light + '\n#include <opaque_fragment>')
  }
}

import {
  ACESFilmicToneMapping, HalfFloatType, Vector2, WebGLRenderTarget,
  type Camera, type Scene, type WebGLRenderer,
} from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

export function createComposer(renderer: WebGLRenderer, scene: Scene, camera: Camera) {
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  // Keep HDR highlights and multisample coverage for the arms and strands.
  const target = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType, samples: Math.min(4, renderer.capabilities.maxSamples),
  })
  const composer = new EffectComposer(renderer, target)
  composer.setPixelRatio(1) // resize supplies physical pixels
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(new UnrealBloomPass(new Vector2(1, 1), 0.31, 0.43, 0.38))
  composer.addPass(new OutputPass())
  return composer
}

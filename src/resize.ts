import type { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import type { PerspectiveCamera, WebGLRenderer } from 'three'

export function resize(
  camera: PerspectiveCamera,
  renderer: Pick<WebGLRenderer, 'setDrawingBufferSize'>,
  width: number, height: number, pixelRatio: number,
  composer: Pick<EffectComposer, 'setSize'>,
) {
  if (width <= 0 || height <= 0) return
  camera.aspect = width / height
  // Preserve horizontal room for the trailing tips on narrow screens.
  camera.zoom = Math.min(1, camera.aspect / 0.58)
  camera.updateProjectionMatrix()
  const ratio = Math.min(pixelRatio, 2)
  renderer.setDrawingBufferSize(width, height, ratio)
  composer.setSize(Math.floor(width * ratio), Math.floor(height * ratio))
}

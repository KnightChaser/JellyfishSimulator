import type { PerspectiveCamera, WebGLRenderer } from 'three'

export function resize(
  camera: PerspectiveCamera,
  renderer: Pick<WebGLRenderer, 'setDrawingBufferSize'>,
  width: number, height: number, pixelRatio: number,
) {
  if (width <= 0 || height <= 0) return
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setDrawingBufferSize(width, height, Math.min(pixelRatio, 2))
}

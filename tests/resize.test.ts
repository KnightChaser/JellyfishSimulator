import { expect, it, vi } from 'vitest'
import { PerspectiveCamera } from 'three'
import { resize } from '../src/resize'

it('updates the projection and caps pixel density across rotations', () => {
  const camera = new PerspectiveCamera()
  const renderer = { setDrawingBufferSize: vi.fn() }
  const composer = { setSize: vi.fn() }
  for (const [width, height, ratio] of [[1200, 600, 3], [600, 1200, 1], [391, 835, 1.25]]) {
    resize(camera, renderer, width, height, ratio, composer)
    const dpr = Math.min(ratio, 2)
    expect(composer.setSize).toHaveBeenLastCalledWith(Math.floor(width * dpr), Math.floor(height * dpr))
    const matrix = camera.projectionMatrix.elements
    expect(matrix[5] / matrix[0]).toBeCloseTo(width / height)
    expect(renderer.setDrawingBufferSize).toHaveBeenLastCalledWith(width, height, Math.min(ratio, 2))
  }
})

import { expect, it } from 'vitest'
import { ACESFilmicToneMapping, HalfFloatType, PerspectiveCamera, Scene, type WebGLRenderer } from 'three'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { createComposer } from '../src/scene/postprocessing'
import { resize } from '../src/resize'

it('keeps multisampled HDR buffers at drawing resolution and maps color once after bloom', () => {
  const renderer = {
    capabilities: { maxSamples: 8 },
    getPixelRatio: () => 2,
    setDrawingBufferSize() {},
  } as unknown as WebGLRenderer
  const camera = new PerspectiveCamera()
  const composer = createComposer(renderer, new Scene(), camera)
  resize(camera, renderer, 320, 740, 3, composer)
  expect(camera.zoom).toBeLessThan(1)
  expect(composer.passes.map(pass => pass.constructor)).toEqual([RenderPass, UnrealBloomPass, OutputPass])
  expect(renderer.toneMapping).toBe(ACESFilmicToneMapping)
  for (const buffer of [composer.readBuffer, composer.writeBuffer]) {
    expect(buffer.texture.type).toBe(HalfFloatType)
    expect(buffer.samples).toBe(4)
    expect([buffer.width, buffer.height]).toEqual([640, 1480])
  }
  for (const pass of composer.passes) pass.dispose()
  composer.dispose()
})

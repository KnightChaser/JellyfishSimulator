import { NoColorSpace, FrontSide } from 'three'
import { expect, it, vi } from 'vitest'
import { Jellyfish } from '../src/jellyfish/Jellyfish'

it('uses physical transmission only on the bell and fades every strand', () => {
  const { bell, tentacles, oralArms } = new Jellyfish()
  expect(bell.material.transmission).toBeGreaterThan(0)
  expect(bell.material.opacity).toBe(1)
  expect(bell.material.transparent).toBe(false)
  expect(tentacles.material.isMeshPhongMaterial).toBe(true)
  expect(tentacles.material.alphaToCoverage).toBe(true)
  const { color, position } = tentacles.geometry.attributes
  expect(color.count).toBe(position.count)
  expect(color.itemSize).toBe(4)
  const stride = color.count / 32
  for (let i = 0; i < color.count; i += stride) {
    expect(color.getZ(i + stride - 1)).toBeLessThan(color.getZ(i))
    expect(color.getW(i + stride - 1)).toBeLessThan(color.getW(i))
  }
  for (const arm of oralArms.arms) {
    expect(arm.material.alphaToCoverage).toBe(true)
    expect(arm.material.opacity).toBeLessThan(1)
    const attributes = arm.geometry.attributes
    expect(attributes.color.count).toBe(attributes.position.count)
  }
})

it.each([true, false])('keeps overlapping tissue depth-tested with shaders enabled = %s', enabled => {
  const { bell, tentacles, oralArms } = new Jellyfish(enabled)
  expect(bell.material.side).toBe(FrontSide)
  expect(bell.material.thickness).toBeGreaterThan(0)
  expect(tentacles.material.side).toBe(FrontSide)
  for (const arm of oralArms.arms) expect(arm.material.side).toBe(FrontSide)
  for (const mesh of [bell, tentacles, ...oralArms.arms]) {
    expect(mesh.material.depthTest).toBe(true)
    expect(mesh.material.depthWrite).toBe(true)
    expect(mesh.material.transparent).toBe(false)
    expect(mesh.renderOrder).toBe(0)
  }
})

it.each([true, false])('keeps one graded optical map until teardown, tissue = %s', enabled => {
  const model = new Jellyfish(enabled)
  const map = model.bell.material.thicknessMap!
  expect(map.colorSpace).toBe(NoColorSpace)
  const { data, width } = map.image
  const green = (x: number) => data[4 * (width * width / 2 + x) + 1]
  expect(green(width / 2)).toBe(255)
  expect(green(width / 2)).toBeGreaterThan(green(width / 8))
  expect(green(width / 8)).toBeGreaterThan(green(0))
  expect(green(0)).toBeGreaterThan(0)
  const dispose = vi.fn()
  map.addEventListener('dispose', dispose)
  const version = map.version
  model.update(1.84)
  expect(model.bell.material.thicknessMap).toBe(map)
  expect(map.version).toBe(version)
  model.dispose()
  expect(dispose).toHaveBeenCalledTimes(1)
})

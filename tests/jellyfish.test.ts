import { expect, it } from 'vitest'
import { contraction, pulsePeriod } from '../src/animation/pulse'
import { Jellyfish } from '../src/jellyfish/Jellyfish'

function meshes(model: Jellyfish) {
  return [model.bell, model.tentacles, ...model.oralArms.arms]
}

it('produces the same pose at 30 and 60 Hz', () => {
  const model = new Jellyfish()
  function simulate(hz: number) {
    for (let i = 0; i <= hz; i++) model.update(i / hz)
    return meshes(model).map(mesh => mesh.geometry.attributes.position.array.slice())
  }
  const first = simulate(30)
  const height = model.position.y
  const yaw = model.rotation.y
  const second = simulate(60)
  expect(model.position.y).toBe(height)
  expect(model.rotation.y).toBe(yaw)
  first.forEach((array, i) => expect(array.every((v, j) => v === second[i][j])).toBe(true))
})

it('keeps geometry stable and drift bounded at samples across an hour', () => {
  const model = new Jellyfish()
  const buffers = meshes(model).map(({ geometry }) => ({
    geometry, positions: geometry.attributes.position.array, normals: geometry.attributes.normal.array,
  }))
  for (let i = 0; i <= 120; i++) {
    model.update(i * 30)
    expect(Math.abs(model.position.y)).toBeLessThan(0.18)
    meshes(model).forEach(({ geometry }, j) => {
      const { positions, normals } = buffers[j]
      expect(geometry).toBe(buffers[j].geometry)
      expect(geometry.attributes.position.array).toBe(positions)
      expect(geometry.attributes.normal.array).toBe(normals)
      expect(positions.every(Number.isFinite) && normals.every(Number.isFinite)).toBe(true)
    })
  }
  expect(model.rotation.y).toBeGreaterThan(0)
})

it('cycles smoothly through full contraction and relaxation', () => {
  expect(contraction(0)).toBe(0)
  expect(contraction(pulsePeriod / 2)).toBe(1)
  expect(contraction(pulsePeriod)).toBe(0)
  expect(contraction(-0.01)).toBeCloseTo(contraction(pulsePeriod - 0.01), 10)
})

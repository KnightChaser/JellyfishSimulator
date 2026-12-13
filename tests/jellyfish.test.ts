import { Scene } from 'three'
import { expect, it, vi } from 'vitest'
import { contraction, flatTime, pulsePeriod, restTime, strokeLift, thrustTime } from '../src/animation/pulse'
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

it('flattens slowly, drives upward, then settles into a relaxed pause', () => {
  expect(contraction(0)).toBe(0.5)
  expect(contraction(flatTime)).toBe(0)
  expect(contraction(thrustTime)).toBe(1)
  expect(thrustTime - flatTime).toBeLessThan(flatTime / 2)
  expect(strokeLift(thrustTime)).toBeGreaterThan(strokeLift(flatTime) + 0.15)
  const peaks = [0.26, 0.52, 0.78, 1.04].map(dt => contraction(thrustTime + dt) - 0.5)
  peaks.forEach((value, i) => {
    expect(Math.sign(value)).toBe(i % 2 ? 1 : -1)
    expect(Math.abs(value)).toBeLessThan(i ? Math.abs(peaks[i - 1]) : 0.5)
  })
  for (let t = restTime; t <= pulsePeriod; t += 0.01) {
    expect(contraction(t)).toBe(0.5)
    expect(strokeLift(t)).toBe(0)
  }
  for (const t of [0, flatTime, thrustTime, restTime, pulsePeriod]) {
    expect(contraction(t - 0.0001)).toBeCloseTo(contraction(t + 0.0001), 5)
  }
})

it('reproduces all six indexed meshes from a fresh model at the same time', () => {
  const first = new Jellyfish()
  const second = new Jellyfish()
  first.update(1.8)
  second.update(1.8)
  const reference = meshes(first)
  meshes(second).forEach(({ geometry }, i) => {
    const { position, normal } = geometry.attributes
    const index = geometry.index!
    expect(index.count % 3).toBe(0)
    expect(index.count).toBeGreaterThan(0)
    expect(index.array.every(v => Number.isInteger(v) && v >= 0 && v < position.count)).toBe(true)
    expect(normal.count).toBe(position.count)
    const other = reference[i].geometry
    expect(position.count).toBe(other.attributes.position.count)
    expect(position.array.every((v, j) => Number.isFinite(v) && v === other.attributes.position.array[j])).toBe(true)
    expect(index.count).toBe(other.index!.count)
    expect(index.array.every((v, j) => v === other.index!.array[j])).toBe(true)
  })
})

it('detaches the group and releases each mesh buffer and shared material once', () => {
  const model = new Jellyfish()
  const scene = new Scene()
  scene.add(model)
  const resources = new Set(meshes(model).flatMap(mesh => [mesh.geometry, mesh.material]))
  expect(resources.size).toBe(9)
  const listeners = Array.from(resources, resource => {
    const onDispose = vi.fn()
    resource.addEventListener('dispose', onDispose)
    return onDispose
  })
  model.dispose()
  expect(model.parent).toBeNull()
  for (const listener of listeners) expect(listener).toHaveBeenCalledTimes(1)
})

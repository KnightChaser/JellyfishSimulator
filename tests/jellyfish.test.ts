import { Scene, Vector3 } from 'three'
import { expect, it, vi } from 'vitest'
import { deformation, flatTime, forwardDistance, pulsePeriod, restTime, trackingDistance, thrustTime } from '../src/animation/pulse'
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
    expect(Math.abs(model.position.y - trackingDistance(i * 30))).toBeLessThan(0.18)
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

it('keeps every vertex within its mesh bounds and reuses resources for a full stroke', () => {
  const model = new Jellyfish()
  const original = meshes(model).map(({ geometry, material }) => ({
    geometry, material, index: geometry.index, bounds: geometry.boundingSphere!,
  }))
  const opticalMap = model.bell.material.thicknessMap
  const region = model.bell.geometry.attributes.region
  const uv = model.bell.geometry.attributes.uv
  const point = new Vector3()
  for (let frame = 0; frame <= 100; frame++) {
    model.update(frame * pulsePeriod / 100)
    expect(model.bell.material.thicknessMap).toBe(opticalMap)
    expect(model.bell.geometry.attributes.region).toBe(region)
    expect(model.bell.geometry.attributes.uv).toBe(uv)
    meshes(model).forEach(({ geometry, material }, i) => {
      expect(geometry).toBe(original[i].geometry)
      expect(material).toBe(original[i].material)
      expect(geometry.index).toBe(original[i].index)
      expect(geometry.boundingSphere).toBe(original[i].bounds)
      const p = geometry.attributes.position
      for (let j = 0; j < p.count; j++) {
        if (!original[i].bounds.containsPoint(point.fromBufferAttribute(p, j))) {
          throw new Error(`Mesh ${i} vertex ${j} escaped its bounds at frame ${frame}`)
        }
      }
    })
  }
})

it('executes one smooth stroke and a monotone recovery over three cycles', () => {
  for (const shoulder of [false, true]) {
    for (let cycle = 0; cycle < 3; cycle++) {
      const d = (t: number) => deformation(cycle * pulsePeriod + t, shoulder)
      expect(d(0)).toBeCloseTo(0)
      expect(d(flatTime)).toBeCloseTo(-1)
      expect(d(thrustTime)).toBeCloseTo(0.85)
      for (const t of [0, flatTime, thrustTime, restTime]) {
        expect(Math.abs(d(t + 1e-5) - d(t))).toBeLessThan(1e-8)
        expect(Math.abs(d(t - 1e-5) - d(t))).toBeLessThan(1e-8)
      }
      for (const [start, end, sign] of [[0, flatTime, -1], [flatTime, thrustTime, 1], [thrustTime, restTime, -1]]) {
        let previous = d(start)
        for (let i = 1; i <= 60; i++) {
          const next = d(start + (end - start) * i / 60)
          expect(sign * (next - previous)).toBeGreaterThan(0)
          previous = next
        }
      }
      for (let t = restTime + 0.01; t < pulsePeriod; t += 0.01) expect(d(t)).toBe(0)
    }
  }
})

it('accelerates once and coasts forward until the next power stroke', () => {
  const speed = (t: number) => (forwardDistance(t + 0.0001) - forwardDistance(t)) / 0.0001
  for (let cycle = 0; cycle < 3; cycle++) {
    const base = cycle * pulsePeriod
    for (let i = 1; i < 400; i++) {
      const t = i / 100
      const v = speed(base + t)
      expect(v).toBeGreaterThan(0)
      if (t === flatTime || t === thrustTime) continue
      expect(v > speed(base + t - 0.01)).toBe(t > flatTime && t < thrustTime)
    }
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
  expect(new Set(model.oralArms.arms.map(arm => arm.material)).size).toBe(1)
  expect(new Set(meshes(model).map(mesh => mesh.geometry)).size).toBe(meshes(model).length)
  const listeners = Array.from(resources, resource => {
    const onDispose = vi.fn()
    resource.addEventListener('dispose', onDispose)
    return onDispose
  })
  model.dispose()
  expect(model.parent).toBeNull()
  for (const listener of listeners) expect(listener).toHaveBeenCalledTimes(1)
})

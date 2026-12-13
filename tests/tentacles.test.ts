import { pulsePeriod } from '../src/animation/pulse'
import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { Bell } from '../src/jellyfish/Bell'
import { Tentacles } from '../src/jellyfish/Tentacles'

it('reproduces tapered strands and keeps all 32 roots attached through the pulse', () => {
  const bell = new Bell()
  const mesh = new Tentacles()
  const g = mesh.geometry
  const { position, normal } = g.attributes
  const index = g.index!
  const initial = position.array.slice()
  expect(index.array.every(i => i < position.count)).toBe(true)
  const point = new Vector3()
  function center(start: number) {
    const sum = new Vector3()
    for (let i = 0; i < 8; i++) sum.add(point.fromBufferAttribute(position, start + i))
    return sum.divideScalar(8)
  }
  for (let step = 0; step <= 48; step++) {
    const time = pulsePeriod * step / 48
    bell.update(time)
    mesh.update(time)
    expect(g.index).toBe(index)
    expect(g.attributes.position).toBe(position)
    expect(g.attributes.normal).toBe(normal)
    expect(position.array.every(Number.isFinite)).toBe(true)
    expect(normal.array.every(Number.isFinite)).toBe(true)
    for (let i = 0; i < 32; i++) {
      const start = i * 65 * 8
      const tip = start + 64 * 8
      const root = center(start)
      expect(root.distanceTo(bell.rimAttachmentPosition(i * Math.PI / 16))).toBeLessThan(1e-6)
      const rootRadius = point.fromBufferAttribute(position, start).distanceTo(root)
      const end = center(tip)
      expect(point.fromBufferAttribute(position, tip).distanceTo(end)).toBeLessThan(rootRadius)
    }
  }
  mesh.update(0)
  expect(position.array.every((v, i) => v === initial[i])).toBe(true)
})

it('keeps tube frames aligned across successive animation frames', () => {
  const mesh = new Tentacles()
  const normals = mesh.geometry.attributes.normal
  const before = normals.array.slice()
  const n = new Vector3()
  let minimum = 1
  for (let frame = 1; frame <= pulsePeriod * 60; frame++) {
    mesh.update(frame / 60)
    for (let i = 0; i < normals.count; i += 8) {
      n.fromBufferAttribute(normals, i)
      minimum = Math.min(minimum, n.x * before[i*3] + n.y * before[i*3+1] + n.z * before[i*3+2])
    }
    before.set(normals.array)
  }
  expect(minimum).toBeGreaterThan(0.99)
})

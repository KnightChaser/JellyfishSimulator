import { pulsePeriod } from '../src/animation/pulse'
import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { rows } from '../src/jellyfish/bellShell'
import { Bell } from '../src/jellyfish/Bell'
import { OralArms } from '../src/jellyfish/OralArms'

it('keeps arm roots on the moving crown and preserves smooth, tapered sections', () => {
  const bell = new Bell()
  const group = new OralArms()
  expect(group.arms).toHaveLength(4)
  const buffers = group.arms.map(arm => arm.geometry.attributes.position)
  const initial = buffers.map(p => p.array.slice())
  const left = new Vector3(), direction = new Vector3(), previous = new Vector3()
  for (let step = 0; step <= 48; step++) {
    const t = pulsePeriod * step / 48
    bell.update(t)
    group.update(t)
    for (const [i, arm] of group.arms.entries()) {
      const { position, normal } = arm.geometry.attributes
      expect(position).toBe(buffers[i])
      expect(normal.array.every(Number.isFinite)).toBe(true)
      const angle = Math.PI / 8 + i * Math.PI / 2
      const anchor = bell.innerSurfacePosition(5 / rows, angle)
      const inward = anchor.clone().sub(bell.outerSurfacePosition(5 / rows, angle))
      for (let j = 0; j < 48; j++) {
        const offset = left.fromBufferAttribute(position, j).sub(anchor)
        if (offset.dot(inward) <= 0) throw new Error('Arm root points into tissue')
      }
      expect(left.fromBufferAttribute(position, position.count - 2).distanceTo(anchor)).toBeLessThan(1e-6)
      const front = new Vector3(), back = new Vector3()
      let minimumRatio = Infinity
      let widest = 0
      let minDot = 1
      for (let row = 0; row <= 80; row++) {
        left.fromBufferAttribute(position, row * 24)
        direction.fromBufferAttribute(position, row * 24 + 12).sub(left)
        front.fromBufferAttribute(position, row * 24 + 6)
        back.fromBufferAttribute(position, row * 24 + 18)
        minimumRatio = Math.min(minimumRatio, front.distanceTo(back) / direction.length())
        widest = Math.max(widest, direction.length())
        if (row === 80) expect(direction.length()).toBeLessThan(widest / 5)
        direction.normalize()
        if (row) minDot = Math.min(minDot, previous.dot(direction))
        previous.copy(direction)
      }
      expect(minimumRatio).toBeGreaterThan(0.32)
      expect(minDot).toBeGreaterThan(0.8)
    }
  }
  group.update(0)
  buffers.forEach((p, i) => expect(p.array.every((v, j) => v === initial[i][j])).toBe(true))
})

it('closes every arm with consistently wound faces and positive enclosed volume', () => {
  const group = new OralArms()
  for (const arm of group.arms) {
    const { index, attributes } = arm.geometry
    const edges = new Set<number>()
    const count = attributes.position.count
    const a = new Vector3(), b = new Vector3(), c = new Vector3()
    let volume = 0
    for (let i = 0; i < index!.count; i += 3) {
      const triangle = [index!.getX(i), index!.getX(i + 1), index!.getX(i + 2)]
      for (let j = 0; j < 3; j++) {
        const key = triangle[j] * count + triangle[(j + 1) % 3]
        if (edges.has(key)) throw new Error('Repeated directed edge')
        edges.add(key)
      }
      a.fromBufferAttribute(attributes.position, triangle[0])
      b.fromBufferAttribute(attributes.position, triangle[1])
      c.fromBufferAttribute(attributes.position, triangle[2])
      volume += a.dot(b.cross(c)) / 6
    }
    for (const key of edges) {
      const reverse = (key % count) * count + Math.floor(key / count)
      if (!edges.has(reverse)) throw new Error('Open edge')
    }
    expect(volume).toBeGreaterThan(0.05)
  }
})

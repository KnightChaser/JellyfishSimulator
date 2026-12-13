import { pulsePeriod } from '../src/animation/pulse'
import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { Bell } from '../src/jellyfish/Bell'
import { OralArms } from '../src/jellyfish/OralArms'

it('keeps ribbon centers on the moving crown and preserves smooth, tapered sections', () => {
  const bell = new Bell()
  const group = new OralArms()
  expect(group.arms).toHaveLength(4)
  const buffers = group.arms.map(arm => arm.geometry.attributes.position)
  const initial = buffers.map(p => p.array.slice())
  const left = new Vector3(), direction = new Vector3(), previous = new Vector3()
  for (let step = 0; step <= 16; step++) {
    const t = pulsePeriod * step / 16
    bell.update(t)
    group.update(t)
    for (const [i, arm] of group.arms.entries()) {
      const { position, normal } = arm.geometry.attributes
      expect(position).toBe(buffers[i])
      expect(normal.array.every(Number.isFinite)).toBe(true)
      const anchor = new Vector3().fromBufferAttribute(bell.geometry.attributes.position, 1 + 4 * 96 + 6 + i * 24)
      expect(left.fromBufferAttribute(position, 4).distanceTo(anchor)).toBeLessThan(1e-6)
      let widest = 0
      let minDot = 1
      for (let row = 0; row <= 80; row++) {
        left.fromBufferAttribute(position, row * 9)
        direction.fromBufferAttribute(position, row * 9 + 8).sub(left)
        widest = Math.max(widest, direction.length())
        if (row === 80) expect(direction.length()).toBeLessThan(widest / 5)
        direction.normalize()
        if (row) minDot = Math.min(minDot, previous.dot(direction))
        previous.copy(direction)
      }
      expect(minDot).toBeGreaterThan(0.8)
    }
  }
  group.update(0)
  buffers.forEach((p, i) => expect(p.array.every((v, j) => v === initial[i][j])).toBe(true))
})

import { flatTime, pulsePeriod, thrustTime } from '../src/animation/pulse'
import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { Bell, marginPosition } from '../src/jellyfish/Bell'

it('keeps the same nondegenerate indexed surface throughout the pulse', () => {
  const bell = new Bell()
  const g = bell.geometry
  const index = g.index!
  const { position, normal, uv } = g.attributes
  const initial = position.array.slice()
  expect(uv.count).toBe(position.count)
  expect(uv.array.every(v => v >= 0 && v <= 1)).toBe(true)
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  for (let step = 0; step <= 8; step++) {
    const time = step * pulsePeriod / 8
    bell.update(time)
    expect(g.index).toBe(index)
    expect(g.attributes.position).toBe(position)
    expect(g.attributes.normal).toBe(normal)
    expect(normal.array.every(Number.isFinite)).toBe(true)
    expect(normal.getY(0)).toBeCloseTo(1)
    let minimumArea = Infinity
    for (let i = 0; i < index.count; i += 3) {
      a.fromBufferAttribute(position, index.getX(i))
      b.fromBufferAttribute(position, index.getX(i + 1))
      c.fromBufferAttribute(position, index.getX(i + 2))
      minimumArea = Math.min(minimumArea, b.sub(a).cross(c.sub(a)).length())
    }
    expect(minimumArea).toBeGreaterThan(0)
    const last = position.count - 1
    a.fromBufferAttribute(position, last)
    b.fromBufferAttribute(position, last - 95)
    expect(marginPosition(-Math.PI / 96, time).distanceTo(a.lerp(b, 0.5))).toBeLessThan(1e-6)
  }
  expect(position.array).toEqual(initial)
})

it('sweeps from a shallow, wide bell to a tall, tucked dome', () => {
  const bell = new Bell()
  const p = bell.geometry.attributes.position
  bell.update(flatTime)
  const open = marginPosition(0, flatTime)
  const spreadHeight = p.getY(0) - open.y
  expect(spreadHeight / (2 * open.x)).toBeLessThan(0.2)
  bell.update(thrustTime)
  const tucked = marginPosition(0, thrustTime)
  expect(p.getY(0) - tucked.y).toBeGreaterThan(2.4 * spreadHeight)
  expect(tucked.x).toBeLessThan(0.55 * open.x)
})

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

it('keeps the dome stable while the skirt flares down and folds up', () => {
  const bell = new Bell()
  const p = bell.geometry.attributes.position
  bell.update(flatTime)
  const open = p.array.slice()
  bell.update(thrustTime)
  const crownTravel = p.getY(0) - open[1]
  expect(crownTravel).toBeGreaterThan(0)
  expect(crownTravel).toBeLessThan(0.15)
  let upperMax = 0
  let skirtMin = Infinity
  for (let i = 1; i < p.count; i++) {
    const u = Math.ceil(i / 96) / 48
    const travel = Math.hypot(p.getX(i) - open[3 * i],
      p.getY(i) - open[3 * i + 1], p.getZ(i) - open[3 * i + 2])
    if (u <= 0.45) upperMax = Math.max(upperMax, travel)
    if (u >= 0.65) skirtMin = Math.min(skirtMin, travel)
  }
  expect(skirtMin).toBeGreaterThan(1.8 * upperMax)
  const spread = marginPosition(0, flatTime)
  const tucked = marginPosition(0, thrustTime)
  expect(tucked.y).toBeGreaterThan(spread.y)
  expect(spread.x - tucked.x).toBeGreaterThan(4 * upperMax)
  expect(tucked.x).toBeLessThan(0.57 * spread.x)
})

it('keeps each meridian continuous across the dome and skirt through a stroke', () => {
  const bell = new Bell()
  const { position } = bell.geometry.attributes
  const previous = new Vector3(), current = new Vector3()
  let minimumDrop = Infinity
  let largestStep = 0
  for (let frame = 0; frame <= 120; frame++) {
    bell.update(frame * pulsePeriod / 120)
    for (let column = 0; column < 96; column++) {
      previous.fromBufferAttribute(position, 0)
      for (let i = 1 + column; i < position.count; i += 96) {
        current.fromBufferAttribute(position, i)
        minimumDrop = Math.min(minimumDrop, previous.y - current.y)
        largestStep = Math.max(largestStep, current.distanceTo(previous))
        previous.copy(current)
      }
    }
  }
  expect(minimumDrop).toBeGreaterThan(0)
  expect(largestStep).toBeLessThan(0.06)
})

it('concentrates inward curvature near the shoulder and eases it toward the hem', () => {
  const bell = new Bell()
  bell.update(thrustTime)
  const p = bell.geometry.attributes.position
  for (let column = 0; column < 96; column++) {
    const section = Array.from({ length: 49 }, (_, row) => {
      const i = row === 0 ? 0 : 1 + (row - 1) * 96 + column
      return new Vector3(Math.hypot(p.getX(i), p.getZ(i)), p.getY(i), 0)
    })
    // Signed inverse circumradius of three consecutive meridian samples.
    const curvature = section.slice(1, -1).map((b, i) => {
      const a = section[i], c = section[i + 2]
      const ab = b.clone().sub(a), bc = c.clone().sub(b)
      const denominator = ab.length() * bc.length() * a.distanceTo(c)
      return 2 * ab.cross(bc).z / denominator
    })
    const peak = Math.min(...curvature)
    const u = (curvature.indexOf(peak) + 1) / 48
    expect(u).toBeGreaterThanOrEqual(0.55)
    expect(u).toBeLessThanOrEqual(0.7)
    expect(curvature[0]).toBeGreaterThan(curvature[11])
    expect(curvature[11]).toBeGreaterThan(curvature[21])
    expect(curvature[21]).toBeGreaterThan(peak)
    expect(curvature[46]).toBeGreaterThan(peak * 0.85)
    expect(Math.max(...curvature)).toBeLessThan(0)
  }
})

it('lets different parts of the hem trail the stroke and settle without recoil', () => {
  const bell = new Bell()
  const p = bell.geometry.attributes.position
  const start = p.count - 96
  const radius = (i: number) => Math.hypot(p.getX(start + i), p.getZ(start + i))
  const neutral = Array.from({ length: 96 }, (_, i) => radius(i))
  for (let cycle = 0; cycle < 3; cycle++) {
    const offset = cycle * pulsePeriod
    bell.update(offset + flatTime)
    const open = neutral.map((_, i) => radius(i))
    bell.update(offset + (flatTime + thrustTime) / 2)
    const mid = open.map((_, i) => radius(i))
    bell.update(offset + thrustTime)
    const closed = mid.map((_, i) => radius(i))
    const progress = mid.map((r, i) => (open[i] - r) / (open[i] - closed[i]))
    expect(Math.max(...progress)).toBeLessThan(0.5)
    expect(Math.max(...progress) - Math.min(...progress)).toBeGreaterThan(0.025)
    const previous = closed.slice()
    for (let step = 1; step <= 60; step++) {
      bell.update(offset + thrustTime + step * (pulsePeriod - thrustTime) / 60)
      for (let i = 0; i < previous.length; i++) {
        const r = radius(i)
        if (r < previous[i] - 1e-6 || r > neutral[i] + 1e-6) throw new Error('Hem recoil')
        previous[i] = r
      }
    }
    expect(previous).toEqual(neutral)
  }
})

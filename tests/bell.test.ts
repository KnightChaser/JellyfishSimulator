import { lipCenter, columns, surfaceSize } from '../src/jellyfish/bellShell'
import { evaluate, referenceRing } from '../src/jellyfish/bellProfile'
import { deformation, flatTime, pulsePeriod, restTime, thrustTime } from '../src/animation/pulse'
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
  for (let step = 0; step <= 120; step++) {
    const time = step * pulsePeriod / 120
    const before = position.array.slice()
    bell.update(time)
    let maxTravel = 0
    for (let i = 0; i < before.length; i += 3) {
      maxTravel = Math.max(maxTravel, a.fromArray(before, i).distanceTo(b.fromBufferAttribute(position, i / 3)))
    }
    expect(maxTravel).toBeLessThan(0.065)
    expect(g.index).toBe(index)
    expect(g.attributes.position).toBe(position)
    expect(g.attributes.normal).toBe(normal)
    expect(position.array.every(Number.isFinite)).toBe(true)
    expect(normal.array.every(Number.isFinite)).toBe(true)
    expect(normal.getY(0)).toBeCloseTo(1)
    let minimumArea = Infinity
    for (let i = 0; i < index.count; i += 3) {
      a.fromBufferAttribute(position, index.getX(i))
      b.fromBufferAttribute(position, index.getX(i + 1))
      c.fromBufferAttribute(position, index.getX(i + 2))
      const face = b.sub(a).cross(c.sub(a))
      minimumArea = Math.min(minimumArea, face.length())
      if (face.dot(c.fromBufferAttribute(normal, index.getX(i))) <= 0) throw new Error('Reversed face')
    }
    expect(minimumArea).toBeGreaterThan(0)
    const last = lipCenter + columns - 1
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
  let skirtMax = 0
  for (let i = 1; i < surfaceSize; i++) {
    const { h } = referenceRing(Math.ceil(i / 96) / 48)
    const travel = Math.hypot(p.getX(i) - open[3 * i],
      p.getY(i) - open[3 * i + 1], p.getZ(i) - open[3 * i + 2])
    if (h <= 0.50) upperMax = Math.max(upperMax, travel)
    if (h >= 0.67) skirtMax = Math.max(skirtMax, travel)
  }
  expect(upperMax).toBeLessThanOrEqual(0.4 * skirtMax)
  const spread = marginPosition(0, flatTime)
  const tucked = marginPosition(0, thrustTime)
  expect(tucked.y).toBeGreaterThan(spread.y)
  const rest = marginPosition(0, 0)
  expect(tucked.x).toBeLessThan(rest.x)
  expect(rest.x).toBeLessThan(spread.x)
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
      for (let i = 1 + column; i < surfaceSize; i += 96) {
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

it('uses neutral height for material regions and flares below the shoulder only when expanded', () => {
  const rings = Array.from({ length: 241 }, (_, i) => referenceRing(i / 240))
  const top = rings[0].y.rest
  for (const ring of rings) {
    expect(ring.h).toBeCloseTo((top - ring.y.rest) / (top - rings[240].y.rest), 10)
  }
  expect(rings[160].h).toBeLessThan(0.67)
  const flare = [0, flatTime, thrustTime].map(time => {
    const d = deformation(time)
    const points = rings.map(r => new Vector3(evaluate(r.radius, d), evaluate(r.y, d), 0))
    for (let i = 1; i < 240; i++) {
      const a = points[i - 1], b = points[i], c = points[i + 1]
      const ab = b.clone().sub(a), bc = c.clone().sub(b)
      const denominator = ab.length() * bc.length() * a.distanceTo(c)
      const curvature = 2 * ab.cross(bc).z / denominator
      const h = rings[i].h
      if (h > 0.03 && h < 0.47) expect(curvature).toBeLessThan(0)
      if (h > 0.74 && h < 0.97) {
        if (time === flatTime) expect(curvature).toBeGreaterThan(0)
        if (time === 0) expect(curvature).toBeLessThan(0)
      }
    }
    if (time === flatTime) expect(points[240].x).toBeGreaterThan(points[239].x)
    else expect(points[240].x).toBeLessThan(points[239].x)
    return points[240].x - points[210].x
  })
  expect(flare[1] - flare[0]).toBeGreaterThan(0.15)
  expect(flare[0]).toBeLessThan(0)
  expect(flare[2]).toBeLessThan(flare[0])
})

it('lets different parts of the hem trail the stroke and settle without recoil', () => {
  const bell = new Bell()
  const p = bell.geometry.attributes.position
  const start = surfaceSize - 96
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

it('recovers without a second flare and holds the whole neutral shell through glide', () => {
  const bell = new Bell()
  const p = bell.geometry.attributes.position
  const rest = p.array.slice()
  bell.update(thrustTime)
  const previous = p.array.slice()
  for (let frame = 1; frame <= 40; frame++) {
    bell.update(thrustTime + (restTime - thrustTime) * frame / 40)
    for (let i = 0; i < surfaceSize * 3; i++) {
      const remaining = rest[i] - p.array[i]
      if (Math.abs(remaining) > Math.abs(rest[i] - previous[i]) + 1e-6 ||
          remaining * (rest[i] - previous[i]) < -1e-10) throw new Error('Overshoot during recovery')
    }
    previous.set(p.array)
  }
  for (let frame = 0; frame <= 40; frame++) {
    bell.update(restTime + (pulsePeriod - restTime) * frame / 40)
    expect(p.array.every((v, i) => v === rest[i])).toBe(true)
  }
})

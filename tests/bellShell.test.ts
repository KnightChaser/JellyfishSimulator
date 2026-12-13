import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { flatTime, pulsePeriod, thrustTime } from '../src/animation/pulse'
import { Bell, marginPosition } from '../src/jellyfish/Bell'
import { columns, rows, surfaceSize, vertexCount } from '../src/jellyfish/bellShell'

it('encloses one connected tissue volume with opposite edge pairs and Euler characteristic two', () => {
  const { index, attributes } = new Bell().geometry
  const edges = new Set<number>()
  const neighbors = Array.from({ length: vertexCount }, () => new Set<number>())
  for (let i = 0; i < index!.count; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = index!.getX(i + j), b = index!.getX(i + (j + 1) % 3)
      neighbors[a].add(b)
      edges.add(a * vertexCount + b)
    }
  }
  expect(edges.size).toBe(index!.count)
  for (const key of edges) {
    const reverse = (key % vertexCount) * vertexCount + Math.floor(key / vertexCount)
    if (!edges.has(reverse)) throw new Error('Open boundary')
  }
  const visited = new Set([0])
  for (const v of visited) for (const n of neighbors[v]) visited.add(n)
  expect(visited.size).toBe(attributes.position.count)
  expect(visited.size - edges.size / 2 + index!.count / 3).toBe(2)
})

it('maintains positive volume, paired thickness and conservative bounds throughout the stroke', () => {
  const bell = new Bell()
  const { attributes, boundingSphere, index } = bell.geometry
  const p = attributes.position
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  for (let step = 0; step <= 80; step++) {
    const time = pulsePeriod * step / 80
    bell.update(time)
    let volume = 0
    for (let i = 0; i < index!.count; i += 3) {
      a.fromBufferAttribute(p, index!.getX(i))
      b.fromBufferAttribute(p, index!.getX(i + 1))
      c.fromBufferAttribute(p, index!.getX(i + 2))
      volume += a.dot(b.cross(c)) / 6
    }
    expect(volume).toBeGreaterThan(0)
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i)
      if (!boundingSphere!.containsPoint(a)) throw new Error('Outside bounds')
      if (i >= surfaceSize) continue
      b.fromBufferAttribute(p, i + surfaceSize)
      const width = a.distanceTo(b)
      if (width < 0.03499 || width > 0.19001) throw new Error('Invalid thickness')
      if (i && a.x * b.x + a.z * b.z <= 0) throw new Error('Crossed axis')
    }
    expect(p.getY(0) - p.getY(surfaceSize)).toBeCloseTo(0.19, 6)
    expect(a.fromBufferAttribute(p, surfaceSize - 1)
      .distanceTo(b.fromBufferAttribute(p, 2 * surfaceSize - 1))).toBeCloseTo(0.035, 6)
    expect(bell.rimAttachmentPosition(-0.03).distanceTo(marginPosition(-0.03, time))).toBeLessThan(1e-6)
    expect(bell.innerSurfacePosition(1, -2 * Math.PI / columns)
      .distanceTo(b.fromBufferAttribute(p, 2 * surfaceSize - 1))).toBeLessThan(1e-6)
  }
})

// Each triangle lies within a single angular sector. Cut each sector along
// its edge and halfway through its faces (including the diagonal crossings).
it('keeps the wall and lip sections simple across the bell', () => {
  const bell = new Bell()
  const p = bell.geometry.attributes.position
  const starts = Array.from({ length: rows }, (_, i) => 1 + i * columns)
  const path = [...starts, ...Array.from({ length: (vertexCount - 2 * surfaceSize) / columns },
    (_, i) => 2 * surfaceSize + i * columns), ...starts.map(i => i + surfaceSize).reverse()]
  type Point = { r: number, y: number }
  const turn = (a: Point, b: Point, c: Point) => (b.r - a.r) * (c.y - a.y) - (b.y - a.y) * (c.r - a.r)
  const times = Array.from({ length: 41 }, (_, i) => i * pulsePeriod / 40)
  for (const time of [...times, flatTime, (flatTime + thrustTime) / 2, thrustTime]) {
    bell.update(time)
    for (let col = 0; col < columns; col++) {
      const next = (col + 1) % columns
      const radius = (i: number) => Math.hypot(p.getX(i), p.getZ(i))
      for (const mid of [false, true]) {
        const points = [{ r: 0, y: p.getY(0) }]
        const add = (i: number, j: number) => {
          const r = radius(i), s = radius(j)
          points.push(mid ? { r: 2 * r*s * Math.cos(Math.PI / columns) / (r + s),
            y: (s * p.getY(i) + r * p.getY(j)) / (r + s) } : { r, y: p.getY(i) })
        }
        for (let k = 0; k < path.length; k++) {
          add(path[k] + col, path[k] + next)
          if (!mid || k + 1 === path.length) continue
          if (path[k + 1] < path[k] && path[k] < 2 * surfaceSize) {
            add(path[k + 1] + col, path[k] + next)
          } else add(path[k] + col, path[k + 1] + next)
        }
        points.push({ r: 0, y: p.getY(surfaceSize) })
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1], b = points[i]
          for (let j = i + 2; j < points.length; j++) {
            const c = points[j - 1], d = points[j]
            if (Math.max(c.y, d.y) < Math.min(a.y, b.y) || Math.min(c.y, d.y) > Math.max(a.y, b.y)) continue
            if (turn(a, b, c) * turn(a, b, d) <= 0 && turn(c, d, a) * turn(c, d, b) <= 0) {
              throw new Error(`Intersection at ${time}s, column ${col}, segments ${i}/${j}`)
            }
          }
        }
      }
    }
  }
})

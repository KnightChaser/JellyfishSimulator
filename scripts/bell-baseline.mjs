import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const dir = 'node_modules/.cache/bell-baseline'
await mkdir(dir, { recursive: true })

// Freeze only this diagnostic server. Keep the application's update and render path.
const server = await createServer({
  server: { host: '127.0.0.1' },
  plugins: [{
    name: 'bell-baseline',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/src/main.ts')) return
      const loop = 'renderer.setAnimationLoop((time) => {'
      assert.ok(code.includes(loop))
      return code.replace(loop, `
        import { flatTime, thrustTime, restTime } from './animation/pulse'
        window.poses = { expansion: flatTime, contraction: thrustTime, glide: restTime }
        window.bell = jellyfish.bell
        window.draw = ((time) => {
          camera.position.set(0, 0.3, 4.6)
          camera.lookAt(0, 0.3, 0)
      `)
    },
  }],
})

let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  const page = await browser.newPage({ viewport: { width: 800, height: 480 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => window.draw)
  const lines = ['pose,seconds,degrees,u,radius,y']
  for (const [pose, seconds] of Object.entries(await page.evaluate(() => window.poses))) {
    const positions = await page.evaluate(t => {
      window.draw(t * 1000)
      return Array.from(window.bell.geometry.attributes.position.array)
    }, seconds)
    // v0.1.0 has a shared apex followed by 48 rings, with no duplicate seam.
    const columns = 96
    const rows = 48
    assert.equal(positions.length, 3 * (1 + rows * columns))
    for (const column of [0, 3, 12, 24, 48, 72]) {
      for (let row = 0; row <= rows; row++) {
        const i = row === 0 ? 0 : 3 * (1 + (row - 1) * columns + column)
        const radius = Math.hypot(positions[i], positions[i + 2])
        const y = positions[i + 1]
        assert.ok(Number.isFinite(radius) && Number.isFinite(y))
        lines.push([pose, seconds, column * 360 / columns, row / rows, radius, y].join(','))
      }
    }
    await page.screenshot({ path: dir + '/' + pose + '.png' })
  }
  assert.deepEqual(errors, [])
  await writeFile(dir + '/profiles.csv', lines.join('\n') + '\n')
  console.log('Saved three poses and', lines.length - 1, 'samples in', dir)
} finally {
  await browser?.close()
  await server.close()
}

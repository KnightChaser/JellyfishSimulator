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
        import { flatTime, thrustTime, restTime, pulsePeriod } from './animation/pulse'
        window.period = pulsePeriod
        window.poses = { expansion: flatTime, contraction: thrustTime, glide: restTime }
        import { columns, rows, surfaceSize } from './jellyfish/bellShell'
        window.layout = { columns, rows, surfaceSize }
        window.bell = jellyfish.bell
        const original = jellyfish.bell.material
        const clay = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.75 })
        window.draw = ((time) => {
          const underside = window.underside
          jellyfish.tentacles.visible = jellyfish.oralArms.visible = !underside
          jellyfish.bell.material = underside ? clay : original
          camera.position.set(0, underside ? -2.5 : 0.3, underside ? 3.4 : 4.6)
          camera.lookAt(0, 0.3, 0)
          if (window.view) {
            const [yaw, pitch, distance, height] = window.view
            camera.position.setFromSphericalCoords(distance, Math.PI / 2 - pitch, yaw)
            camera.position.y += height
            camera.lookAt(0, height, 0)
          }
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
  const { columns, rows, surfaceSize } = await page.evaluate(() => window.layout)
  const sections = []
  const lines = ['pose,seconds,degrees,u,radius,y,innerRadius,innerY,thickness']
  for (const [pose, seconds] of Object.entries(await page.evaluate(() => window.poses))) {
    const positions = await page.evaluate(t => {
      window.underside = false
      window.draw(t * 1000)
      return Array.from(window.bell.geometry.attributes.position.array)
    }, seconds)
    const section = []
    const point = i => [Math.hypot(positions[i], positions[i + 2]), positions[i + 1]]
    for (const column of [0, 3, 12, 24, 48, 72]) {
      for (let row = 0; row <= rows; row++) {
        const i = row === 0 ? 0 : 3 * (1 + (row - 1) * columns + column)
        const radius = Math.hypot(positions[i], positions[i + 2])
        const y = positions[i + 1]
        assert.ok(Number.isFinite(radius) && Number.isFinite(y))
        const [innerRadius, innerY] = point(i + 3 * surfaceSize)
        const thickness = Math.hypot(radius - innerRadius, y - innerY)
        assert.ok(thickness > 0)
        lines.push([pose, seconds, column * 360 / columns, row / rows, radius, y,
          innerRadius, innerY, thickness].join(','))
        if (column === 0) section.push([radius, y])
      }
    }
    for (let i = 2 * surfaceSize; i < positions.length / 3; i += columns) section.push(point(3 * i))
    for (let row = rows; row >= 0; row--) {
      section.push(point(3 * (surfaceSize + (row ? 1 + (row - 1) * columns : 0))))
    }
    sections.push({ pose, seconds, section })
    await page.screenshot({ path: dir + '/' + pose + '.png' })
    await page.evaluate(t => {
      window.underside = true
      window.draw(t * 1000)
    }, seconds)
    await page.screenshot({ path: dir + '/' + pose + '-underside.png' })
  }
  const plot = await page.evaluate(poses => {
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 340
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#10172a'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.font = '20px sans-serif'
    poses.forEach(({ pose, seconds, section }, i) => {
      ctx.fillStyle = ['#43dfc8', '#ffa567', '#ba9afa'][i]
      ctx.fillText(pose + '  /  ' + seconds + ' s', 30 + i * 360, 40)
      ctx.beginPath()
      for (const [r, y] of section) ctx.lineTo(30 + i * 360 + 230 * r, 260 - 230 * y)
      ctx.fill()
    })
    ctx.fillStyle = 'white'
    ctx.fillRect(30, 313, 46, 2)
    ctx.font = '15px sans-serif'
    ctx.fillText('0.2 scene units     |     Local meridian at 0°     |     Equal scales', 90, 319)
    return canvas.toDataURL().split(',')[1]
  }, sections)
  await writeFile(dir + '/sections.png', Buffer.from(plot, 'base64'))
  if (process.argv.includes('--review')) {
    const sheets = await page.evaluate(async () => {
      window.underside = false
      const source = document.querySelector('canvas')
      function sheet(cols, rows, width, height) {
        const canvas = document.createElement('canvas')
        canvas.width = width * cols
        canvas.height = height * rows
        const ctx = canvas.getContext('2d')
        return {
          capture(i) {
            ctx.drawImage(source, i % cols * width, Math.floor(i / cols) * height, width, height)
          },
          png: () => canvas.toDataURL().split(',')[1],
        }
      }
      const angles = sheet(3, 6, 440, 264)
      const views = [
        [0, 0, 4.6, 0.3], [Math.PI / 2, 0, 4.6, 0.3], [Math.PI / 4, 0.32, 4.6, 0.3],
        [0, Math.PI / 2, 4.6, 0.3], [0, -0.76, 4.6, 0.3], [0, -0.12, 2.2, -0.04],
      ]
      views.forEach((view, row) => {
        window.view = view
        Object.values(window.poses).forEach((seconds, col) => {
          window.draw(seconds * 1000)
          angles.capture(3 * row + col)
        })
      })
      const playback = sheet(6, 3, 240, 144)
      const period = window.period * 1000
      const phases = [0, 0.32, 0.39, 0.46, 0.62, 0.85]
      let sample = 0
      const start = await new Promise(requestAnimationFrame)
      while (true) {
        const elapsed = (await new Promise(requestAnimationFrame)) - start
        const yaw = 2 * Math.PI * elapsed / (3 * period)
        window.view = [yaw, 0.55 * Math.sin(yaw), 4.6, 0.3]
        window.draw(elapsed)
        if (sample < 18 && elapsed >= period * (Math.floor(sample / 6) + phases[sample % 6])) {
          playback.capture(sample++)
        }
        if (elapsed >= 3 * period) break
      }
      if (sample !== 18) throw new Error('Incomplete playback')
      return { angles: angles.png(), playback: playback.png() }
    })
    for (const [name, data] of Object.entries(sheets)) {
      await writeFile(dir + '/' + name + '.png', Buffer.from(data, 'base64'))
    }
  }
  assert.deepEqual(errors, [])
  await writeFile(dir + '/profiles.csv', lines.join('\n') + '\n')
  console.log('Saved three poses and', lines.length - 1, 'samples in', dir)
} finally {
  await browser?.close()
  await server.close()
}

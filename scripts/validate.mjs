import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { build, preview } from 'vite'

const extended = process.argv.includes('--extended')
const outDir = 'node_modules/.cache/jellyfish-validation'

// Instrument only the validation build. Count calls across the whole composer.
await build({
  build: { outDir },
  plugins: [{
    name: 'validation-stats',
    transform(code, id) {
      if (!id.endsWith('/src/main.ts')) return
      return code.replace('  composer.render()', `
        renderer.info.autoReset = false
        renderer.info.reset()
        composer.render()
        window.metrics.frames.push(time)
      `) + '\nwindow.metrics = { renderer, camera, composer, jellyfish, frames: [] }'
    },
  }],
})

const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1' } })
let browser
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'msedge',
    args: ['--force_high_performance_gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  })
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const session = await page.context().newCDPSession(page)
  await session.send('Performance.enable')
  const url = server.resolvedUrls.local[0]
  await page.goto(url + '?pbr')
  await page.waitForFunction(() => window.metrics?.frames.length > 10)
  assert.equal(await page.evaluate(() => window.metrics.renderer.getContext().getError()), 0)
  assert.deepEqual(errors, [])
  console.log('PBR fallback rendered')
  await page.goto(url)
  await page.waitForFunction(() => window.metrics?.frames.length > 10)
  console.log(browser.version(), await page.evaluate(() => {
    const gl = window.metrics.renderer.getContext()
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      samples: window.metrics.composer.readBuffer.samples,
      gpu: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'unknown',
      size: [gl.drawingBufferWidth, gl.drawingBufferHeight], dpr: devicePixelRatio,
    }
  }))

  if (extended) await page.waitForTimeout(4000)
  await page.evaluate(() => { window.metrics.frames.length = 0 })
  let previous
  for (let i = 0; i <= (extended ? 10 : 1); i++) {
    if (i) await page.waitForTimeout(extended ? 30100 : 1000)
    const sample = await page.evaluate(() => {
      const { frames, renderer, jellyfish } = window.metrics
      const { memory, programs, render } = renderer.info
      return {
        frames: frames.length, yaw: jellyfish.rotation.y, ...memory, programs: programs.length,
        calls: render.calls, triangles: render.triangles, error: renderer.getContext().getError(),
      }
    })
    const { metrics } = await session.send('Performance.getMetrics')
    const heap = metrics.find(metric => metric.name === 'JSHeapUsedSize').value
    console.log({ ...sample, heapMiB: (heap / 1048576).toFixed(1) })
    assert.equal(sample.error, 0)
    if (previous) {
      assert.ok(sample.frames > previous.frames)
      assert.notEqual(sample.yaw, previous.yaw)
      for (const key of ['geometries', 'textures', 'programs']) assert.equal(sample[key], previous[key])
    }
    previous = sample
  }

  const result = await page.evaluate(() => {
    const { frames } = window.metrics
    const dt = frames.slice(1).map((t, i) => t - frames[i]).sort((a, b) => a - b)
    const seconds = (frames.at(-1) - frames[0]) / 1000
    const percentile = q => dt[Math.floor(q * (dt.length - 1))]
    return { seconds, fps: dt.length / seconds, median: percentile(0.5), p95: percentile(0.95), p99: percentile(0.99) }
  })
  console.log(result)
  if (extended) assert.ok(result.seconds >= 300)
  const pose = () => page.evaluate(() => {
    const { camera } = window.metrics
    return [camera.position.x, Math.hypot(camera.position.x, camera.position.y + 1.6, camera.position.z)]
  })
  const [x, distance] = await pose()
  await page.mouse.move(950, 540)
  await page.mouse.down()
  await page.mouse.move(1320, 660, { steps: 10 })
  await page.mouse.up()
  await page.mouse.wheel(0, -240)
  await page.waitForTimeout(500)
  const [newX, newDistance] = await pose()
  assert.notEqual(x, newX)
  assert.ok(newDistance < distance)
  await page.setViewportSize({ width: 540, height: 800 })
  await page.waitForFunction(() => window.metrics.camera.aspect === 540 / 800)
  const sizes = await page.evaluate(() => {
    const { renderer, composer } = window.metrics
    return [renderer.domElement, composer.readBuffer].map(target => [target.width, target.height])
  })
  assert.deepEqual(sizes, [[540, 800], [540, 800]])
  const released = await page.evaluate(() => {
    const gl = window.metrics.renderer.getContext()
    const supported = !!gl.getExtension('WEBGL_lose_context')
    window.dispatchEvent(new PageTransitionEvent('pagehide'))
    return !supported || gl.isContextLost()
  })
  assert.ok(released)
  assert.equal(await page.locator('canvas').count(), 0)
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  await browser?.close()
  server.httpServer.close()
}

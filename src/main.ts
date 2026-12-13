import { trackingDistance } from './animation/pulse'
import { createComposer } from './scene/postprocessing'
import { setupLighting } from './scene/lighting'
import { Jellyfish } from './jellyfish/Jellyfish'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { resize } from './resize'
import './style.css'

const scene = new THREE.Scene()
// Linear input calibrated for a #050818 background after ACES at exposure 1.05.
scene.background = new THREE.Color(0.007217, 0.009489, 0.023652)

const renderer = new THREE.WebGLRenderer({ powerPreference: 'high-performance' })
document.body.append(renderer.domElement)

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
camera.position.set(0, -1.7, 7.6)
const controls = new OrbitControls(camera, renderer.domElement)
controls.target.y = -1.6
controls.update()
controls.enablePan = false
controls.minDistance = 1.5
controls.maxDistance = 15

const environment = setupLighting(scene, renderer)
const composer = createComposer(renderer, scene, camera)

const jellyfish = new Jellyfish(!new URLSearchParams(location.search).has('pbr'))
// Camera-relative coordinates preserve orbit controls and long-run precision.
const swimmingFrame = new THREE.Group()
swimmingFrame.add(jellyfish)
scene.add(swimmingFrame)

function fitViewport() {
  resize(camera, renderer, window.innerWidth, window.innerHeight, window.devicePixelRatio, composer)
}

window.addEventListener('resize', fitViewport)
fitViewport()
renderer.setAnimationLoop((time) => {
  const seconds = time / 1000
  jellyfish.update(seconds)
  swimmingFrame.position.y = -trackingDistance(seconds)
  composer.render()
})

function onPageHide(event: PageTransitionEvent) {
  if (!event.persisted) dispose()
}

function dispose() {
  window.removeEventListener('pagehide', onPageHide)
  renderer.setAnimationLoop(null)
  window.removeEventListener('resize', fitViewport)
  controls.dispose()
  jellyfish.dispose()
  scene.environment = null
  for (const pass of composer.passes) pass.dispose()
  composer.dispose()
  environment.dispose()
  // The canvas is retired permanently. Release internal transmission targets too.
  const canReleaseContext = renderer.extensions.has('WEBGL_lose_context')
  renderer.dispose()
  if (canReleaseContext) renderer.forceContextLoss()
  renderer.domElement.remove()
}

window.addEventListener('pagehide', onPageHide)
if (import.meta.hot) import.meta.hot.dispose(dispose)

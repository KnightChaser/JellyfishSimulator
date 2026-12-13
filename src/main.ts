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

const renderer = new THREE.WebGLRenderer()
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
scene.add(jellyfish)

function fitViewport() {
  resize(camera, renderer, window.innerWidth, window.innerHeight, window.devicePixelRatio, composer)
}

window.addEventListener('resize', fitViewport)
fitViewport()
renderer.setAnimationLoop((time) => {
  jellyfish.update(time / 1000)
  composer.render()
})

if (import.meta.hot) import.meta.hot.dispose(() => {
  renderer.setAnimationLoop(null)
  window.removeEventListener('resize', fitViewport)
  controls.dispose()
  for (const pass of composer.passes) pass.dispose()
  composer.dispose()
  environment.dispose()
  renderer.dispose()
  renderer.domElement.remove()
})

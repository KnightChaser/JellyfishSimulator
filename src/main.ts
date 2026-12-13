import { setupLighting } from './scene/lighting'
import { Jellyfish } from './jellyfish/Jellyfish'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { resize } from './resize'
import './style.css'

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x050818)

const renderer = new THREE.WebGLRenderer({ antialias: true })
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
if (import.meta.hot) import.meta.hot.dispose(() => environment.dispose())

const jellyfish = new Jellyfish(!new URLSearchParams(location.search).has('pbr'))
scene.add(jellyfish)

function fitViewport() {
  resize(camera, renderer, window.innerWidth, window.innerHeight, window.devicePixelRatio)
}

window.addEventListener('resize', fitViewport)
fitViewport()
renderer.setAnimationLoop((time) => {
  jellyfish.update(time / 1000)
  renderer.render(scene, camera)
})

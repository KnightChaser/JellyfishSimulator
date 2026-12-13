import { OralArms } from './jellyfish/OralArms'
import { Tentacles } from './jellyfish/Tentacles'
import { Bell } from './jellyfish/Bell'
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

// Fixed lighting reveals surface curvature during orbit.
const light = new THREE.DirectionalLight(0xfff0ff, 2.5)
light.position.set(-3, 4, 3)
scene.add(light, new THREE.HemisphereLight(0xe6dcff, 0x7352e8, 1.2))
const bell = new Bell()
const tentacles = new Tentacles()
const oralArms = new OralArms()
scene.add(bell, tentacles, oralArms)

function fitViewport() {
  resize(camera, renderer, window.innerWidth, window.innerHeight, window.devicePixelRatio)
}

window.addEventListener('resize', fitViewport)
fitViewport()
renderer.setAnimationLoop((time) => {
  const seconds = time / 1000
  bell.update(seconds)
  tentacles.update(seconds)
  oralArms.update(seconds)
  renderer.render(scene, camera)
})

import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { resize } from './resize'
import './style.css'

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x050818)

const renderer = new THREE.WebGLRenderer({ antialias: true })
document.body.append(renderer.domElement)

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
camera.position.z = 5
const controls = new OrbitControls(camera, renderer.domElement)
controls.enablePan = false
controls.minDistance = 1.5
controls.maxDistance = 15

// A fixed light makes camera movement visible on the test sphere.
const light = new THREE.DirectionalLight(0xfff0ff, 2.5)
light.position.set(-3, 4, 3)
scene.add(light, new THREE.HemisphereLight(0xe6dcff, 0x7352e8, 1.2))
scene.add(new THREE.Mesh(
  new THREE.SphereGeometry(1, 64, 48),
  new THREE.MeshPhongMaterial({ color: 0x9970ed, shininess: 35 }),
))

function fitViewport() {
  resize(camera, renderer, window.innerWidth, window.innerHeight, window.devicePixelRatio)
}

window.addEventListener('resize', fitViewport)
fitViewport()
renderer.setAnimationLoop(() => renderer.render(scene, camera))

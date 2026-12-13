import { AmbientLight, DirectionalLight, PMREMGenerator, Scene, WebGLRenderer } from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

export function setupLighting(scene: Scene, renderer: WebGLRenderer) {
  const key = new DirectionalLight(0xeee2ff, 2.3)
  key.position.set(-3, 4, 3)
  const rim = new DirectionalLight(0x635aff, 3.8)
  rim.position.set(3, 2, -3)
  const fill = new DirectionalLight(0xff78d9, 1.05)
  fill.position.set(2, -3, 2)
  scene.add(key, rim, fill, new AmbientLight(0x9575cb, 0.55))

  // Only reflections use the procedural room. The background stays navy.
  const room = new RoomEnvironment()
  const generator = new PMREMGenerator(renderer)
  const target = generator.fromScene(room, 0.04)
  scene.environment = target.texture
  scene.environmentIntensity = 0.52
  room.dispose()
  generator.dispose()
  return target
}

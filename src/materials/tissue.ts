import {
  BufferAttribute, Color, DoubleSide, FrontSide, MeshPhongMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
} from 'three'

export function bellMaterial() {
  // One double-sided shell with effective optical thickness, no coincident inner mesh.
  return new MeshPhysicalMaterial({
    color: 0xb080ff, metalness: 0, roughness: 0.31,
    transmission: 0.81, thickness: 0.12, ior: 1.34,
    attenuationColor: 0x9060ff, attenuationDistance: 1.5,
    iridescence: 0.25, iridescenceIOR: 1.3,
    emissive: 0x6020b0, emissiveIntensity: 0.2,
    clearcoat: 0.16, clearcoatRoughness: 0.28,
    opacity: 1, transparent: false, side: DoubleSide, depthTest: true, depthWrite: true,
  })
}

export function tentacleMaterial() {
  return new MeshPhongMaterial({
    // Depth writes per covered sample keep the entire tube batch in the transmission pass.
    vertexColors: true, side: FrontSide, transparent: false, alphaToCoverage: true,
    depthTest: true, depthWrite: true,
    emissive: 0x6034ad, emissiveIntensity: 0.22,
    specular: 0x64528c, shininess: 22,
  })
}

// Static RGBA values follow the tube rings as their positions change.
export function strandColors(count: number, segments: number, sides: number) {
  const colors = new BufferAttribute(new Float32Array(count * (segments + 1) * sides * 4), 4)
  const blue = new Color(0x958aff)
  const pink = new Color(0xe395ff)
  const color = new Color()
  let vertex = 0
  for (let i = 0; i < count; i++) {
    color.lerpColors(blue, pink, 0.5 + 0.45 * Math.sin(i * 2.4))
    for (let j = 0; j <= segments; j++) {
      // Keep subpixel tips covered and fade their color even without MSAA.
      const taper = (j / segments) ** 2
      const alpha = 0.92 - 0.26 * taper
      const gain = 0.94 - 0.58 * taper
      for (let k = 0; k < sides; k++) colors.setXYZW(vertex++, color.r * gain, color.g * gain, color.b * gain, alpha)
    }
  }
  return colors
}

export function oralArmMaterial() {
  // MSAA coverage keeps the ribbons in the opaque pass sampled by bell transmission.
  return new MeshStandardMaterial({
    vertexColors: true, side: DoubleSide, alphaToCoverage: true, opacity: 0.65,
    transparent: false, depthTest: true, depthWrite: true,
    roughness: 0.47, metalness: 0,
    emissive: 0x52198e, emissiveIntensity: 0.2,
  })
}

export function ribbonColors(rows: number, across: number) {
  const colors = new BufferAttribute(new Float32Array((rows + 1) * (across + 1) * 3), 3)
  const violet = new Color(0x9761e5)
  const blue = new Color(0x276ae5)
  const color = new Color()
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= across; j++) {
      const v = 2 * j / across - 1
      const accent = (0.5 + 0.5 * Math.sin(29 * i / rows + v * 2)) ** 2
      color.lerpColors(violet, blue, accent * (0.35 + 0.65 * v * v))
      colors.setXYZ(i * (across + 1) + j, color.r, color.g, color.b)
    }
  }
  return colors
}

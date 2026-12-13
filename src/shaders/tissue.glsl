#ifdef TISSUE_BELL
  varying vec2 vBoundary;
#endif
varying vec2 vTissueUv;
uniform float uPulse;
uniform float uNoiseScale;
uniform float uNoiseStrength;
uniform float uRadialStrength;
uniform float uFresnelPower;
uniform float uRimStrength;
uniform float uScatter;
uniform float uEdgeStrength;
uniform vec3 uLavender;
uniform vec3 uBlue;

// Continuous value noise: cubic interpolation of four hashed lattice corners.
float tissueHash(vec2 p) {
  vec3 h = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  h += dot(h, h.yzx + 33.33);
  return fract((h.x + h.y) * h.z);
}

float tissueNoise(vec2 p) {
  vec2 cell = floor(p);
  vec2 t = fract(p);
  t = t * t * (3.0 - 2.0 * t);
  return mix(
    mix(tissueHash(cell), tissueHash(cell + vec2(1, 0)), t.x),
    mix(tissueHash(cell + vec2(0, 1)), tissueHash(cell + vec2(1)), t.x), t.y);
}

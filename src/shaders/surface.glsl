// Filter the finest octave when the surface is distant or edge-on.
vec2 tissueP = vTissueUv * uNoiseScale;
float density = 0.65 * tissueNoise(tissueP) + 0.35 * tissueNoise(2.1 * tissueP);
float detailFade = 1.0 - smoothstep(0.3, 1.0, length(fwidth(tissueP * 12.0)));
float grainTissue = (tissueNoise(tissueP * 12.0) - 0.5) * detailFade;
roughnessFactor = clamp(roughnessFactor + uNoiseStrength *
  (density - 0.4 + 0.65 * grainTissue), 0.1, 0.95);

#ifdef TISSUE_BELL
  // Disk UVs share the seam. Keep atan away from the singularity at the pole.
  vec2 disk = 2.0 * vTissueUv - 1.0;
  float radiusTissue = length(disk);
  float innerTissue = clamp(vBoundary.x, 0.0, 1.0);
  float lipTissue = max(clamp(vBoundary.y, 0.0, 1.0), smoothstep(0.88, 1.0, radiusTissue));
  float interior = innerTissue * (1.0 - lipTissue);
  roughnessFactor += 0.055 * interior - 0.065 * lipTissue;
  float theta = radiusTissue > 0.001 ? atan(disk.y, disk.x) : 0.0;
  float phaseTissue = 16.0 * theta + 1.6 * (density - 0.5) + 0.32 * sin(3.0 * theta);
  float ridge = pow(clamp(0.5 + 0.5 * cos(phaseTissue), 0.0, 1.0), 5.0 + 6.0 * density);
  float canals = ridge * smoothstep(0.14, 0.53, radiusTissue)
    * (1.0 - smoothstep(0.9, 1.02, radiusTissue)) * (0.4 + density);
  diffuseColor.rgb = mix(diffuseColor.rgb, uBlue, (0.65 + 0.20 * interior) * smoothstep(0.2, 0.8, density));
  diffuseColor.rgb *= 0.83 + 0.10 * lipTissue + 0.3 * density + uNoiseStrength * grainTissue;
#else
  // At grazing angles, MSAA can extrapolate UVs past the edge. Bound the cubic highlight.
  float acrossTissue = clamp(abs(vTissueUv.x * 2.0 - 1.0), 0.0, 1.0);
  float fringe = pow(acrossTissue, 3.0);
  float core = 1.0 - smoothstep(0.0, 0.85, acrossTissue);
  diffuseColor.rgb = mix(diffuseColor.rgb, uBlue, 0.38 * density);
  diffuseColor.rgb *= 0.84 + 0.23 * density - 0.19 * core;
  diffuseColor.a *= 0.84 + 0.28 * core + 0.12 * (density - 0.5);
#endif

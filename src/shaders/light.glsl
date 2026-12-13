// Three supplies a face-adjusted view-space normal for double-sided materials.
vec3 tissueN = normalize(normal);
vec3 tissueV = normalize(vViewPosition);
float grazing = pow(1.0 - clamp(dot(tissueN, tissueV), 0.0, 1.0), uFresnelPower);
vec3 tintTissue = mix(uLavender, uBlue, density);

#ifdef TISSUE_BELL
  // Thin-sheet backlighting, not another absorption or reflection calculation.
  vec3 backLight = vec3(0.0);
  #if NUM_DIR_LIGHTS > 0
    for (int i = 0; i < NUM_DIR_LIGHTS; ++i) {
      float back = max(0.0, -dot(tissueN, directionalLights[i].direction));
      backLight += directionalLights[i].color * back * back;
    }
  #endif
  outgoingLight += tintTissue * (uScatter * backLight * (0.5 + density)
    + uRimStrength * grazing * (0.4 + density)
    + uRadialStrength * canals * (0.88 + 0.12 * uPulse));
#else
  outgoingLight += tintTissue * uEdgeStrength * fringe * (0.25 + density) * (0.5 + grazing);
#endif

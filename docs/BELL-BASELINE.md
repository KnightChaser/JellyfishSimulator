# Bell baseline for v0.2.0, Task 01

Clean main at `6adf3107593384ed55fd7b81cfe2e780de9460e1` matched the supplied specification.
Run `node scripts/bell-baseline.mjs` from the repository with dependencies and Edge installed
(or set BROWSER_CHANNEL). Only the local diagnostic Vite server replaces the animation
loop with manual frames. The fixed 800 × 480 close-up uses the normal tissue shaders,
tracking, yaw and composer. Find expansion.png, contraction.png, glide.png and profiles.csv
under `node_modules/.cache/bell-baseline/`. Save copies before rerunning.

## Observed poses

The four-second asymmetric cycle uses separate shoulder timing and forward travel.
The diagnostic reads the phase times from pulse.ts. Each pose has 49 local samples
from apex to rim at 0°, 11.25°, 45°, 90°, 180° and 270°, including opposite scallop
extrema. Radius is measured in the XZ plane. Use equal scales for radius and Y.

| Pose | Seconds | Apex Y | Radius at u = 0.75 | Rim radius | Rim Y |
| --- | ---: | ---: | ---: | ---: | ---: |
| Expansion | 1.28 | 0.710 | 1.157 | 1.390 | −0.117 |
| Contraction | 1.84 | 0.821 | 0.815 | 0.657 | 0.007 |
| Glide | 2.48 | 0.770 | 0.954 | 0.994 | −0.050 |

Values above follow the 0° meridian. The expanded dome spreads broadly but lacks
a distinct outward bend at the hem. Contraction produces a rounded shoulder and
a tucked rim. The relaxed silhouette rounds back in near the edge. README lines
44–48 still describe damped rebound and cached endpoints. The code recovers
without oscillation and samples delayed pulses along each strand.

## Geometry and rendering

Bell.ts uses a shared apex and 48 rings of 96 vertices with wrapped indices,
16 scallops, disk UVs and recomputed normals. The 4,609 vertices form 9,120
triangles with 96 open boundary edges. There is no inner wall or connecting rim.
The neutral radius is 1.06 sin(πu/2) − 0.085u⁴ before the scallop offset.

Six mesh geometries share three materials. The double-sided physical bell uses
transmission 0.81, constant optical thickness 0.12, IOR 1.34 and roughness 0.31.
The 32 tentacles share one Phong batch. Four closed arms share a standard material.
Both appendage types use front faces and alpha-to-coverage. Jellyfish.ts installs
the bell and arm shader extensions with shared pulse uniforms unless ?pbr is set.
The captures use the default variant. The fallback was inspected in code only.

## Dependencies at the baseline commit

- Bell.ts:107–111 wraps sampleMargin in marginPosition. Tentacles.ts:85 calls
  sampleMargin for each delayed strand point. Tests call marginPosition in
  bell.test.ts:34,58–59 and tentacles.test.ts:32 for seam, displacement and roots.
- OralArms.ts:61 calls oralArmRoot (Bell.ts:169), sampling outer ring five.
  oralArms.test.ts:10,22–23 expects four arms and hard-codes the crown indices.
- bell.test.ts:10–35 assumes apex zero and a final rim ring. Lines 50–63 constrain
  upper versus skirt motion and the tucked/open ratio below 0.57. Lines 73–110
  walk 96-column meridians, constrain bend location and require strictly negative
  contracted curvature, excluding an inflection. Lines 118 onward use the last
  96 vertices for hem delay. The diagnostic also assumes this layout and fails
  on a changed vertex count.
- materials.test.ts:15,30–33 assumes 32 strands, DoubleSide on the bell and
  FrontSide on appendages. jellyfish.test.ts enumerates six meshes for deterministic
  comparisons and expects nine disposable resources at line 108. scripts/validate.mjs:71
  checks stable GPU counts across frames without fixing their absolute values.

## Checks

All 22 tests in eight files passed. TypeScript and production build passed with
a Vite size warning for the 539.60 kB JS chunk. Browser checks passed on headless
Edge 159.0.4402.55, ANGLE D3D11, RTX 3080 Laptop, 1920 × 1080, DPR 1.
Across the composer, both readings gave 7 geometries, 15 textures, 13 programs,
26 draw calls and 114,894 triangles with zero GL errors. Over 1.054 seconds,
121 frames yielded 114.8 fps and median/p95/p99 intervals of 8.3/12.5/20.7 ms.
This short smoke test does not establish sustained performance.

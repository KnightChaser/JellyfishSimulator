# JellyfishSimulator development progress

[README](../README.md) · [Project specification](../SPECIFICATION.md)

## Development checklist

- [x] 01 Project initialization
- [x] 02 Procedural bell geometry
- [x] 03 Procedural tentacles
- [x] 04 Procedural oral arms
- [x] 05 Integrated procedural animation
- [x] 06 PBR material and lighting baseline
- [x] 07 Custom biological tissue shader
- [x] 08 Transparency and rendering correctness
- [x] 09 Post-processing and visual refinement
- [x] 10 Performance and final validation

Tasks 03 and 04 both depend on 02. Complete both before 05, then proceed in order.

## Task 06 material baseline

Compare the [front](../references/task-06/pbr.png) and [orbited](../references/task-06/pbr-orbit.png)
Edge captures when changing shaders. The scene uses a generated room for reflections
and keeps the navy background separate. The bell uses physical transmission at full opacity.
The arms use alpha-to-coverage so they appear in the transmission pass. Without multisampling
they can appear opaque. In Task 06, blended tentacles could disappear behind the bell.

## Task 07 tissue shading

Open the default scene for the [tissue view](../references/task-07/tissue.png)
or append `?pbr` to the URL to disable the tissue shaders while retaining current depth handling. In the
[orbited view](../references/task-07/tissue-orbit.png), look for a cooler rim,
soft radial bands and stronger contrast across the folds.

Three.js is pinned to 0.180.0 because the material extensions depend on its
shader chunks. Tune the uniforms in `src/materials/extendTissue.ts`.
The bell uses fixed disk UVs for three scales of cubic value noise and 16
stylized canals. A grazing-angle tint and squared directional backlight
approximate thin tissue. Three handles absorption, reflections and output
conversion. Only canal brightness follows the pulse. Ribbon UVs control
edge highlights and coverage to suggest varying thickness. The lighting
additions operate in linear space before the built-in output stage.

## Task 08 transparency

The bell retains one double-sided surface with an effective optical thickness of 0.12.
Three.js handles the back faces in its transmission pass. No extra inner shell is needed.
The original alpha-blended tube batch was drawn after transmission. Changing its draw
order or disabling depth writes could not put it in the bell's transmission buffer.

The tubes now render front faces with alpha-to-coverage. Ribbons keep both faces so
twists remain visible from below. Both write depth for covered samples before the bell
renders. This lets the nearest folds win per sample without sorting entire arms or
forcing a fixed draw order. Tip colors fade independently of coverage.

Coverage approximates translucency. Overlapping folds do not accumulate absorption,
and thin tips may look stippled. Without MSAA, strands and ribbons can look opaque.
The post-processing scene target retains multisampling where available.

Edge at 480 × 560 with 4× MSAA rendered 121 frames over one 360-degree orbit and
one 3.6-second simulated pulse. The largest frame-to-frame change in pixels with
blue above 40/255 was 2.56%. This checks for gross disappearance. Inspect the
[front](../references/task-08/front.png), [side](../references/task-08/side.png),
[rear](../references/task-08/rear.png), [release](../references/task-08/release.png),
[above](../references/task-08/above.png) and [below](../references/task-08/below.png)
views for local overlap and shading.

## Task 09 post-processing

[Front](../references/task-09/front.png) · [Side](../references/task-09/side.png) ·
[Rear](../references/task-09/rear.png) · [Above](../references/task-09/above.png) ·
[Below](../references/task-09/below.png) · [Narrow screen](../references/task-09/narrow.png)

RenderPass draws into a half-float target with up to four samples. UnrealBloomPass
uses strength 0.31, radius 0.43 and threshold 0.38 to soften highlights while
retaining fine strands. OutputPass applies ACES filmic tone mapping at exposure
1.05 and converts to sRGB. The linear background is calibrated to display as
#050818 away from bloom. Resize uses physical pixels with a pixel ratio cap of 2.

## Task 10 performance and final validation

[Full-resolution capture after five minutes](../references/task-10/validated.png)

On 2026-12-13 an instrumented production build ran in headless Edge
159.0.4402.55 on Windows with an Intel Core i9-12900H and an NVIDIA GeForce
RTX 3080 Laptop GPU (ANGLE D3D11). The browser requested the high-performance
GPU. The WebGL drawing buffer was 1920 × 1080 at DPR 1 with 4× MSAA.

| Measurement | Result |
| --- | --- |
| Sample duration after warm-up | 300.155 s |
| Animation callbacks | 56,438 |
| Average callback rate | 188.0 FPS |
| Frame interval, median / 95th / 99th percentile | 4.2 / 8.4 / 8.5 ms |
| Longest interval | 29.3 ms |
| Draw calls / submitted triangles per frame, all passes | 26 / 94,030 |
| Geometries / textures / programs | 7 / 15 / 13 at all 11 samples |
| Sampled JS heap | 6.4–22.3 MiB, ending at 12.0 MiB |

The rate uses animation timestamps around completed render calls. It measures
browser scheduling and submission, not physical display refresh or GPU time.
DevTools sampled JS heap and Three.js counters about every 30 seconds.
Heap usage fluctuated without sustained growth. GPU memory in bytes was
not measured. Other adapters, power modes and pixel ratios can change results.

WebGL initialized and shaders compiled without reported errors. The model
continued moving throughout the run. Drag and wheel input changed the camera,
and both render surfaces resized to 540 × 800. A follow-up smoke test verified
canvas removal and explicit WebGL context release on permanent teardown where
supported. This frees internal targets even if Three.js retains a texture count.

Vite warns about the single 537 kB minified JavaScript bundle (135 kB gzip).
The depth and multisampling limitations are described under Task 08 above.

## Bell enhancement v0.2.0

The [enhancement specification](../SPECIFICATION-v0.2.0.md) builds on the
original simulator. The [Task 03.1 correction](TASK-03.1.md) supersedes the
original neutral and contracted flare targets.

| Task | Outcome |
| --- | --- |
| 01 | Recorded the [single-surface baseline](BELL-BASELINE.md) at `6adf310` and added reproducible pose sampling. |
| 02 | Replaced the hemisphere with three cubic B-splines sharing material coordinates. |
| 03 | Connected the two walls and rounded lip into one indexed shell with 9,506 vertices and 19,008 triangles. |
| 03.1 | Limited pronounced flare to expansion. The margin tucks on the power stroke and recovers to a rounded glide. |
| 04 | Attached 32 tentacles to the moving lip and four oral arms to the inner crown. |
| 05 | Added [graded transmission and region-specific shading](BELL-OPTICS.md) with one extra texture. |
| 06 | Smoothed the tuck and scallops and [reviewed six camera views and three cycles](BELL-REVIEW.md). |
| 07 | Precomputed fixed lag weights, checked both shader modes in WebGL and extended lifecycle and bounds tests. |

### Visual record

The top row shows Task 01. The bottom row shows the final tuned geometry at
the same camera position and times. The lower third opens during expansion
while the crown remains rounded.

![Expansion, contraction and glide before and after tuning](../references/v0.2.0/comparison.png)

![Equal-scale sections through the shell at zero degrees](../references/v0.2.0/sections.png)

[Six views per pose](../references/v0.2.0/angles.png) ·
[Three cycles during orbit](../references/v0.2.0/playback.png)

### Shape and timing

The spline coordinate `u` runs from the apex to the margin. It labels the
same ring across poses. The normalized downward height
`h = (y₀(0) − y₀(u)) / (y₀(0) − y₀(1))` uses the neutral profile without
scalloping. A ring keeps its original h even when it moves. Tests compare
the dome (h ≤ 0.50) with the skirt (h ≥ 0.67). The spatial lag weight h³
smoothly increases toward the rim.

| Pose | Seconds | Deformation | Mean rim radius | Axisymmetric rim Y |
| --- | ---: | ---: | ---: | ---: |
| Expansion | 1.28 | −1 | 1.250 | −0.10 |
| Contraction | 1.84 | +0.85 | 0.700 | 0.02 |
| Recovery complete | 2.48 | 0 | 0.948 | −0.06 |

The 16 scallops have radial and vertical amplitudes of 0.015 and 0.021.
A shared slope through neutral joins the opening and closing interpolants.
The relaxed shell stays still through 4.00 s. The separate swimming velocity
decays under drag while the arms and strands continue to drift.

The wall offset along a meridional normal is
`0.035 + 0.155 (1 − h²)^2.2` scene units. Three intermediate rings round the
lip. The green channel of a 128 × 128 disk-UV map scales the effective optical
path from a maximum of 0.19. This approximates attenuation in a single
front-sided material. Screen-space transmission cannot reconstruct multiple
ray exits or off-screen anatomy. Grazing reflections may look bright, fine
strands can stipple, and arms appear more opaque without MSAA.

### Regression coverage

- Signed curvature follows the right-hand (r, y) section from pole to lip,
  with Y upward. Its numerator is r′y″ − y′r″. Across 241 samples per pose,
  the dome is negative for 0.03 < h < 0.47. The lower interval
  0.74 < h < 0.97 turns positive in expansion and stays negative at rest.
  Maximum upper displacement must stay within 40% of the skirt maximum.
- Every indexed edge has two opposite incidences. Connectivity, Euler
  characteristic 2 and positive signed volume check the enclosed tissue.
  The shell test samples 81 times for volume, bounds and thickness
  (0.035–0.190 with 0.00001 tolerance).
- Section tests cover the 96 column planes and 96 sector midpoints at
  41 evenly spaced times plus expansion, mid-stroke and contraction.
  No crossings were detected in those sections. Intersections between
  samples remain possible.
- At 121 times the shell tests check finite buffers, winding and nonzero
  face area. Consecutive vertex travel must stay below 0.065 scene units.
  Arm and tentacle roots are checked at 49 times within 0.000001 scene
  units. All six meshes are checked against their fixed spheres at 101
  times, including both endpoints of the cycle.
- The browser harness renders `?pbr` before measuring the extended shaders.
  Tests check shared pulse uniforms, stable resources and disposal, including
  the generated optical map. The production bundle omits the instrumentation.

### Five-minute desktop benchmark

On 2026-12-13, headless Edge 159.0.4402.55 used ANGLE D3D11 on an NVIDIA
GeForce RTX 3080 Laptop GPU. The drawing buffer was 1920 × 1080 at DPR 1
with 4× MSAA on the half-float composer. The run retained bloom and ACES.

| Measurement | Result |
| --- | --- |
| Duration and callbacks | 301.23 s and 45,994 |
| Average callback rate | 152.7 per second |
| Median / p95 / p99 interval | 8.2 / 8.5 / 12.5 ms |
| Draw calls / submitted triangles per frame | 25 / 115,662 |
| Geometries / textures / programs | 7 / 16 / 12 at all 11 samples |
| JS heap samples | 4.9–16.9 MiB |
| WebGL errors in samples | 0 |

The callback rate exceeded the 60 Hz target and was about 19% lower than
the historical 188.0 reading. The renderer submitted 23% more triangles
than the historical 94,030 despite one fewer draw call. Both walls and the lip
require position and normal updates. The optical map adds one texture.
The run cannot isolate those costs from browser scheduling and GPU power
state. Callback intervals measure scheduling and submission, not display
refresh or GPU execution time.

Clean dependency installation, type checking, all 29 tests, production
build, browser smoke checks and the extended benchmark passed. Both browser
runs exercised the PBR fallback and tissue variants, controls, resizing and
teardown. The production JavaScript bundle remains above Vite's warning
threshold at 542.63 kB minified and 137.24 kB gzip.

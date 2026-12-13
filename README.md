# JellyfishSimulator

One animated jellyfish, generated entirely in TypeScript and GLSL with Three.js.
Drag to orbit and scroll to zoom. The scene generates its meshes, tissue patterns
and reflection environment at runtime. It requires no downloaded art assets.

![Front view of the jellyfish](references/task-09/front.png)

## Run locally

Use a desktop browser with WebGL 2. Tested with Node.js 22.16 and npm 10.
From the repository root run the following commands.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:18765/ or the address printed by Vite.
Append `?pbr` to compare the built-in materials with the custom tissue shaders.

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Check strict TypeScript |
| `npm test` | Run geometry, animation, material, resize and disposal tests |
| `npm run build` | Type-check and build the static site in `dist/` |
| `npm run test:browser` | Check rendering, animation, resource counts, camera, resize and teardown |
| `npm run benchmark` | Run the browser checks with a five-minute performance sample |

The browser commands use Playwright Core with an installed Microsoft Edge.
Set `BROWSER_CHANNEL=chrome` to use installed Chrome. They build a separate
instrumented bundle under `node_modules/.cache/` and serve it on localhost.
The normal production build contains no measurement hooks.

## How the model works

`src/main.ts` creates the WebGL renderer, perspective camera and OrbitControls.
Each frame passes absolute seconds to `Jellyfish.update` and renders the scene
through the composer. The group combines six meshes and three materials.

- **Bell.** A single apex and 48 rings of 96 vertices form an indexed dome.
  The shared seam and disk UVs keep the surface continuous. Sixteen scallops
  follow the rim as the lower rings contract on a 3.6-second cycle.
- **Tentacles.** One indexed mesh contains 32 seeded curves, each swept into
  a tapered tube with 64 segments and eight sides. Rim displacement is linear
  in contraction, so each strand caches its relaxed and contracted endpoints.
  The 32 strands reuse 65 delayed pulse samples, with zero lag at their roots.
- **Oral arms.** Four 80 × 8 ribbon grids follow points under the crown.
  Varying the cross-section angle, width and edge displacement creates twists
  and folds. Contraction travels from the roots toward the tips.

A delayed lift and slow yaw move the group as a unit. The motion is procedural
and does not simulate fluid forces. Index buffers, UVs and bounds stay fixed.
Positions and normals update in place. The tubes use analytic radial normals.
The bell and ribbons recompute normals from their deformed surfaces.

`src/scene/` sets up lighting and post-processing. `src/materials/` and
`src/shaders/` define the material parameters and GLSL extensions.
On hot reload or non-cached page exit, the app stops animation, removes
listeners and releases controls, mesh resources, environment, passes,
render targets and renderer. Cached pages retain their scene for restoration.

## Performance and final validation

[Full-resolution capture after five minutes](references/task-10/validated.png)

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
The depth and multisampling limitations are described under Task 08 below.

## [Development checklist](SPECIFICATION.md)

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

Compare the [front](references/task-06/pbr.png) and [orbited](references/task-06/pbr-orbit.png)
Edge captures when changing shaders. The scene uses a generated room for reflections
and keeps the navy background separate. The bell uses physical transmission at full opacity.
The arms use alpha-to-coverage so they appear in the transmission pass. Without multisampling
they can appear opaque. In Task 06, blended tentacles could disappear behind the bell.

## Task 07 tissue shading

Open the default scene for the [tissue view](references/task-07/tissue.png)
or append `?pbr` to the URL to disable the tissue shaders while retaining current depth handling. In the
[orbited view](references/task-07/tissue-orbit.png), look for a cooler rim,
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
[front](references/task-08/front.png), [side](references/task-08/side.png),
[rear](references/task-08/rear.png), [release](references/task-08/release.png),
[above](references/task-08/above.png) and [below](references/task-08/below.png)
views for local overlap and shading.

## Task 09 post-processing

[Front](references/task-09/front.png) · [Side](references/task-09/side.png) ·
[Rear](references/task-09/rear.png) · [Above](references/task-09/above.png) ·
[Below](references/task-09/below.png) · [Narrow screen](references/task-09/narrow.png)

RenderPass draws into a half-float target with up to four samples. UnrealBloomPass
uses strength 0.31, radius 0.43 and threshold 0.38 to soften highlights while
retaining fine strands. OutputPass applies ACES filmic tone mapping at exposure
1.05 and converts to sRGB. The linear background is calibrated to display as
#050818 away from bloom. Resize uses physical pixels with a pixel ratio cap of 2.

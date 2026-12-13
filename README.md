# JellyfishSimulator

A procedural Three.js jellyfish project. The pulsing bell transmits light from the folded oral arms and trailing tentacles. Drag to orbit and scroll to zoom.

## Local development

Tested with Node.js 22.16 and npm 10. Run `npm ci` after cloning, then
`npm run dev` and open http://127.0.0.1:18765/ (or the URL printed by Vite).

- `npm run typecheck` checks strict TypeScript.
- `npm test` runs Vitest.
- `npm run build` checks types and builds the static site in dist/.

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
- [ ] 10 Performance and final validation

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

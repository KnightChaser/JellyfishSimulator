# JellyfishSimulator

A procedural Three.js jellyfish project. Task 07 adds procedural tissue shading to the pulsing bell and folded oral arms. Drag to orbit and scroll to zoom.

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
- [ ] 08 Transparency and rendering correctness
- [ ] 09 Post-processing and visual refinement
- [ ] 10 Performance and final validation

Tasks 03 and 04 both depend on 02. Complete both before 05, then proceed in order.

## Task 06 material baseline

Compare the [front](references/task-06/pbr.png) and [orbited](references/task-06/pbr-orbit.png)
Edge captures when changing shaders. The scene uses a generated room for reflections
and keeps the navy background separate. The bell uses physical transmission at full opacity.
The arms use alpha-to-coverage so they appear in the transmission pass. Without multisampling
they can appear opaque. The tentacles use blended vertex alpha and can disappear behind the bell.

## Task 07 tissue shading

Open the default scene for the [tissue view](references/task-07/tissue.png)
or append `?pbr` to the URL to restore Task 06. In the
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

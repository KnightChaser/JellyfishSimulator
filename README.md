# JellyfishSimulator

A procedural Three.js jellyfish project. Task 06 adds a transmissive violet bell, blue-accented oral arms and fading lavender tentacles. Drag to orbit and scroll to zoom.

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
- [ ] 07 Custom biological tissue shader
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

# JellyfishSimulator

One animated jellyfish, generated entirely in TypeScript and GLSL with Three.js.
Drag to orbit and scroll to zoom. The scene generates its meshes, tissue patterns
and reflection environment at runtime. It requires no downloaded art assets.

![Jellyfish during glide](references/v0.2.0/glide.png)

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
| `npm run test:browser` | Render both shader modes and check animation, resources, camera, resize and teardown |
| `npm run benchmark` | Run the browser checks with a five-minute performance sample |

The browser commands use Playwright Core with an installed Microsoft Edge.
Set `BROWSER_CHANNEL=chrome` to use installed Chrome. They build a separate
instrumented bundle under `node_modules/.cache/` and serve it on localhost.
The normal production build contains no measurement hooks.

Run `node scripts/bell-baseline.mjs --review` to capture profiles, cross-sections,
six camera views and three cycles of playback in `node_modules/.cache/bell-baseline/`.

## How the model works

`src/main.ts` creates the WebGL renderer, perspective camera and OrbitControls.
Each frame passes absolute seconds to `Jellyfish.update` and renders the scene
through the composer. The group combines six meshes and three materials.

The four-second swimming cycle uses absolute time. The bell opens gradually
for 1.28 s, tucks inward over 0.56 s, then recovers smoothly over 0.64 s.
During the final 1.52 s it holds a rounded shape while the appendages drift.
A separate velocity curve accelerates along local +Y on the power stroke.
Exponential drag slows the glide and the camera tracks most of the travel.

- **Bell.** A single indexed mesh encloses tissue around a hollow cavity. The
  outer and inner walls each have one apex and 48 rings of 96 vertices. Three
  intermediate rings round off the lip. The lower skirt flares on expansion
  and relaxes at rest. Its motion depends on height in the resting bell.
- **Tentacles.** One mesh batches 32 seeded strands with 64 segments and
  eight sides each. Roots follow the middle of the rounded lip immediately.
  The strands share 65 pairs of delayed and attenuated pulse samples. Each
  sample reconstructs the corresponding lip position from the moving shell.
- **Oral arms.** Four closed meshes share a material and attach to the inner
  crown. Each has 81 oval rings of 24 vertices with animated twists and folds.

Index buffers, UVs and bounds stay fixed.
Positions and normals update in place. The tubes use analytic radial normals.
The bell and arms recompute normals from their deformed surfaces.

`src/scene/` sets up lighting and post-processing. `src/materials/` and
`src/shaders/` define the material parameters and GLSL extensions.
On hot reload or non-cached page exit, the app stops animation, removes
listeners and releases controls, mesh resources, environment, passes,
render targets and renderer. Cached pages retain their scene for restoration.

A disk-UV thickness map approximates the optical path through the tissue.
The geometric shell tapers from 0.19 scene units at the crown to 0.035 at
the lip. Screen-space transmission cannot resolve every overlapping surface.
Thin tips can look stippled, and arms may appear
opaque without multisampling.

## Documentation

- [Original specification](SPECIFICATION.md)
- [Bell enhancement](SPECIFICATION-v0.2.0.md) and [phase correction](docs/TASK-03.1.md)
- [Tissue optics](docs/BELL-OPTICS.md) and [visual review](docs/BELL-REVIEW.md)
- [Development progress, screenshots and benchmarks](docs/PROGRESS.md)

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
  follow the rim through a four-second stroke. The bell spreads for 1.28 seconds,
  draws inward over 0.44 seconds, then rebounds with exponentially decreasing
  amplitude for 1.60 seconds. It rests for 0.68 seconds before repeating.
- **Tentacles.** One indexed mesh contains 32 seeded curves, each swept into
  a tapered tube with 64 segments and eight sides. Rim displacement is linear
  in contraction, so each strand caches its relaxed and contracted endpoints.
  The 32 strands reuse 65 delayed pulse samples, with zero lag at their roots
  and progressively weaker motion toward their tips.
- **Oral arms.** Four closed meshes attach beneath the crown. Each arm has 81
  oval rings of 24 vertices, a rounded core and tapered, capped ends.
  Varying the cross-section angle, width and edge displacement creates twists
  and folds. Contraction travels from the roots toward the tips.

A delayed lift and slow yaw move the group as a unit. The motion is procedural
and does not simulate fluid forces. Index buffers, UVs and bounds stay fixed.
Positions and normals update in place. The tubes use analytic radial normals.
The bell and arms recompute normals from their deformed surfaces.

`src/scene/` sets up lighting and post-processing. `src/materials/` and
`src/shaders/` define the material parameters and GLSL extensions.
On hot reload or non-cached page exit, the app stops animation, removes
listeners and releases controls, mesh resources, environment, passes,
render targets and renderer. Cached pages retain their scene for restoration.

Physical transmission, procedural GLSL patterns and bloom give the bell its
translucent appearance. Thin tips can look stippled, and arms may appear
opaque without multisampling.

## Documentation

- [Project specification](SPECIFICATION.md)
- [Development progress, screenshots and benchmarks](docs/PROGRESS.md)

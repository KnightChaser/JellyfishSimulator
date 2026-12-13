# JellyfishSimulator — Development Specification

## 1. Project Overview

**Project name:** JellyfishSimulator  
**Target version:** v0.1.0  
**Project type:** Real-time procedural 3D graphics demonstration  
**Target platform:** Desktop web browsers  
**Implementation language:** TypeScript, GLSL

Develop a visually appealing, continuously animated 3D jellyfish using procedurally generated geometry, mathematical animation functions, physically based materials, custom shaders, and real-time lighting.

The application shall display a single purple, translucent jellyfish floating in a dark navy environment.

The supplied reference image defines the intended artistic direction:

- A rounded, dome-shaped bell with a slightly undulating margin.
- Translucent violet and blue biological tissue.
- Numerous long, thin, independently moving tentacles.
- Four elongated, flowing, ribbon-like oral arms.
- Subtle radial structures within the bell.
- Soft specular highlights and restrained luminous effects.
- Slow, continuous, organic motion.

The objective is visual plausibility and aesthetic quality, rather than scientifically accurate biological or hydrodynamic simulation.

## 2. Technology Stack

| Component | Technology |
|---|---|
| Rendering | Three.js |
| Renderer | WebGLRenderer / WebGL 2 |
| Application | TypeScript |
| Build system | Vite |
| Package manager | npm |
| Shaders | GLSL |
| Camera interaction | Three.js OrbitControls |
| Post-processing | Three.js EffectComposer |
| Testing | Vitest and browser-based validation |
| Version control | Git |

Use stable, mutually compatible dependency versions and commit the package lockfile.

Use WebGLRenderer consistently throughout the project. Do not introduce WebGPURenderer, TSL, or alternative rendering backends in v0.1.0.

## 3. Scope and Constraints

### Required

- One procedurally generated jellyfish.
- Continuous bell contraction and expansion.
- Independent tentacle movement.
- Flowing and twisting oral arms.
- Subtle vertical floating motion.
- Translucent biological tissue rendering.
- Violet, lavender, magenta, and blue coloration.
- Camera orbit and zoom.
- Responsive, fullscreen rendering canvas.
- Reproducible initial geometry.

### Out of scope

- Multiple jellyfish or species.
- Customization interfaces.
- Menus, gameplay, scoring, or progression.
- Feeding, reproduction, or biological lifecycle.
- Fluid dynamics and computational fluid dynamics.
- Collision detection and physics engines.
- Aquarium construction.
- Multiplayer or networking.
- External model generation services.
- Blender-dependent workflows.
- External textures, HDRI files, or 3D models.
- Photorealistic path tracing.

All runtime geometry and textures must be generated programmatically.

A reference image may be stored under `references/` for development purposes, but it must not be used as a runtime texture, billboard, or substitute for actual 3D geometry.

## 4. Agent Execution Protocol

**Do not implement the entire specification in a single execution.**

Each task is an independently authorized development unit.

1. Inspect the existing repository before making changes.
2. Execute only the task explicitly authorized by the developer.
3. If no task is specified, execute Task 01 only.
4. Do not implement subsequent tasks prematurely.
5. Complete the current task and its acceptance criteria.
6. Run the relevant tests, type checks, and production build.
7. Inspect the rendered application whenever browser execution is available.
8. Report the results and stop.
9. Wait for explicit authorization before starting the next task.

Do not silently modify the project scope or introduce unnecessary dependencies.

When a visual acceptance criterion cannot be verified, explicitly report it as unverified. A successful production build does not establish visual correctness.

At the end of every task, provide a report containing:

- Task number and completion status.
- Implementation summary.
- Created and modified files.
- Test, type-check, and build results.
- Browser and visual validation results.
- Screenshots or recordings, when available.
- Known limitations and unresolved defects.
- Recommended next task.

Difficulty levels describe estimated implementation complexity, not execution time.

## 5. Suggested Project Structure

```text
JellyfishSimulator/
├── references/
├── src/
│   ├── main.ts
│   ├── style.css
│   ├── config.ts
│   ├── scene/
│   │   ├── createScene.ts
│   │   ├── lighting.ts
│   │   └── postprocessing.ts
│   ├── jellyfish/
│   │   ├── Jellyfish.ts
│   │   ├── Bell.ts
│   │   ├── Tentacles.ts
│   │   └── OralArms.ts
│   ├── geometry/
│   │   ├── parametricSurface.ts
│   │   ├── tubeMesh.ts
│   │   └── ribbonMesh.ts
│   ├── animation/
│   │   ├── pulse.ts
│   │   └── motion.ts
│   ├── materials/
│   │   ├── bellMaterial.ts
│   │   ├── tentacleMaterial.ts
│   │   └── oralArmMaterial.ts
│   ├── shaders/
│   │   ├── tissue.vert.glsl
│   │   ├── tissue.frag.glsl
│   │   └── noise.glsl
│   └── utils/
│       └── seededRandom.ts
├── tests/
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── SPECIFICATION.md
└── README.md
```

The structure is a guideline. Create files only when their corresponding functionality is required.

## 6. Development Tasks

---

### TASK 01 — Project Initialization

**Difficulty:** Easy  
**Dependencies:** None

Initialize a minimal Three.js application using TypeScript and Vite.

Requirements:

- Create a fullscreen WebGL canvas.
- Configure a perspective camera and OrbitControls.
- Use a solid dark navy background (`#050818`).
- Create a basic animation loop.
- Implement viewport resizing.
- Configure TypeScript strict mode.
- Provide development, type-check, test, and production build commands.
- Display a temporary sphere as a rendering test.

Acceptance criteria:

- The application starts successfully.
- The temporary sphere is visible.
- Camera orbit and zoom work.
- Resizing preserves the correct aspect ratio.
- No browser console errors occur.
- The production build succeeds.

Stop after completion.

---

### TASK 02 — Procedural Bell Geometry

**Difficulty:** Medium  
**Dependencies:** Task 01

Generate the jellyfish bell using an indexed `BufferGeometry`.

The coordinate system shall use positive Y as the upward direction.

Start with a parametric dome:

```text
x(u, θ) = R · sin(πu/2) · cos(θ)
y(u, θ) = H · cos(πu/2)
z(u, θ) = R · sin(πu/2) · sin(θ)

u ∈ [0, 1]
θ ∈ [0, 2π)
```

Suggested initial parameters:

| Parameter | Initial value |
|---|---|
| Bell radius | 1.0 |
| Bell height | 0.85 |
| Radial segments | 96 |
| Vertical segments | 48 |
| Margin lobes | 16 |

Modify the basic dome profile to resemble the rounded bell in the reference image rather than a perfect hemisphere.

Requirements:

- Generate smooth surface normals and appropriate UV coordinates.
- Avoid degenerate triangles at the apex.
- Avoid cracks or shading discontinuities at the angular seam.
- Add subtle scalloping near the bell margin.
- Provide a function that returns the position of the margin at an arbitrary angle and animation time.
- Implement smooth periodic contraction and expansion.
- Concentrate deformation near the margin rather than uniformly scaling the entire object.
- Use a neutral, opaque material during this task.

Acceptance criteria:

- The bell is recognizably jellyfish-shaped.
- The geometry is smooth from all viewing angles.
- Contraction and expansion do not produce visible mesh defects.
- Margin positions can be queried for subsequent tentacle attachment.
- Geometry topology remains constant during animation.

Stop after completion.

---

### TASK 03 — Procedural Tentacles

**Difficulty:** Medium  
**Dependencies:** Task 02

Generate approximately 32 thin tentacles distributed around the bell margin.

Represent each tentacle as an animated spatial curve with a tapered tubular mesh.

A suitable initial centerline is:

```text
T(s,t) = A(t) + (
    a · s · sin(ks - ωt + φ),
    -L · s,
    b · s · cos(ks - ωt + ψ)
)
```

Here, `A(t)` is the corresponding animated attachment position on the bell.

Requirements:

- Use deterministic, seeded variation in length, amplitude, frequency, and phase.
- Suggested lengths: 2.5–4.0 scene units.
- Suggested longitudinal resolution: 64 segments.
- Suggested tube resolution: 6–8 radial segments.
- Gradually reduce tentacle thickness toward the tip.
- Maintain a stable tube frame without sudden orientation flips.
- Keep all roots attached to the moving bell.
- Reuse existing geometry buffers.

Do not reconstruct `TubeGeometry` objects every animation frame.

Acceptance criteria:

- Tentacles are thin, curved, and visually distinct.
- Their movement is asynchronous and continuous.
- Roots never detach from the bell.
- No visible frame discontinuities or invalid geometry occur.

Stop after completion.

---

### TASK 04 — Procedural Oral Arms

**Difficulty:** Medium  
**Dependencies:** Task 02

Generate four elongated oral arms attached beneath the bell near its central axis.

Each oral arm shall be a procedurally generated ribbon surface:

```text
O(s,v,t) = C(s,t) + v · w(s,t) · N(s,t)

s ∈ [0, 1]
v ∈ [-1, 1]
```

`C` is the animated centerline, `w` is the varying ribbon half-width, and `N` is a stable transverse direction.

Requirements:

- Generate four independently animated ribbon meshes.
- Introduce continuous twisting along their length.
- Add periodic width variations and ruffled edges.
- Gradually taper the arms toward their ends.
- Use approximately 80 longitudinal and 8 transverse segments initially.
- Use smooth, deterministic animation functions.
- Use a neutral double-sided material for initial validation.

Acceptance criteria:

- Oral arms are distinguishable from thin tentacles.
- Their silhouette resembles flowing, folded biological ribbons.
- Twisting remains continuous without abrupt flips.
- The arms remain attached to the underside of the bell.

Stop after completion.

---

### TASK 05 — Integrated Procedural Animation

**Difficulty:** Easy to Medium  
**Dependencies:** Tasks 02–04

Integrate all components into a single `Jellyfish` object backed by `THREE.Group`.

Requirements:

- Provide a unified `update(time: number)` method.
- Introduce a shared bell pulse function.
- Use a default pulse period of approximately 3–4 seconds.
- Introduce delayed responses in tentacle and oral-arm animation.
- Add subtle vertical floating motion and slow rotational drift.
- Ensure animation speed is independent of display refresh rate.
- Reuse geometry and typed arrays throughout animation.

Avoid fluid simulation and physics engines.

Acceptance criteria:

- All components move coherently.
- The jellyfish appears suspended in water.
- Motion is slow, organic, and continuous.
- The model remains stable during extended animation.
- The neutral-colored model is ready for material development.

Stop after completion.

---

### TASK 06 — PBR Material and Lighting Baseline

**Difficulty:** Medium  
**Dependencies:** Task 05

Establish an attractive visual baseline using Three.js built-in materials before introducing custom GLSL.

#### 6.1 Bell material

Use `MeshPhysicalMaterial` with physically inspired optical properties.

Suggested starting values:

```typescript
{
    color: 0xb080ff,
    metalness: 0.0,
    roughness: 0.22,

    transmission: 0.75,
    thickness: 0.12,
    ior: 1.34,

    attenuationColor: 0x9060ff,
    attenuationDistance: 1.5,

    iridescence: 0.25,
    iridescenceIOR: 1.3,

    emissive: 0x6020b0,
    emissiveIntensity: 0.15,

    clearcoat: 0.3,
    clearcoatRoughness: 0.2,

    opacity: 1.0,
    transparent: false
}
```

These are artistic starting values, not measured biological constants.

When using physical transmission, retain opacity at 1.0. Do not combine transmission and conventional alpha blending without a specific, documented reason.

#### 6.2 Tentacle material

Use a lightweight material appropriate for thin, slightly translucent strands.

Desired properties:

- Lavender and violet coloration.
- Subtle blue or magenta variation.
- Low-intensity emission.
- Visible silhouettes against the dark background.
- Reduced visual intensity toward the tips.

Do not apply expensive physical transmission to every tentacle unless justified by visual results and profiling.

#### 6.3 Oral-arm material

Use a separate material configuration.

Desired properties:

- Soft violet coloration.
- Translucent, folded tissue.
- Sufficient highlights to reveal ribbon curvature.
- Slight blue accents on selected folds.
- Less uniform appearance than the bell.

#### 6.4 Lighting

Implement a controlled three-point lighting setup.

| Light | Color | Purpose |
|---|---|---|
| Key light | Pale lavender | Primary surface highlights |
| Rim light | Blue-violet | Illuminate the silhouette |
| Fill light | Soft magenta | Reveal lower and internal structures |
| Ambient light | Muted violet | Prevent completely black surfaces |

Use `RoomEnvironment` and `PMREMGenerator`, if beneficial, to generate environment lighting without external HDRI assets.

Keep the environment map independent of the visible background.

#### 6.5 Visual acceptance criteria

- The bell no longer resembles an opaque plastic object.
- The main silhouette remains clearly visible.
- Highlights reveal the curvature of the bell.
- Tentacles and oral arms remain visually distinct.
- Violet and blue dominate the color palette.
- The model remains visually coherent while orbiting the camera.
- Save representative screenshots as the baseline for Task 07.

Stop after completion.

---

### TASK 07 — Custom Biological Tissue Shader

**Difficulty:** Hard  
**Dependencies:** Task 06

Improve the appearance of biological tissue beyond the uniform surfaces produced by built-in PBR materials.

This task is the primary visual development stage.

Preserve the Task 06 material implementation as a functional fallback and comparison baseline.

#### 7.1 Shader architecture

Prefer extending `MeshPhysicalMaterial` through `onBeforeCompile` when this allows the required effect to coexist with existing PBR lighting and transmission.

Use a standalone `ShaderMaterial` only for effects that are difficult to implement safely through PBR shader extensions.

Do not replace the entire physically based rendering pipeline without justification.

Requirements:

- Store substantial GLSL code in dedicated shader files.
- Use Vite raw imports or an equivalent minimal loading mechanism.
- Keep shader uniforms centralized and documented.
- Pin the Three.js version when relying on internal shader chunks.
- Use `customProgramCacheKey` when different shader variants require different program cache identities.
- Validate shader compilation in an actual WebGL browser.

Suggested uniform names:

```glsl
uniform float uTime;
uniform float uPulse;
uniform vec3 uBaseColor;
uniform vec3 uRimColor;
uniform float uFresnelPower;
uniform float uRimStrength;
uniform float uNoiseScale;
uniform float uNoiseStrength;
uniform float uRadialStructureStrength;
uniform float uScatteringStrength;
uniform float uEmissionStrength;
```

Treat these as a suggested interface, not a requirement to implement unused uniforms.

All shader parameters shall be adjustable through internal source configuration. Do not create a user-facing customization interface.

#### 7.2 Fresnel rim enhancement

Introduce subtle view-dependent edge coloration.

Use a Schlick-style or artistic Fresnel approximation:

```glsl
float ndv = clamp(dot(N, V), 0.0, 1.0);
float fresnel = pow(1.0 - ndv, uFresnelPower);
```

Requirements:

- Ensure normal and view vectors are normalized.
- Evaluate both vectors in the same coordinate space.
- Handle back-facing surfaces consistently when using double-sided rendering.
- Blend lavender and blue accents into grazing-angle regions.
- Preserve existing PBR reflections.
- Avoid an excessively bright, uniform outline.

This is an artistic tissue enhancement rather than an additional physically accurate Fresnel reflection term.

Suggested Fresnel exponent range: 2.0–5.0.

#### 7.3 Procedural tissue variation

Introduce low-frequency and high-frequency procedural variation.

Use object-space positions or stable geometry UV coordinates to generate procedural noise.

Low-frequency noise should create:

- Broad violet and blue color transitions.
- Slight variation in apparent tissue density.
- Irregular biological patterns.

High-frequency noise should create:

- Subtle surface microstructure.
- Small variations in roughness.
- Delicate organic texture.

Requirements:

- Use continuous value noise, simplex noise, or another documented noise function.
- Limit fractal noise to a reasonable number of octaves, initially 3–4.
- Prevent visible noise discontinuities at the angular seam.
- Avoid screen-space noise that appears to slide across the surface.
- Avoid frame-dependent randomness and temporal flickering.
- Keep noise subtle enough to preserve a soft gelatinous appearance.
- Avoid visibly metallic, crystalline, or heavily granular surfaces.

Use stable rest-space attributes when necessary to ensure tissue patterns remain attached to deforming geometry.

#### 7.4 Radial bell structures

Create faint longitudinal or radial structures extending toward the bell margin.

Use the existing parametric coordinates or seam-safe angular attributes.

Example pattern:

```glsl
float radialPattern =
    pow(0.5 + 0.5 * cos(theta * 16.0), 5.0);
```

Apply smooth positional masks to prevent artifacts near the apex and to control the pattern's visibility.

Requirements:

- Generate approximately 16 subtle radial structures.
- Avoid perfectly uniform mechanical stripes.
- Introduce mild deterministic variation in width and brightness.
- Blend the structures into the surrounding tissue.
- Ensure the pattern follows bell deformation.
- Add restrained emission or color variation to selected structures.

These are stylized visual structures, not a claim of anatomically accurate jellyfish canals.

#### 7.5 Approximate internal light scattering

Introduce a lightweight approximation of the soft light transmitted through biological tissue.

Full volumetric subsurface scattering is explicitly out of scope.

Possible approaches:

- Wrapped diffuse illumination.
- Backlighting-dependent transmission coloration.
- Thin-surface scattering approximation.
- Thickness-dependent color attenuation.

A suitable wrapped illumination term is:

```glsl
float wrappedDiffuse =
    max(0.0, (dot(N, L) + wrap) / (1.0 + wrap));
```

A simple backlighting term may be calculated from the relationship between the surface normal and light direction.

Define `L` consistently as the direction from the surface toward the light source.

Requirements:

- Blend scattering into the existing material response.
- Use controlled strength to avoid excessive brightness.
- Preserve dark and light variations across the bell.
- Produce softer highlights than those of solid glass.
- Avoid treating scattering as uniform emission.

Where a meaningful optical path-length approximation is available, optionally use Beer–Lambert attenuation:

```glsl
vec3 transmission =
    exp(-absorptionCoefficient * opticalDepth);
```

Do not apply a second absorption term indiscriminately if the built-in PBR material already handles attenuation.

Document all approximations.

#### 7.6 Oral-arm tissue shading

Apply a distinct visual treatment to oral arms.

Use ribbon UV coordinates to introduce:

- Subtle color variation across ribbon width.
- Brighter folded edges.
- Slightly denser central tissue.
- Soft transitions between violet and blue.
- Gentle variation in apparent tissue thickness.

A possible edge mask is:

```glsl
float edge = pow(abs(uv.x * 2.0 - 1.0), 3.0);
```

Adjust the UV axis according to the actual ribbon geometry convention.

Requirements:

- Preserve double-sided visual consistency.
- Make folds and twists recognizable through lighting.
- Avoid opaque plastic-like ribbons.
- Avoid uniformly emissive edges.
- Prevent abrupt color changes during motion.

#### 7.7 Temporal shader behavior

Use animation uniforms only when the effect benefits from temporal variation.

Permitted effects:

- Very subtle emission variation synchronized with bell contraction.
- Slow modulation of selected tissue properties.
- Minor changes in highlight intensity.

Avoid rapid color cycling, flashing, and artificial neon animation.

Update uniform values without recreating materials or recompiling shader programs every frame.

#### 7.8 Color management

Maintain a consistent linear-light rendering pipeline.

Requirements:

- Perform lighting and color blending in linear color space.
- Use Three.js color management conventions.
- Ensure custom shader output remains compatible with the post-processing pipeline.
- Apply tone mapping and output color-space conversion exactly once at the correct output stage.
- Do not introduce manual gamma correction without justification.
- Preserve HDR brightness information required by subsequent bloom processing.

#### 7.9 Acceptance criteria

- Tissue exhibits soft, nonuniform, organic coloration.
- Radial patterns deform together with the bell.
- Fresnel enhancement is visible during camera rotation.
- Backlighting produces a plausible soft-tissue effect.
- Oral arms resemble folded biological tissue.
- No shader compilation errors occur.
- No seams, NaNs, temporal flicker, or unstable shader patterns occur.
- Shader calculations remain bounded and suitable for real-time execution.
- Compare screenshots against the Task 06 baseline.
- Preserve a working PBR-only fallback.

Stop after completion.

---

### TASK 08 — Transparency and Rendering Correctness

**Difficulty:** Hard  
**Dependencies:** Task 07

Resolve visual defects caused by overlapping translucent surfaces.

The jellyfish includes several independently moving structures that may overlap in camera space. Conventional alpha blending does not guarantee correct compositing for intersecting translucent meshes.

#### 8.1 Material strategy

Select the appropriate rendering approach independently for each component.

| Component | Preferred starting approach |
|---|---|
| Bell | Physical transmission |
| Tentacles | Lightweight opaque or alpha-blended material |
| Oral arms | Controlled alpha blending or physical transmission |
| Decorative emission | Localized shader contribution |

Do not force all components to use the same transparency mechanism.

#### 8.2 Depth and blending validation

Investigate the effects of:

- `depthTest`
- `depthWrite`
- `transparent`
- `renderOrder`
- `FrontSide`, `BackSide`, and `DoubleSide`
- Object-level transparency sorting
- Self-overlapping ribbon geometry
- Transmission-buffer limitations

Maintain depth testing unless a specific rendering pass requires otherwise.

For alpha-blended materials, evaluate disabling depth writes where appropriate. Do not treat this setting as a universal solution.

Where necessary, use separate front-face and back-face rendering passes for selected geometries.

Avoid arbitrary fixed render ordering that works only from the default camera angle.

Do not implement full order-independent transparency unless explicitly authorized.

#### 8.3 Bell thickness

If a single surface is insufficient to produce a convincing gelatinous appearance, evaluate one of the following:

1. Keep the existing bell and use an effective optical thickness.
2. Generate an inner surface and connect it to the outer margin.
3. Introduce a localized, lower-cost inner tissue layer.

If additional geometry is introduced, verify normal orientation, margin connectivity, and absence of z-fighting.

Do not create nearly coincident overlapping surfaces without a clear rendering strategy.

#### 8.4 Visual validation matrix

Inspect the jellyfish under the following conditions:

| View | Validation |
|---|---|
| Front | Overall transparency and silhouette |
| Side | Bell thickness and overlapping arms |
| Rear | Lighting and surface consistency |
| Above | Bell topology and radial structures |
| Below | Tentacle roots and inner structures |
| Continuous orbit | Sorting stability |
| Full pulse cycle | Dynamic overlap and deformation |

Capture representative frames at several animation phases.

#### 8.5 Acceptance criteria

- No large portions of the model disappear during camera rotation.
- No obvious z-fighting occurs.
- No persistent black patches or severe transparency discontinuities occur.
- Oral arms and tentacles remain visible where visually appropriate.
- Rendering remains reasonably stable throughout the animation cycle.
- Any remaining transparency approximations or defects are documented.

Stop after completion.

---

### TASK 09 — Post-processing and Visual Refinement

**Difficulty:** Medium to Hard  
**Dependencies:** Task 08

Refine the final composition and establish the intended aesthetic.

#### 9.1 Rendering pipeline

Use the following initial post-processing pipeline:

```text
Scene rendering
    → RenderPass
    → UnrealBloomPass
    → OutputPass
    → Display
```

Use ACES filmic tone mapping or another justified alternative.

Suggested initial settings:

| Parameter | Initial value |
|---|---|
| Exposure | 1.0 |
| Bloom strength | 0.8 |
| Bloom radius | 0.4 |
| Bloom threshold | 0.8 |
| Background | #050818 |
| Maximum device pixel ratio | 2.0 |

These values are starting points. Adjust them according to actual rendered results.

Ensure that the renderer and EffectComposer are both resized correctly when the viewport changes.

#### 9.2 Bloom requirements

Bloom shall enhance:

- Specular highlights.
- Selected violet tissue structures.
- Delicate tentacle accents.
- Bright grazing-angle regions.

Bloom must not obscure the geometry or turn the entire jellyfish into a glowing silhouette.

Preserve recognizable transparent tissue beneath the luminous effects.

#### 9.3 Final artistic direction

The desired appearance is:

- Elegant.
- Soft.
- Gelatinous.
- Predominantly violet and lavender.
- Moderately translucent.
- Slightly iridescent.
- Naturally flowing.
- Subtly luminous.

Avoid:

- Metallic appearance.
- Hard plastic surfaces.
- Excessive neon glow.
- Highly saturated rainbow effects.
- Aggressive motion.
- Excessive procedural noise.
- Strong lens flares.
- Distracting backgrounds.
- Unnecessary particle effects.

The jellyfish shall remain the only visual subject.

#### 9.4 Camera composition

Configure the default camera to:

- Display the entire jellyfish.
- Show both the bell and the oral arms clearly.
- Leave adequate negative space.
- Avoid clipping tentacle tips.
- Support unrestricted reasonable-angle inspection using OrbitControls.

No visible configuration panel is required.

#### 9.5 Acceptance criteria

- The default composition resembles the reference image's artistic direction.
- The jellyfish is clearly distinguishable against the background.
- Bloom enhances highlights without destroying fine detail.
- Transparency and surface textures remain visible.
- The camera can orbit without major visual defects.
- The animation remains calm and visually coherent.
- Final screenshots are captured from multiple viewing angles.

Stop after completion.

---

### TASK 10 — Performance and Final Validation

**Difficulty:** Medium  
**Dependencies:** Tasks 01–09

Validate, optimize, and document the completed application.

#### 10.1 Performance requirements

- Avoid creating new geometries or materials every frame.
- Reuse typed arrays and dynamic vertex buffers.
- Reuse temporary vectors where practical.
- Avoid unnecessary shader recompilation.
- Update normals and bounding volumes only as required.
- Cap the renderer pixel ratio.
- Dispose of geometries, materials, textures, render targets, and controls during teardown.
- Avoid unnecessary full-resolution rendering passes.

Use `renderer.info` and browser performance tools to inspect rendering statistics.

Target approximately 60 FPS at 1920 × 1080 on the developer's desktop-class GPU.

This is a performance target, not a guarantee across all hardware.

Record actual hardware, browser, resolution, device pixel ratio, and measured performance.

#### 10.2 Automated validation

Implement focused tests covering:

- Deterministic geometry generation.
- Valid vertex and index ranges.
- Finite geometry coordinates.
- Continuity of the bell pulse.
- Consistent tentacle attachment.
- Geometry buffer reuse where practical.

Run browser smoke tests covering:

- Successful WebGL initialization.
- Successful shader compilation.
- Continuous animation.
- Camera interaction.
- Viewport resizing.
- Absence of uncaught runtime exceptions.

Browser tests must not be reported as successful unless actual browser execution occurred.

#### 10.3 Extended validation

Run the application continuously for at least five minutes when the environment permits.

Inspect:

- Frame-time stability.
- Geometry and texture resource counts.
- Visible rendering defects.
- Unexpected memory growth.
- Animation continuity.

#### 10.4 Documentation

Provide a README containing:

- Project description.
- Installation and execution instructions.
- Screenshots.
- Architecture overview.
- Procedural geometry approach.
- Animation approach.
- Material and shader techniques.
- Performance measurements.
- Known rendering limitations.

#### 10.5 Final acceptance criteria

- A single, attractive, animated 3D jellyfish is displayed.
- All geometry is generated procedurally.
- No external graphical assets are required at runtime.
- No Blender workflow is required.
- Bell, tentacles, and oral arms move coherently.
- Materials resemble translucent biological tissue.
- Production build succeeds.
- Automated tests succeed.
- Browser validation succeeds or any unavailable validation is explicitly documented.

Stop after completion.

## 7. General Engineering Rules

- Favor simplicity over premature abstraction.
- Maintain strict TypeScript typing.
- Use descriptive identifiers and consistent camelCase naming.
- Separate geometry, animation, materials, and rendering concerns.
- Keep tunable constants centralized.
- Prefer deterministic behavior.
- Avoid unnecessary dependencies.
- Document mathematical and shader approximations.
- Preserve previously working functionality.
- Never conceal incomplete or unverified work.

## 8. Official Technical References

- Three.js documentation: https://threejs.org/docs/
- MeshPhysicalMaterial: https://threejs.org/docs/pages/MeshPhysicalMaterial.html
- ShaderMaterial: https://threejs.org/docs/pages/ShaderMaterial.html
- Material: https://threejs.org/docs/pages/Material.html
- Transparency: https://threejs.org/manual/pages/transparency.html
- Post-processing: https://threejs.org/manual/pages/how-to-use-post-processing.html
- Physical transmission example: https://threejs.org/examples/webgl_materials_physical_transmission.html
- Unreal bloom example: https://threejs.org/examples/webgl_postprocessing_unreal_bloom.html

## 9. Definition of Success

The final application shall resemble a living, softly illuminated jellyfish suspended in a dark underwater environment, rather than a collection of independently animated geometric primitives.

Prioritize silhouette, organic motion, material quality, and visual coherence over feature quantity.

**Begin with Task 01 only. Complete its validation, report the results, and stop.**
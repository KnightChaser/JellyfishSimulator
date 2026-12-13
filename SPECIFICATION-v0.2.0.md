# JellyfishSimulator — Bell Geometry and Tissue Rendering Enhancement

> **Amendment.** [Task 03.1](docs/TASK-03.1.md) supersedes permanent flare and curvature requirements in Tasks 02, 06 and 07. Only expansion requires a pronounced flare. Contraction tucks inward and glide returns to a rounded profile.

**Target:** v0.2.0 (proposed)
**Repository:** [KnightChaser/JellyfishSimulator](https://github.com/KnightChaser/JellyfishSimulator)
**Baseline reviewed:** `main`, commit `6adf3107593384ed55fd7b81cfe2e780de9460e1`
**Scope:** Existing procedural jellyfish; bell geometry, deformation, attachments, optical appearance, and regression validation
**Stack:** TypeScript, Three.js 0.180.0, WebGLRenderer, GLSL, Vite, Vitest, Playwright Core

## 1. Objective

Improve the existing jellyfish rather than rebuild the application. The two primary changes are mandatory:

1. Replace the current convex, hemisphere-derived bell with a **flared-skirt bell profile**. The upper dome should remain comparatively stable, while the lower third of the bell should bend outward like the hem of a soft skirt. The skirt must visibly open during expansion and tuck inward during the power stroke without becoming a uniformly squeezed dome.
2. Replace the current single-surface bell with **a geometrically thick, hollow, closed tissue shell**, consisting of an outer surface, an inner surface, and a continuous connecting margin. The upper tissue should look thick and gelatinous; the distal skirt should remain thinner and more flexible.

Retain the existing asymmetric pulse-and-glide motion, procedural tentacles, oral arms, violet/blue tissue shading, and dark background. The result should resemble a softly deforming biological organism rather than a glass umbrella or a rubber spring.

The supplied reference image is an artistic target, not a measured anatomical model. Exact photorealism, physical fluid simulation, and full volumetric light transport are not required.

## 2. Current Implementation and Known Limitations

The following observations refer to the reviewed commit. Inspect the actual checkout before editing, and reconcile any differences in newer code.

| Source | Existing behavior | Required change |
|---|---|---|
| `src/jellyfish/Bell.ts` | 48 rings × 96 angular vertices, one apex, open single surface; hemisphere-derived profile with taper, fold and skirt terms | Explicit flared meridional profiles, then a closed thick shell |
| `src/animation/pulse.ts` | Four-second asymmetric expansion, stroke, recovery and glide; separate shoulder timing and forward travel | Preserve timing and propulsion; adapt only spatial deformation as needed |
| `src/jellyfish/Tentacles.ts` | One batched mesh for 32 seeded strands; sampled margin anchors with delayed responses | Keep roots on the new anatomical rim; preserve batching |
| `src/jellyfish/OralArms.ts` | Four closed, thick oval-section arms anchored to the outer bell near the crown | Move anchors to the inner/subumbrellar surface |
| `src/materials/tissue.ts` | `MeshPhysicalMaterial`, `transmission: 0.81`, `thickness: 0.12`, `DoubleSide` | Recalibrate shading for real shell geometry and variable effective optical thickness |
| `src/materials/extendTissue.ts`, `src/shaders/` | PBR extensions using disk UVs, tissue noise, Fresnel accents and approximate backlighting | Preserve pipeline; distinguish outer, inner and margin tissue where necessary |
| `tests/bell.test.ts` | Requires negative signed curvature everywhere at full contraction; constrains rim shrinkage and uses hard-coded vertex layout | Replace obsolete artistic constraints; validate flaring, shell topology, attachments and deformation |
| `tests/oralArms.test.ts` | Expects roots on old outer-surface ring indices | Verify attachment to the actual inner surface |
| `README.md` | Describes obsolete damped rebound and tentacle endpoint caching | Synchronize documentation with current code |

The current bell's neutral radial profile is approximately:

```text
r0(u) = 1.06 sin(pi u / 2) - 0.085 u^4
```

The taper reduces the radius near the margin. Additional deformation terms make the bell wide during maximum expansion, but the neutral profile still lacks a distinct outward-turning skirt and the contracted profile tends to narrow toward the edge.

The current curvature test contains `expect(Math.max(...curvature)).toBeLessThan(0)`. This excludes curvature sign changes at the sampled contraction pose. It must not be retained as an unconditional requirement for the new design. A passing test is not evidence that the silhouette matches the reference.

## 3. Execution Protocol

Execute only the task explicitly authorized by the developer. If no task is specified, execute **Task 01 only**.

- Inspect the repository and report the actual commit and working-tree state. Preserve unrelated changes.
- Keep each task independently reviewable, runnable, and testable. Do not begin a subsequent task automatically.
- Run applicable tests, `npm run typecheck`, and `npm run build` after each implementation task. Run `npm run test:browser` when the environment supports it.
- Never report a visual or browser test as passed if it was not performed. Record unavailable browser/GPU capabilities.
- Report changed files, implementation choices, numerical and visual validation, defects, and recommended next task. Include screenshots when possible, then stop.

The existing specification remains applicable except where this enhancement explicitly supersedes bell geometry, attachment, material, and related test requirements. Do not discard existing tests simply to make a build pass.

### Task order

| Task | Scope | Dependencies | Difficulty |
|---|---|---|---|
| 01 | Baseline capture and profile diagnostics | None | Easy–Medium |
| 02 | Flared meridional profile and regional deformation | 01 | Medium–Hard |
| 03 | Closed, variable-thickness tissue shell | 02 | Hard |
| 04 | Attachment and geometry integration | 03 | Medium |
| 05 | Thick-tissue material, shaders and transmission | 03–04 | Hard |
| 06 | Visual tuning and rendering correctness | 05 | Medium–Hard |
| 07 | Regression, performance and documentation | 06 | Medium |

## 4. TASK 01 — Baseline Capture and Profile Diagnostics

**Difficulty:** Easy–Medium
**Dependencies:** None

### Requirements

- Run existing checks without changing production geometry. Record failures rather than silently correcting unrelated code.
- Record the current mesh topology, materials, shader variants, resource counts, and frame-time baseline where possible.
- Capture the existing bell at maximum expansion (`t = 1.28 s`), maximum contraction (`t = 1.84 s`), and neutral/glide (`t = 2.48 s` or later), using the existing four-second cycle. Derive these times from exported constants if they change.
- Add a development-only diagnostic that exports or plots meridional samples `(u, radius, y)` for the same poses, at representative angular positions. Use equal horizontal and vertical scales when plotting. Optionally provide a simple local profile viewer; no production customization UI is needed.
- Identify all call sites of `sampleMargin`, `marginPosition`, `oralArmRoot`, and any tests that assume the old vertex ordering, material side, or mesh/resource counts.

### Acceptance criteria

- Existing behavior and known defects are recorded before modification.
- At least three reproducible pose samples are available, even if visual execution is unavailable.
- Diagnostics are clearly separated from the normal application.
- No production appearance changes have been introduced.

**Stop after completion.**

## 5. TASK 02 — Flared Meridional Profile and Regional Deformation

**Difficulty:** Medium–Hard
**Dependencies:** Task 01

### 5.1 Geometry and coordinate conventions

Keep positive Y as the swimming/upward axis and generate the outer bell as a continuous parametric surface:

```text
P(u, theta, t) = (r(u, theta, t) cos(theta), y(u, theta, t), r(u, theta, t) sin(theta))
0 <= u <= 1; 0 <= theta < 2*pi
u = 0: apex; u = 1: margin
```

Do not interpret `u` as a linear physical height. Define a fixed material coordinate from the neutral axisymmetric reference profile:

```text
h(u) = (yNeutral(0) - yNeutral(u)) / (yNeutral(0) - yNeutral(1))
```

Here `h = 0` denotes the apex, `h = 1` the margin. Ignore small azimuthal scalloping when defining this reference coordinate. Freeze it for each ring; do not reclassify vertices using their instantaneous animated height.

Use these logical regions (tunable, with smooth transitions):

- Upper dome: `h <= 0.50`; retain the main rounded silhouette with small deformation.
- Shoulder/transition: approximately `0.50 < h < 0.67`; smoothly transmit motion to the skirt.
- Lower skirt: `h >= 0.67`; produce the distinctive outward turn and most of the visible movement.

For the original cosine height profile, the bottom third begins near `u = 0.784`, not `u = 0.667`. Compute the mapping from the actual neutral profile rather than hard-coding that approximation.

### 5.2 Explicit shape profiles

Define three independently controllable axisymmetric meridional curves: neutral, expanded, and contracted. Prefer piecewise cubic/quintic Bezier curves or smooth parametric splines over stacking additional ad hoc sine, taper, and fold terms on the old hemisphere.

The following coordinates are **illustrative initial shape targets**, in scene units. `d` is downward distance from the apex of the corresponding pose, not `u`. They are not mandatory interpolation knots or measured biological data. Refine the profile based on the reference and diagnostics.

| Feature | Neutral `(r,d)` | Expanded `(r,d)` | Contracted `(r,d)` |
|---|---|---|---|
| Apex | (0.00, 0.00) | (0.00, 0.00) | (0.00, 0.00) |
| Upper dome | (0.58, 0.17) | (0.60, 0.16) | (0.56, 0.19) |
| Shoulder | (0.82, 0.40) | (0.87, 0.37) | (0.76, 0.43) |
| Skirt transition | (0.87, 0.56) | (0.99, 0.53) | (0.74, 0.58) |
| Distal skirt | (0.94, 0.72) | (1.13, 0.69) | (0.73, 0.70) |
| Margin | (1.07, 0.83) | (1.30, 0.82) | (0.80, 0.78) |

Maintain correspondence between profile samples across poses. Use a common material parameter and a smooth, consistent parameterization; independent arc-length resampling of each pose without correspondence can make tissue patterns slide.

The contracted margin should still be narrower than the neutral/expanded margin in absolute radius. However, the distal skirt should locally turn outward after its inward tuck. This is distinct from making the whole bell larger during contraction.

### 5.3 Outward flare: explicit geometric requirement

The lower skirt must have an independently controllable **outward-bending region**, not merely a larger global radius.

In a right-hand meridional section traversed from apex to margin:

- The upper dome curves outward from the apex, then its tangent becomes steeper downward.
- Near the shoulder, the profile transitions toward a more vertical or inward-directed tangent.
- In the lower third, the tangent turns outward again. The rim must read as a flared lip or skirt rather than a simple convex cap.
- In the neutral and expanded poses, the outer radius near the rim should visibly increase toward the edge. The expanded skirt should have the strongest outward flare.
- In the contracted pose, the main skirt moves inward and lifts, but the distal portion should retain a subtle outward turn. It may form a shallow waist followed by a flare; avoid an exaggerated trumpet or sharply hooked edge.

Define signed meridional curvature using the ordered planar curve `(r(u), y(u))` with Y upward:

```text
kappa(u) = (r'(u) y''(u) - y'(u) r''(u))
           / (r'(u)^2 + y'(u)^2)^(3/2)
```

With this convention a conventional dome traversed from apex to margin has negative curvature. A lower skirt that turns the tangent outward again can exhibit positive curvature. The target profiles should exhibit a negative-to-positive transition in a meaningful lower-skirt interval, rather than forcing curvature to stay negative. Do not confuse the sign of curvature with the sign of radial displacement or the derivative `dr/du`.

A valid implementation may use profile control points with matched tangents and curvature at the joins. Alternatively, use an explicit lower-skirt offset envelope, such as:

```text
q = clamp((h - flareStart) / (1 - flareStart), 0, 1)
W(q) = 6 q^5 - 15 q^4 + 10 q^3
rNew = rBase + flareAmplitude * W(q)
```

The envelope alone does not guarantee the desired distal tangent or curvature: its derivative is zero at the rim. If using this approach, select or supplement the base profile with a suitable endpoint tangent and verify the complete resulting curve. The spline-based approach is preferred if additive terms become difficult to control.

### 5.4 Animation and continuity

Preserve `deformation`, `contraction`, `forwardDistance`, and `trackingDistance` semantics from `pulse.ts`. Map the existing pulse to continuous interpolation between the three shape profiles. Negative deformation selects expansion; positive deformation selects contraction. Treat the actual maximum `+0.85` consistently when normalizing the contracted pose.

- Upper dome: small radial and vertical displacement, no large-scale flapping.
- Shoulder: moderate deformation with the existing phase lead if useful.
- Lower skirt: larger flare, tuck, lift and delayed margin response, all within the same stroke.
- Recovery: return monotonically toward neutral without repeated overshoot.
- Glide: maintain a nearly stationary neutral shape, optionally with minute local hem drift only.

Preserve the seam, apex topology, UV continuity and deterministic scalloping. Use smooth spatial weights and time interpolation. Aim for C2 meridional joins; require at least continuous tangents and no visible crease. No negative radii, inverted faces, collapsed triangles or ordinary self-intersection. Do not make vertical motion a global scale operation.

### 5.5 Verification and acceptance criteria

Replace the obsolete all-negative curvature assertion and overly restrictive rim-shrinkage target with tests of the desired shape:

- The normalized height region boundary is computed from the neutral reference.
- The maximum local displacement of the upper dome is substantially smaller than that of the lower skirt. Suggested initial target: upper maximum <= 40% of lower maximum, measured in the bell's local coordinates.
- Sample the smooth axisymmetric profile separately from scalloping. Verify sustained negative curvature in the dome and a positive-curvature interval in the lower skirt at the reference poses. Use analytic derivatives or sufficiently dense finite differences, avoiding the apex singularity and noisy one-ring sign flips.
- At neutral and full expansion, `r(hem) > r` at an agreed distal-skirt sample; the outward tangent and curvature must also be visible in the diagnostic plot. At full contraction, verify a smaller absolute hem radius than neutral while preserving the intended local outward turn.
- Check the whole cycle for continuous motion, finite positions/normals, consistent winding, and reasonable segment lengths. Existing no-recoil behavior remains intact.
- Capture equal-scale side profiles and, if available, rendered snapshots of all three poses. A human visual review must be able to distinguish the new skirt from a scaled convex dome.

**Stop after completion.**

## 6. TASK 03 — Closed, Variable-Thickness Tissue Shell

**Difficulty:** Hard
**Dependencies:** Task 02

### 6.1 Geometry design

Generate a continuous outer exumbrellar surface and inner subumbrellar surface enclosing tissue. Connect their corresponding margin rings. The shell must be watertight as a tissue volume, while leaving the subumbrellar cavity open to the surrounding water beneath the bell. Do **not** cap the entire underside with a flat disk.

Prefer one indexed `BufferGeometry` with logical outer, inner and rim regions. Separate material groups are optional, but do not create independent coincident transmissive meshes as the default approach.

For each animated outer surface sample, obtain a consistent outward unit normal `Nouter` and define an initial inner surface using a normal offset:

```text
Pinner(u, theta, t) = Pouter(u, theta, t) - thickness(h, t) * Nouter(u, theta, t)
```

The upper dome should contain substantially more actual geometry thickness than the distal skirt. An initial thickness distribution in scene units is:

| Neutral height coordinate | Suggested thickness |
|---|---:|
| Apex / upper dome | 0.16–0.22 |
| Shoulder | 0.10–0.14 |
| Lower skirt | 0.045–0.08 |
| Margin | 0.025–0.045 |

Use a positive, smooth thickness profile. These values are artistic starting points; reduce them where the geometry requires. Do not force volume conservation or simulate incompressible tissue in this version.

A normal offset is not automatically valid for large thickness or high curvature. Check local curvature, ring order, radius positivity, and global intersections. If an offset produces folds, crosses the axis away from the apex, or intersects the outer surface, use a smooth reduced offset or a separately parameterized inner profile. Prefer a stable conservative thickness profile over frame-dependent hard clipping that causes popping.

### 6.2 Topology and normals

- Each surface has its own single apex vertex and corresponding rings. At the apex, use the axis-aligned normal and preserve symmetry.
- Reverse the inner surface triangle winding relative to the outer surface. Inner normals must point into the subumbrellar cavity, i.e. outward from the enclosed tissue.
- Stitch corresponding outer/inner rim rings with a continuous annular strip. Add one or more intermediate rim rings if necessary for a rounded lip rather than a sharp edge.
- Retain the seam-sharing angular topology; maintain UV continuity and stable tissue coordinates.
- If render vertices must be duplicated for UVs or normals, preserve topological equivalence and validate using welded geometric vertices, not raw duplicated attribute indices.
- Generate suitable smooth normals for outer/inner surfaces and the connecting lip. Avoid unintended creases or a dark seam at the margin.
- Keep static index buffers, UVs and region identifiers. Reuse dynamic position and normal buffers. Do not allocate new geometry per frame.

For 48 rings and 96 columns with one apex per surface and a direct rim stitch, the minimal layout has 9,218 vertices and 18,432 triangles before optional rim refinement or attribute duplication. These are reference counts, not required acceptance targets.

### 6.3 Attachment API and integration boundary

Expose explicit geometry sampling functions or equivalent methods:

```typescript
// Conceptual signatures; adapt to existing coding style.
outerSurfacePosition(u, theta, time, out): Vector3
innerSurfacePosition(u, theta, time, out): Vector3
rimAttachmentPosition(theta, time, out): Vector3
```

Keep `marginPosition` and `sampleMargin` compatible or introduce explicit replacements and update their consumers within Task 04. Anchors must sample actual tessellated geometry (or an exactly matching interpolation), not a separate approximation that drifts from it.

At this task boundary keep the existing model runnable: if needed, preserve the old margin anchor semantics and an interim oral-arm anchor until Task 04. Clearly report transitional limitations. Validate shell geometry with a neutral opaque diagnostic material and preserve the previous PBR fallback; final optical tuning belongs to Task 05.

### 6.4 Acceptance criteria

- The bell is a real closed tissue shell, not just two overlapping disconnected domes.
- The underside is visibly hollow, with a rounded rim and a thick upper tissue region.
- Every topological edge has exactly two oppositely oriented incident faces; connected shell has consistent winding and positive enclosed signed volume. Validate topology on welded vertices when necessary.
- For a simple two-apex shell without holes, the welded connected mesh has Euler characteristic 2. This verifies topology, not geometric non-intersection.
- Thickness stays positive and within defined bounds over a sampled full cycle. Verify that inner and outer profiles do not cross, that the rim does not invert, and that no triangles collapse. Use meridional intersection checks and representative angular/full-mesh intersection checks where practical; document the coverage of the checks.
- Update bounds conservatively for all poses, including the outer flare. Check actual positions against bounding spheres instead of relying on the previous fixed radius of 1.4.
- Indices, vertex/normal buffers and mesh identities remain stable during animation.
- Provide cross-section diagnostics showing actual geometric thickness at multiple phases.

**Stop after completion.**

## 7. TASK 04 — Tentacle, Oral-Arm and Shell Integration

**Difficulty:** Medium
**Dependencies:** Task 03

### Requirements

- Attach the 32 tentacles along the rounded margin, preferably at a consistent anatomically plausible location on the rim (e.g. lower lip or outer/inner junction), using its current animated coordinates.
- Preserve the existing delayed and attenuated pulse response along each strand. Zero lag at the root is mandatory.
- If the tentacle path samples delayed virtual rim positions, derive them from the same new profile/shell function and pulse semantics as the actual rim. Do not access only the current frame's buffer for a past pose.
- Attach the four oral arms to the inner subumbrellar surface near the crown, not the outer surface. Account for the newly introduced tissue thickness.
- Keep the first arm segment directed into the cavity; avoid protrusion through the dome. Avoid unintended gaps between roots and tissue.
- Preserve existing strand seeds, tube batching, arm animation and materials unless a minimal adjustment is necessary for attachment correctness.
- Adapt geometry/disposal tests to the actual mesh arrangement. Do not replace meaningful checks with hard-coded counts tied to the old topology.

### Acceptance criteria

- Tentacle roots match their actual rim anchor within floating-point tolerance (suggested `1e-6` scene units, allowing justified tessellation error).
- Oral-arm roots lie at their defined inner-surface anchors throughout the cycle; no visible attachment gap or crown penetration.
- Finite coordinates, stable tube frames, consistent arm winding and deterministic animation are preserved.
- The entire model remains visually coherent at expansion, contraction and glide.

**Stop after completion.**

## 8. TASK 05 — Thick-Tissue Material, Shaders and Transmission

**Difficulty:** Hard
**Dependencies:** Tasks 03–04

### 8.1 Optical model and constraints

The geometric shell and Three.js material thickness are different concepts:

- **Geometric thickness:** the actual spatial separation of the inner and outer tissue boundaries, visible in the silhouette and underside.
- **Effective optical thickness:** the approximate path-length parameter used by `MeshPhysicalMaterial` for transmission and attenuation.

Adding actual shell geometry does not make Three.js automatically trace rays through the full tissue volume or calculate exact optical path lengths. WebGL transmission is an approximation; multiple transmissive interfaces and overlapping transmissive objects have known limitations. Do not assume that setting both surfaces to the same highly transmissive material solves these limitations.

### 8.2 Material strategy

Start from the current `MeshPhysicalMaterial` and existing PBR fallback. Keep a single closed shell with consistent outward-facing normals and evaluate `FrontSide` as the initial rendering mode for the tissue boundary. Test views from outside and through the open underside. Do not enable `DoubleSide`, add separate transmissive layers, or force render order indiscriminately.

Use the following initial optical settings as tuning ranges, not hard acceptance targets:

| Property | Starting value / range | Intent |
|---|---|---|
| `color` | `0xb080ff` | Violet tissue base |
| `metalness` | 0 | Nonmetallic biological tissue |
| `roughness` | 0.25–0.40 | Soft, broad highlights |
| `transmission` | 0.65–0.85 | Retain transparency without a hollow glass appearance |
| `ior` | 1.33–1.36 | Artistic water-like refractive index |
| `thickness` | Calibrate against geometric profile | Effective path length; not a substitute for geometry |
| `attenuationColor` | `0x9060ff` | Violet-biased transmission |
| `attenuationDistance` | 1.0–2.0 | Controlled absorption |
| `iridescence` | 0.10–0.25 | Subtle angular coloration |
| `emissiveIntensity` | 0.08–0.20 | Restrained tissue glow |
| `opacity` | 1.0 | Preserve physical transmission convention |

If a uniform material thickness makes the thick dome and thin hem look too similar, implement a procedural `thicknessMap` or an equivalent compatible shader adjustment. The texture must be generated at runtime, use non-color data, and provide the thickness multiplier in the green channel. With disk UVs, derive the thickness distribution from the fixed ring-to-height mapping, not directly from instantaneous position. Keep texture allocation stable and dispose it at teardown.

For example, choose `material.thickness = maxEffectiveThickness` and map the normalized relative effective thickness into the green channel. Do not apply a second full-strength absorption term over the built-in attenuation without a documented reason. Geometric and effective optical thickness can be correlated, but need not be numerically identical.

### 8.3 Surface-specific tissue shading

Preserve the existing `onBeforeCompile` PBR extension, Three.js version pinning, `customProgramCacheKey`, shared pulse uniforms, and output conversion. Continue using stable material UVs rather than animated world coordinates.

Add static surface-region information if needed to distinguish outer dome, inner dome and rim. For a shared shell, use a well-defined attribute or material group rather than inferring the region from `gl_FrontFacing` alone. `gl_FrontFacing` describes orientation relative to the camera, not anatomical surface identity.

Desired appearance:

- Outer dome: faint radial tissue structures, smooth violet/blue variations, subdued Fresnel enhancement, soft reflection.
- Inner dome: slightly different color density, weaker external radial markings if beneficial, visible inner curvature when looking from below.
- Rim: thinner and more translucent-looking, with restrained grazing-angle highlights and a smooth transition into adjacent tissue.
- Thick crown: visibly gelatinous, with internal softness and depth instead of an opaque plastic surface.

Reuse the existing derivative-filtered noise and backlighting approximation. Avoid uncontrolled doubling of emission, scattering, or Fresnel additions when shading the new inner boundary. Keep shader colors and lighting in linear space and preserve the existing HDR-to-output pipeline.

If adding shader variants, give each structurally different shader program an appropriate stable program cache key. Do not recreate materials, uniforms, shader strings, or textures every frame. Preserve `?pbr` as a working comparison mode that renders the same new geometry without custom tissue extensions.

### 8.4 Transmission and compositing validation

Investigate the current pipeline before changing it: the batched tentacles and oral arms use alpha-to-coverage with depth writes, allowing them to participate in the scene sampled by bell transmission. This avoids some conventional transparent-object ordering problems but approximates translucency and depends on multisampling.

- Keep the existing coverage-based strand/arm strategy unless evidence shows it is inadequate.
- Examine the inner/outer shell, rim and underlying anatomy from multiple camera angles. Check for black areas, missing structures, abrupt seams, excessive darkening and duplicated highlights.
- Compare PBR-only and custom tissue modes with the same camera, time and exposure.
- Evaluate MSAA and non-MSAA behavior; document any remaining stippling or opaque fallback.
- If stock transmission is insufficient, first tune the effective thickness, sidedness and material response. Prefer a stable artistic approximation to an unbounded rendering rewrite.
- A dedicated exit-depth or front/back optical thickness pass may be proposed as a separate future task if necessary. Do not implement depth peeling, full order-independent transparency, ray marching or path tracing without explicit authorization.

### Acceptance criteria

- The thick tissue is visually recognizable in the upper dome and in oblique/underside views; the rim remains thin and soft.
- Inner and outer surfaces read as boundaries of one tissue volume rather than two unrelated glowing glass domes.
- Tentacles and oral arms remain visible where appropriate; no gross disappearance or persistent black regions during orbit or contraction.
- Shader compilation succeeds in a real WebGL browser when available. PBR-only comparison remains functional.
- No unbounded temporal noise, repeated shader compilation, or new per-frame texture/material allocations.
- Record the final optical approximation and known transmission limitations honestly. Full physical accuracy is not an acceptance criterion.

**Stop after completion.**

## 9. TASK 06 — Visual Tuning and Rendering Correctness

**Difficulty:** Medium–Hard
**Dependencies:** Task 05

Keep the existing scene, camera controls, generated environment lighting, half-float render target, restrained bloom and ACES tone mapping unless a specific visual problem warrants a small change.

### Requirements

- Tune upper-dome stability, lower-skirt flare, inward tuck, distal lip turn, and geometric thickness independently. Avoid compensating for incorrect geometry with lighting or glow.
- Inspect the three canonical poses in the same camera position and compare with Task 01 captures.
- Inspect several complete stroke cycles at normal playback speed. Also inspect slow playback or deterministic time sampling to detect discontinuities.
- Capture front, side, three-quarter, top and underside views. Include at least one close view of the rim and one underside view showing the hollow cavity.
- Use a neutral opaque debug view or cross-section plot to distinguish actual geometry from transparency artifacts. Keep diagnostics development-only.
- If needed, adjust scallop strength, local hem compliance and delayed stroke response. Keep motion modest and non-oscillatory. Do not add global sine-wave bouncing.
- Keep the final color palette predominantly violet, lavender and blue. Avoid excessive bloom, metallic reflections and overly rigid edges.

### Visual acceptance checklist

| Feature | Required visual result |
|---|---|
| Upper dome | Stable, rounded, substantial tissue mass |
| Neutral skirt | Outward-turning lower section visible even without active expansion |
| Expanded pose | Distal skirt opens strongly outward without globally flattening the crown excessively |
| Contracted pose | One purposeful tuck; overall radius decreases, but local lip flare remains |
| Recovery | Smooth return without spring recoil |
| Gliding | Bell stays almost still while trailing structures drift |
| Rim | Smooth, connected and thin compared with the crown |
| Underside | Hollow cavity and properly attached oral arms visible |
| Optical appearance | Thick, softly lit, translucent biological tissue |
| Orbit | No severe seams, culling failures or disappearing anatomy |

Document which aspects were actually inspected. If the reference appearance remains imperfect, describe the remaining difference rather than marking subjective acceptance as automatically passed.

**Stop after completion.**

## 10. TASK 07 — Regression, Performance and Documentation

**Difficulty:** Medium
**Dependencies:** Task 06

### 10.1 Regression testing

Retain existing meaningful tests for deterministic generation, buffer reuse, finite geometry, frame-rate independence, non-oscillatory pulse timing, positive forward velocity, camera resize, material variants, and resource disposal.

Add or update focused tests for:

- Fixed material-height coordinate and region selection.
- Flared meridional shape, relative contraction radius and sustained curvature reversal.
- Closed shell topology, oriented edges, signed volume and finite normals.
- Thickness range, profile separation, rim connectivity and absence of sampled self-intersections.
- Valid attachment anchors for all tentacles and oral arms at multiple phases.
- Conservative bounding volumes throughout the complete cycle.
- Stable shader uniforms, geometry, material and texture identity across updates.
- PBR-only and extended material shader compilation in actual browser execution.

Do not assert that a sampled intersection test proves the absence of intersections everywhere. Keep diagnostics deterministic and document sampling density and tolerances.

### 10.2 Performance and resource management

- Reuse typed arrays and existing index buffers; keep profile sampling, normals and thickness calculations bounded in cost.
- Precompute fixed UVs, angular directions, material coordinates and spatial weights. Compute axisymmetric profile data once per ring where appropriate instead of repeating expensive calculations per vertex.
- Prefer one bell mesh with one main PBR material where feasible. Measure any extra draw calls caused by surface groups or render passes.
- Preserve the current batched tentacle mesh and shared oral-arm material.
- Dispose of any newly introduced geometry, material, texture or render target exactly once. Preserve teardown and hot-reload behavior.
- Re-run the browser benchmark under comparable conditions if available. The previous documented 188 FPS was an animation callback rate on specific hardware, not a guaranteed display refresh rate or GPU execution time.
- Target approximately 60 FPS at 1920x1080 on desktop-class hardware; report actual frame times, hardware, DPR and MSAA. Explain material performance regressions rather than lowering visual quality silently.

Use the existing commands:

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run test:browser
npm run benchmark
```

Run the extended benchmark if the environment supports it. Report unavailable execution rather than fabricating results.

### 10.3 Documentation updates

- Update `README.md` to reflect the actual asymmetric four-second pulse, the new shell topology and attachment strategy, and current tentacle sampling. Remove obsolete descriptions of damped rebound and endpoint caching.
- Append an enhancement section to `docs/PROGRESS.md` with task outcomes, before/after captures, equal-scale cross-section plots, selected profile parameters, thickness distribution and measured performance.
- Explain the distinction between physical-height coordinates and the surface parameter, and between geometric thickness and approximate optical thickness.
- Record the signed-curvature convention, geometry validation strategy, any remaining visual defects, and material/transmission limitations.
- Keep the original `SPECIFICATION.md` for context; store this enhancement as a separate specification or clearly mark superseded requirements.

### Final acceptance criteria

- The lower third of the bell has a clearly recognizable flared-skirt profile, not merely uniform scaling of a convex dome.
- The bell has actual variable geometric thickness, with a connected inner and outer surface and a hollow underside.
- The upper dome remains relatively stable throughout the asymmetric pulse-and-glide cycle.
- Tentacles and oral arms remain properly attached and animated.
- The tissue retains a coherent translucent appearance with no severe rendering regressions.
- Existing functionality and all applicable regression tests pass, or unresolved issues are explicitly reported.
- The production build succeeds and visual/performance verification is accurately documented.

**Stop after completion.**

## 11. Scope Exclusions and Future Work

Do not expand this enhancement into a general game engine, customizer, multi-species simulation, fluid dynamics solver, or renderer migration. No external graphical assets are required at runtime.

Potential future improvements, requiring separate authorization:

- Verlet or position-based tentacle dynamics with arc-length constraints.
- Thinner, more ruffled oral-arm cross-sections and independently tunable width/depth profiles. The current thickness ratio test should be revisited if this is attempted.
- A development-only interactive spline editor that can export profile control points.
- More sophisticated screen-space tissue thickness or volumetric scattering.

These are not mandatory deliverables for v0.2.0. Prioritize the two core improvements over unrelated enhancements.

## 12. Technical References

Repository sources reviewed:

- [Bell.ts](https://github.com/KnightChaser/JellyfishSimulator/blob/6adf3107593384ed55fd7b81cfe2e780de9460e1/src/jellyfish/Bell.ts)
- [pulse.ts](https://github.com/KnightChaser/JellyfishSimulator/blob/6adf3107593384ed55fd7b81cfe2e780de9460e1/src/animation/pulse.ts)
- [Tentacles.ts](https://github.com/KnightChaser/JellyfishSimulator/blob/6adf3107593384ed55fd7b81cfe2e780de9460e1/src/jellyfish/Tentacles.ts)
- [OralArms.ts](https://github.com/KnightChaser/JellyfishSimulator/blob/6adf3107593384ed55fd7b81cfe2e780de9460e1/src/jellyfish/OralArms.ts)
- [Bell tests](https://github.com/KnightChaser/JellyfishSimulator/blob/6adf3107593384ed55fd7b81cfe2e780de9460e1/tests/bell.test.ts)
- [Material definitions](https://github.com/KnightChaser/JellyfishSimulator/blob/6adf3107593384ed55fd7b81cfe2e780de9460e1/src/materials/tissue.ts)
- [Shader extension](https://github.com/KnightChaser/JellyfishSimulator/blob/6adf3107593384ed55fd7b81cfe2e780de9460e1/src/materials/extendTissue.ts)
- [Development progress and benchmark](https://github.com/KnightChaser/JellyfishSimulator/blob/6adf3107593384ed55fd7b81cfe2e780de9460e1/docs/PROGRESS.md)

Three.js references:

- [MeshPhysicalMaterial](https://threejs.org/docs/pages/MeshPhysicalMaterial.html)
- [Material API and shader extensions](https://threejs.org/docs/pages/Material.html)
- [Transparency manual](https://threejs.org/manual/pages/transparency.html)
- [Dynamic geometry and updates](https://threejs.org/manual/pages/how-to-update-things.html)
- [Discussion of real-time transmission limitations](https://discourse.threejs.org/t/multiple-transmission-objects-color-mixing-seems-incorrect-in-r164/64832/2) (historical context; confirm behavior with the pinned version.)

## 13. Initial Agent Instruction

> Begin with Task 01 only. Inspect the current repository, capture the existing bell profiles and rendering baseline, identify affected geometry and tests, report the results, and stop. Do not modify production geometry until Task 02 is explicitly authorized.

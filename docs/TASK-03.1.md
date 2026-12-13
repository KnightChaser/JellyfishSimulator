# Task 03.1 — Phase-Dependent Bell Flare Correction

**Difficulty:** Medium
**Dependencies:** Completed Tasks 02 and 03
**Priority:** Required before Task 04

## 1. Problem Description

The current bell exhibits an exaggerated outward-flaring skirt even when the jellyfish is completely relaxed or gliding.

Although the lower-third regional deformation has been implemented, the outward flare appears to be embedded in the bell's permanent geometry rather than being a temporary, phase-dependent deformation.

This produces an unnatural silhouette resembling a rigid hat, lampshade, or permanently flared skirt.

The previous specification's requirement to preserve outward flare in the neutral and contracted profiles is hereby superseded.

**Outward flare must be treated as a dynamic deformation, not an inherent feature of the resting bell geometry.**

## 2. Desired Neutral Geometry

When the jellyfish is relaxed, resting, or gliding:

- The bell should exhibit a smooth, rounded, naturally hanging dome.
- The upper two-thirds should retain their rounded silhouette.
- The lower third should transition smoothly into the bell margin.
- The margin must not protrude sharply outward.
- There must be no exaggerated outward-facing lip, shelf, or flange.
- Subtle natural scalloping may remain.
- The neutral profile must not be forced to contain an inflection point.

The bell should resemble soft biological tissue hanging naturally in water rather than a permanently opened skirt.

## 3. Phase-Dependent Shape Requirements

### 3.1 Slow expansion

During expansion, the lower third of the bell should progressively flare outward.

- Increase the radial displacement primarily within the lower third.
- Allow the margin to turn outward smoothly.
- Preserve the upper dome as a comparatively stable structure.
- Gradually increase the flare as the bell approaches maximum expansion.

This is the primary phase in which pronounced outward flare should appear.

### 3.2 Power stroke

During contraction, the lower skirt should progressively fold inward.

- Reduce the outward flare introduced during expansion.
- Pull the margin inward.
- Permit localized curvature changes during the transition.
- Do not preserve an exaggerated outward-facing rim at maximum contraction.

Any temporary outward curvature during the stroke should arise naturally from the changing profile, rather than from a permanently enforced geometric constraint.

### 3.3 Passive recovery

After contraction, the bell should smoothly return to its natural neutral profile.

- Gradually eliminate the remaining contraction deformation.
- Do not introduce a second pronounced outward flare.
- Do not introduce spring-like overshooting or oscillation.

### 3.4 Gliding phase

The bell must remain in its relaxed neutral configuration throughout the gliding phase.

- Active outward flare amplitude must be zero.
- Active contraction amplitude must be zero.
- The lower skirt must not remain artificially spread outward.
- Extremely subtle passive margin flutter is permitted, but must not alter the overall resting silhouette.

## 4. Mathematical and Implementation Requirements

Separate the neutral geometry from the dynamic deformation.

Conceptually:

```text
radius(u, t) =
    neutralRadius(u)
    + flareAmplitude(t) * flareWeight(u)
    + contractionDisplacement(u, t)
```

Where:

- `neutralRadius(u)` defines the naturally rounded resting bell.
- `flareWeight(u)` confines outward deformation to the lower third of the bell, measured using normalized rest-space height.
- `flareAmplitude(t)` controls the outward deformation according to the animation phase.
- `contractionDisplacement(u, t)` independently controls inward folding.

The spatial flare weight must not be confused with its temporal amplitude.

Suggested normalized flare amplitude:

| Cycle phase | Flare amplitude |
|---|---:|
| Beginning of expansion | 0.0 |
| Maximum expansion | 1.0 |
| Maximum contraction | 0.0 |
| End of recovery | 0.0 |
| Entire gliding phase | 0.0 |

Use smooth, non-overshooting interpolation.

If the current implementation uses separate expanded, neutral, and contracted profile splines, revise those profiles directly instead of introducing redundant deformation layers.

## 5. Preserve the Variable-Thickness Shell

Preserve the connected outer and inner surfaces introduced in Task 03.

Both surfaces must follow the corrected bell profile coherently.

Requirements:

- Preserve the thicker upper dome and thinner lower skirt.
- Preserve the hollow subumbrellar cavity.
- Preserve the connected rim and watertight tissue topology.
- Prevent inner and outer surface intersections.
- Maintain correct normal orientation.
- Preserve existing attachment interfaces for tentacles and oral arms.

Do not revert to a single-surface bell.

## 6. Regression Test Changes

Inspect existing curvature and profile tests.

Remove or revise any condition that requires:

- Permanent outward flare in the neutral profile.
- An inflection point in every animation phase.
- A permanently outward-turning margin.
- A nonzero flare amplitude during gliding.

Do not remove unrelated topology, continuity, attachment, or resource-management tests.

Add tests verifying that:

- The flare amplitude is zero throughout the gliding phase.
- The expanded profile exhibits substantially greater outward flare than the neutral profile.
- The contracted profile exhibits inward margin displacement.
- Recovery returns to the original neutral profile without overshooting.
- Both tissue surfaces remain continuous and valid throughout the cycle.

## 7. Visual Acceptance Criteria

Capture and compare side-profile screenshots at:

1. Neutral / gliding.
2. Maximum expansion.
3. Maximum contraction.
4. End of recovery.

The neutral and recovered silhouettes must match, excluding explicitly permitted minor passive flutter.

The outward flare must be clearly visible during expansion but absent as an exaggerated permanent feature during gliding.

Do not consider the task complete solely because numerical tests pass. Inspect the actual animated silhouette.

## 8. Scope Restrictions

Modify only the bell profile, relevant animation parameters, shell integration, and associated regression tests.

Preserve existing materials, shaders, lighting, propulsion, and unrelated anatomy unless a compatibility correction is necessary.

Complete Task 03.1, report the changes and validation results, and stop. Do not proceed to Task 04 without explicit authorization.

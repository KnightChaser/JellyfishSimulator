# Bell optics — Task 05

The closed shell uses one front-sided physical material. Outer faces are visible
from outside and the reversed inner wall faces the open cavity. Disk UVs sample
a 128 × 128 non-color texture. Its green channel interpolates the neutral ring
thickness divided by the crown thickness. The maximum effective path is 0.19
scene units, tapering to about 0.035 at the lip. The texture is generated once
per model and released on disposal.

This is a local estimate. Three.js samples a screen-space transmission buffer
and applies its own attenuation. The map cannot recover the actual ray exit,
unseen geometry or multiple successive interfaces. No extra absorption pass
is applied. The tissue extension softens inner markings and reduces grazing
highlights at the lip. Append `?pbr` to compare the same material and optical
map without the bell and arm shader extensions.

## Validation

Edge 159 on an RTX 3080 Laptop rendered matched side, underside and elevated
views at 1.28, 1.84 and 3.4 seconds with exposure 1.05. Both modes were
checked with four composer samples and with multisampling disabled in a
diagnostic build. The cavity remained visible without persistent black areas
or a second glowing boundary. Alpha-to-coverage depends on multisampling.
Without it, arms appear more opaque and narrow strands show jagged edges.
Even with MSAA, fine coverage can look stippled against the underside.

After warm-up, the browser check reported 7 geometries, 16 textures, 12
programs and 25 draw calls. The thickness map accounts for one additional
texture relative to Task 04. These are short checks on one GPU.

# Task 06 visual review

Run `node scripts/bell-baseline.mjs --review` with Edge installed. The optional
review writes two additional sheets under `node_modules/.cache/bell-baseline/`.
The normal application has no diagnostic controls.

- angles.png shows expansion, contraction and glide at 1.28, 1.84 and 2.48 s.
  Rows show front, side, three-quarter, top, underside and a close rim view.
- playback.png samples three real-time four-second cycles during one camera orbit.
  Each row covers one cycle from rest through opening, stroke, tuck, recovery
  and coast. Samples use the first animation frame at or after each target.
- sections.png plots the actual walls and rounded lip at equal scales.

Compared with the Task 01 captures from the same front camera, expansion now
opens the lower edge while retaining a rounded crown. Task 03.1 supersedes the
original permanent flare targets. The margin tucks at contraction and hangs
naturally at rest. Smaller scallops and increased lip roughness soften the edge.
The middle wall tapers sooner while retaining 0.19 crown and 0.035 lip thickness.

The sampled frames showed the open cavity, attached arms and trailing strands
without a persistent seam or missing boundary. The full-cycle geometry tests
also checked continuity, recovery and stationary glide. The upper side can
still catch a bright grazing reflection, and thin strands can look stippled
against the cavity. The review sampled frames on one GPU and cannot rule out
brief artifacts between captures.

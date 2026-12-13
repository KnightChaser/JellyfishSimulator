export const pulsePeriod = 4
export const flatTime = 1.28
export const thrustTime = 1.72
export const restTime = 3.32
const reboundPeriod = 0.52
const damping = 2.65

function phase(seconds: number) {
  // Trailing strands can sample the previous cycle.
  return seconds - pulsePeriod * Math.floor(seconds / pulsePeriod)
}

function ease(t: number) {
  return t * t * (3 - 2 * t)
}

// Map signed bell strength to the mesh and shader range:
// 0 = spread, 0.5 = relaxed, 1 = fully tucked.
export function contraction(seconds: number) {
  const t = phase(seconds)
  if (t < flatTime) return 0.5 * (1 - ease(t / flatTime))
  if (t < thrustTime) return ease((t - flatTime) / (thrustTime - flatTime))
  if (t >= restTime) return 0.5

  // Underdamped return with zero initial velocity at maximum contraction.
  const dt = t - thrustTime
  const omega = 2 * Math.PI / reboundPeriod
  const wave = Math.cos(omega * dt) + damping / omega * Math.sin(omega * dt)
  const fade = ease(Math.min(1, (restTime - t) / reboundPeriod))
  return 0.5 + 0.5 * Math.exp(-damping * dt) * wave * fade
}

// Momentum carries the body upward past peak contraction. Only the tissue rings.
export function strokeLift(seconds: number) {
  const t = phase(seconds)
  const crest = thrustTime + 0.16
  if (t < flatTime) return -0.1 * ease(t / flatTime)
  if (t < crest) return -0.1 + 0.22 * ease((t - flatTime) / (crest - flatTime))
  if (t >= restTime) return 0
  return 0.12 * (1 - ease((t - crest) / (restTime - crest)))
}

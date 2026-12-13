export const pulsePeriod = 4
export const flatTime = 0.32 * pulsePeriod
export const thrustTime = 0.46 * pulsePeriod
export const restTime = 0.62 * pulsePeriod
const expansion = -1
const tuck = 0.85
const shoulderLead = 0.32

function phase(seconds: number) {
  return seconds - pulsePeriod * Math.floor(seconds / pulsePeriod)
}

function smooth(t: number) {
  return t * t * (3 - 2 * t)
}

// Advance the shoulders within a phase without crossing its boundaries.
export function deformation(seconds: number, shoulder = false) {
  const t = phase(seconds)
  if (t >= restTime) return 0
  if (t < flatTime) return expansion * smooth(t / flatTime)
  const driving = t < thrustTime
  const u = driving ? (t - flatTime) / (thrustTime - flatTime)
    : (t - thrustTime) / (restTime - thrustTime)
  const progress = smooth(shoulder ? u + shoulderLead * u * (1 - u) : u)
  return driving ? expansion + (tuck - expansion) * progress : tuck * (1 - progress)
}

// Preserve the existing mesh and shader convention: neutral is halfway.
export function contraction(seconds: number, shoulder = false) {
  return (1 + deformation(seconds, shoulder)) / 2
}

const peakSpeed = 0.74
const drag = 0.96
const visibleTravel = 0.21
const stroke = thrustTime - flatTime
const coast = pulsePeriod - stroke
const entrySpeed = peakSpeed * Math.exp(-drag * coast)
const strokeDistance = stroke * (entrySpeed + peakSpeed) / 2
const travel = strokeDistance + (peakSpeed - entrySpeed) / drag

// Integrate a smooth velocity ramp followed by exponential drag. The glide
// continues through the cycle boundary and into the next expansion.
export function forwardDistance(seconds: number) {
  const cycles = Math.floor((seconds - flatTime) / pulsePeriod)
  const elapsed = seconds - flatTime - cycles * pulsePeriod
  const start = cycles * travel
  if (elapsed < stroke) {
    const u = elapsed / stroke
    return start + elapsed * (entrySpeed + (peakSpeed - entrySpeed) * u * u * (1 - u / 2))
  }
  return start + strokeDistance - peakSpeed * Math.expm1(-drag * (elapsed - stroke)) / drag
}

// Track most of the travel, catching up during expansion so the subject
// stays framed without reversing its swimming direction during recovery.
export function trackingDistance(seconds: number) {
  const cycles = Math.floor(seconds / pulsePeriod)
  const catchUp = smooth(Math.min(1, phase(seconds) / flatTime))
  return (1 - visibleTravel) * forwardDistance(seconds)
    + visibleTravel * travel * (cycles + catchUp - 0.5)
}

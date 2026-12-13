export const pulsePeriod = 2.6

// Speed up the inward sweep and stretch the return. The phase warp vanishes
// at both extremes and has matching derivatives across the cycle boundary.
export function contraction(seconds: number) {
  const phase = 2 * Math.PI * seconds / pulsePeriod
  const stroke = phase - 0.48 * Math.sin(phase) ** 2 * Math.cos(phase)
  return 0.5 - 0.5 * Math.cos(stroke)
}

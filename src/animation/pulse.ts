export const pulsePeriod = 3.6

// Squaring the wave gives a longer relaxed phase between contractions.
export function contraction(seconds: number) {
  const wave = 0.5 - 0.5 * Math.cos(2 * Math.PI * seconds / pulsePeriod)
  return wave * wave
}

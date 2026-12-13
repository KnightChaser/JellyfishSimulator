import { deformation, thrustTime } from '../animation/pulse'

// Uniform cubic B-splines. Corresponding controls describe the same tissue.
// Mirror across the axis for a horizontal crown, extrapolate the lip tangent.
function spline(values: number[], mirror: number) {
  const last = values.length - 1
  const controls = [mirror * values[1], ...values, 2 * values[last] - values[last - 1]]
  return (u: number) => {
    const i = Math.min(Math.floor(u * last), last - 1)
    const t = u * last - i
    const s = 1 - t
    return (s ** 3 * controls[i] + (4 - 6 * t * t + 3 * t ** 3) * controls[i + 1]
      + (4 - 6 * s * s + 3 * s ** 3) * controls[i + 2] + t ** 3 * controls[i + 3]) / 6
  }
}

function profile(radius: number[], y: number[]) {
  return { radius: spline(radius, -1), y: spline(y, 1) }
}

const expanded = profile(
  [0, 0.21, 0.42, 0.61, 0.77, 0.88, 0.93, 1.05, 1.30],
  [0.75, 0.73, 0.67, 0.58, 0.47, 0.34, 0.20, 0.05, -0.10],
)
const neutral = profile(
  [0, 0.205, 0.41, 0.59, 0.74, 0.83, 0.86, 0.92, 1.07],
  [0.78, 0.76, 0.70, 0.60, 0.48, 0.35, 0.21, 0.07, -0.06],
)
const contracted = profile(
  [0, 0.20, 0.40, 0.57, 0.70, 0.77, 0.74, 0.71, 0.80],
  [0.81, 0.79, 0.73, 0.62, 0.49, 0.36, 0.22, 0.10, 0.02],
)

const peak = deformation(thrustTime)
// Quadratic through deformation -1, 0 and peak. Both halves share the
// same velocity through neutral, including during the rapid power stroke.
function coefficients(open: number, rest: number, closed: number) {
  const bend = ((closed - rest) / peak + open - rest) / (1 + peak)
  return { rest, slope: rest - open + bend, bend }
}

export function referenceRing(u: number) {
  const h = (neutral.y(0) - neutral.y(u)) / (neutral.y(0) - neutral.y(1))
  return {
    u, h, edge: u ** 9,
    radius: coefficients(expanded.radius(u), neutral.radius(u), contracted.radius(u)),
    y: coefficients(expanded.y(u), neutral.y(u), contracted.y(u)),
  }
}

export function evaluate(c: ReturnType<typeof coefficients>, d: number) {
  return c.rest + d * (c.slope + d * c.bend)
}

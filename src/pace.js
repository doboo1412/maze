// Units are metres and seconds. Longer steps keep the camera from bouncing
// twice as often when running. Full input still maps to the exact ratio.
export const WALK_SPEED = 4.3
export const paces = [
  {name:'走路', factor:1},
  {name:'快走', factor:1.5},
  {name:'跑步', factor:2},
]
export const DEFAULT_PACE = 1
export const RUN = 2
export function stride(metresPerSecond) {
  const effort = Math.max(0, Math.min(1, metresPerSecond/WALK_SPEED - 1))
  return 1.48 + effort * .78
}

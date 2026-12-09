// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Pure numbers behind the login greeting's "blueprint" overlay: the
// measurements of the sky arc (chord, sagitta, radius, half-angle) and the
// count-up curve the labels share with the orbit. No React/DOM.

import { arcAngle, pointOnArc, type SkyArc } from "@/lib/sky-arc"

const DEG = 180 / Math.PI

export type SkyMeasurements = {
  /** Horizon chord length c and its half c/2. */
  chord: number
  halfChord: number
  /** Sagitta s: chord to the top of the arc. */
  sagitta: number
  r: number
  /** Centre to chord: the right triangle's short leg (r − s). */
  rMinusS: number
  /** Half the arc's angle at the centre; 2φ is the sweep. */
  phiDeg: number
  /** The orb's angle at `progress`. */
  thetaDeg: number
  /** 0–1 along the arc (clamped), as shown in the p label. */
  progress: number
}

/** Everything the overlay labels, from the arc's own inputs. The right
 * triangle (centre, chord midpoint, chord end) gives
 * r² = (c/2)² + (r − s)², and φ = arcsin((c/2) / r). */
export function skyMeasurements(
  arc: SkyArc,
  progress: number
): SkyMeasurements {
  const chord = arc.x1 - arc.x0
  const halfChord = chord / 2
  const sagitta = arc.baseY - arc.apexY
  return {
    chord,
    halfChord,
    phiDeg: Math.asin(halfChord / arc.r) * DEG,
    progress: Math.min(1, Math.max(0, progress)),
    r: arc.r,
    rMinusS: arc.r - sagitta,
    sagitta,
    thetaDeg: arcAngle(arc, progress),
  }
}

/** An arc of radius `radius` around the sky centre, from one SVG angle to
 * another (clockwise), as a path. Used for the θ and φ angle marks. */
export function centreArcPath(
  arc: SkyArc,
  radius: number,
  fromDeg: number,
  toDeg: number
): string {
  const at = (deg: number): { x: number; y: number } =>
    pointOnArc({ ...arc, r: radius }, deg)
  const a = at(fromDeg)
  const b = at(toDeg)
  const large = toDeg - fromDeg > 180 ? 1 : 0
  return `M ${a.x} ${a.y} A ${radius} ${radius} 0 ${large} 1 ${b.x} ${b.y}`
}

/** cubic-bezier(0.33, 1, 0.68, 1): the orbit's --lg-ease-out, so a label
 * counting over the orbit's window reads in step with the orb. */
export function easeOutCubic(k: number): number {
  return 1 - (1 - k) ** 3
}

/** A count-up value `elapsed` ms into a beat that starts at `at` and runs
 * `duration` ms, eased from `from` to `to`; holds `from` before the beat and
 * `to` after it. */
export function countUp(
  from: number,
  to: number,
  elapsed: number,
  at: number,
  duration: number
): number {
  const k = Math.min(1, Math.max(0, (elapsed - at) / duration))
  return from + (to - from) * easeOutCubic(k)
}

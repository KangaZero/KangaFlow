// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Pure geometry for the login greeting's sky: where the sun or moon sits for
// a given local time, and the circular arc it rides. No React/DOM, so it is
// unit-testable. The arc is a true circle (not an ellipse) so the orb can be
// placed by a plain CSS `rotate` around the centre and always land on the
// stroke, with no per-frame path sampling.

import { DAY_PART_START, dayPart } from "@/lib/login-lock"

export type CelestialBody = "sun" | "moon"

export type SkyPosition = {
  body: CelestialBody
  /** 0 = rising on the left horizon, 1 = setting on the right. */
  progress: number
}

const HOURS_PER_DAY = 24
// The sun is up from the start of "morning" to the start of "evening"; the
// moon has the rest of the day. Same boundaries as dayPart().
const SUNRISE = DAY_PART_START.morning
const SUNSET = DAY_PART_START.evening
const DAY_HOURS = SUNSET - SUNRISE
const NIGHT_HOURS = HOURS_PER_DAY - DAY_HOURS

/** Sun or moon, and how far along its arc, for fractional local hours
 * (14.5 = 14:30). Values outside 0–24 wrap. */
export function skyPosition(hours: number): SkyPosition {
  const h = ((hours % HOURS_PER_DAY) + HOURS_PER_DAY) % HOURS_PER_DAY
  if (dayPart(Math.floor(h)) !== "evening") {
    return { body: "sun", progress: (h - SUNRISE) / DAY_HOURS }
  }
  const sinceSunset = (h - SUNSET + HOURS_PER_DAY) % HOURS_PER_DAY
  return { body: "moon", progress: sinceSunset / NIGHT_HOURS }
}

export type SkyArc = {
  /** The inputs: chord ends on the horizon line and the top of the arc. */
  x0: number
  x1: number
  baseY: number
  apexY: number
  /** Circle centre and radius, in viewBox units. */
  cx: number
  cy: number
  r: number
  /** SVG angle (clockwise from +x, y down) of the left horizon point. */
  startDeg: number
  /** Clockwise sweep from the left horizon point to the right one. */
  sweepDeg: number
  /** The arc as an SVG path, left to right. */
  path: string
}

const DEG = 180 / Math.PI

/** The circle through (x0, baseY), (x1, baseY) with its top at apexY. */
export function circularArc(
  x0: number,
  x1: number,
  baseY: number,
  apexY: number
): SkyArc {
  const halfChord = (x1 - x0) / 2
  const sagitta = baseY - apexY
  const r = (halfChord ** 2 + sagitta ** 2) / (2 * sagitta)
  const cx = (x0 + x1) / 2
  const cy = apexY + r
  const startDeg = (Math.atan2(baseY - cy, x0 - cx) * DEG + 360) % 360
  // Symmetric about the apex, which sits at 270deg (straight up).
  const sweepDeg = 2 * (270 - startDeg)
  return {
    apexY,
    baseY,
    cx,
    cy,
    path: `M ${x0} ${baseY} A ${r} ${r} 0 0 1 ${x1} ${baseY}`,
    r,
    startDeg,
    sweepDeg,
    x0,
    x1,
  }
}

/** The greeting's viewBox and arc, shared by the SVG and the tests. */
export const SKY_VIEWBOX = { height: 562, width: 1000 } as const
export const SKY_ARC = circularArc(60, 940, 470, 90)

/** Rotation (deg) that puts the orb `progress` (0–1, clamped) along the arc. */
export function arcAngle(arc: SkyArc, progress: number): number {
  const p = Math.min(1, Math.max(0, progress))
  return arc.startDeg + p * arc.sweepDeg
}

/** The point on the arc's circle at an SVG angle. */
export function pointOnArc(arc: SkyArc, deg: number): { x: number; y: number } {
  const rad = deg / DEG
  return {
    x: arc.cx + arc.r * Math.cos(rad),
    y: arc.cy + arc.r * Math.sin(rad),
  }
}

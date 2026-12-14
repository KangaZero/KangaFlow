// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The site's motion model in one place. The Animations setting is "system"
// (follow the OS), "on" or "off"; "on" and "off" override the OS. Motion's own
// useReducedMotion only reads the OS, so callers pass its answer in here.

import type { AnimationPref } from "@/lib/globalStates"

/** Whether motion is off for this preference and OS setting (`null` = unknown, treated as "no preference"). */
export function isReducedMotion(
  animationPref: AnimationPref,
  osPrefersReduced: boolean | null
): boolean {
  if (animationPref === "on") return false
  if (animationPref === "off") return true
  return osPrefersReduced === true
}

/**
 * The value for `<html data-animations>`: "off" when motion is resolved off,
 * "on" when the user forces it on (so CSS can let it beat the OS setting),
 * `null` (no attribute) when following an OS that allows motion. Before
 * hydration there is no attribute at all, and globals.css then honours the OS.
 */
export function animationsAttribute(
  animationPref: AnimationPref,
  osPrefersReduced: boolean
): "on" | "off" | null {
  if (isReducedMotion(animationPref, osPrefersReduced)) return "off"
  return animationPref === "on" ? "on" : null
}

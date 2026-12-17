// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The board switch as two physical halves: the old pair splits apart and drops
// off the desk, then the new pair lands together with the slab overshoot.
// Both halves always move at the same pace (no stagger). Only `opacity` and
// the individual `translate` property animate: each half's drag offset is
// Motion's `transform`, and `translate` composes with it instead of
// replacing it. Reduced motion is a short crossfade, nothing moves.

import type { Half } from "@/lib/keyboards/shared"

export const BOARD_SWITCH = {
  /** How far a half travels on the way out (scaled per axis) and in. */
  distancePx: 36,
  enterMs: 500,
  /** Ease-in: the halves accelerate off the desk. */
  exitEasing: "cubic-bezier(0.55, 0, 1, 0.45)",
  exitMs: 200,
  /** Swap anyway if an exit never settles (tab hidden, element detached). */
  failsafeMs: 600,
  reducedEnterMs: 160,
  reducedExitMs: 120,
} as const

export type SwitchStage = "exit" | "enter"

export type SwitchStep = {
  keyframes: Keyframe[]
  options: KeyframeAnimationOptions
}

type StepOptions = {
  reduced: boolean
  /** The landing curve, resolved from the `--ease-slam` token by the caller. */
  enterEasing: string
}

const OUTWARD = { L: -1, R: 1 } as const satisfies Record<Half, number>

/** Keyframes + timing for one half at one stage of the switch. */
export function boardSwitchStep(
  stage: SwitchStage,
  half: Half,
  { reduced, enterEasing }: StepOptions
): SwitchStep {
  const { distancePx: d } = BOARD_SWITCH
  if (reduced) {
    return stage === "exit"
      ? {
          keyframes: [{ opacity: 1 }, { opacity: 0 }],
          // Held at 0 until the new board replaces it.
          options: {
            duration: BOARD_SWITCH.reducedExitMs,
            easing: "linear",
            fill: "forwards",
          },
        }
      : {
          keyframes: [{ opacity: 0 }, { opacity: 1 }],
          options: { duration: BOARD_SWITCH.reducedEnterMs, easing: "linear" },
        }
  }
  if (stage === "exit") {
    return {
      keyframes: [
        { opacity: 1, translate: "0 0" },
        {
          opacity: 0,
          translate: `${OUTWARD[half] * d * 1.1}px ${d * 0.45}px`,
        },
      ],
      options: {
        duration: BOARD_SWITCH.exitMs,
        easing: BOARD_SWITCH.exitEasing,
        fill: "forwards",
      },
    }
  }
  return {
    keyframes: [
      { opacity: 0, translate: `0 ${d}px` },
      { opacity: 1, translate: "0 0" },
    ],
    options: { duration: BOARD_SWITCH.enterMs, easing: enterEasing },
  }
}

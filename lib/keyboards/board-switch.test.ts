import { describe, expect, it } from "vitest"

import { BOARD_SWITCH, boardSwitchStep } from "@/lib/keyboards/board-switch"
import { HALVES } from "@/lib/keyboards/shared"

const EASE = "cubic-bezier(0.3, 1.6, 0.5, 1)"
const motion = { enterEasing: EASE, reduced: false }
const reduced = { enterEasing: EASE, reduced: true }

describe("boardSwitchStep", () => {
  it("moves both halves at the same pace (no stagger)", () => {
    for (const stage of ["exit", "enter"] as const) {
      const [left, right] = HALVES.map(
        (half) => boardSwitchStep(stage, half, motion).options
      )
      expect(left).toEqual(right)
      expect(left?.delay).toBeUndefined()
    }
  })

  it("splits the halves apart on exit, mirrored", () => {
    const end = (half: "L" | "R") =>
      boardSwitchStep("exit", half, motion).keyframes.at(-1)
    expect(end("L")).toEqual({ opacity: 0, translate: "-39.6px 16.2px" })
    expect(end("R")).toEqual({ opacity: 0, translate: "39.6px 16.2px" })
  })

  it("lands both halves from below on the given curve", () => {
    for (const half of HALVES) {
      const step = boardSwitchStep("enter", half, motion)
      expect(step.keyframes[0]).toEqual({ opacity: 0, translate: "0 36px" })
      expect(step.keyframes.at(-1)).toEqual({ opacity: 1, translate: "0 0" })
      expect(step.options).toEqual({
        duration: BOARD_SWITCH.enterMs,
        easing: EASE,
      })
    }
  })

  it("holds the exit's end state until the new board replaces it", () => {
    expect(boardSwitchStep("exit", "L", motion).options.fill).toBe("forwards")
    expect(boardSwitchStep("exit", "L", reduced).options.fill).toBe("forwards")
  })

  it("only crossfades when motion is reduced", () => {
    for (const stage of ["exit", "enter"] as const) {
      const { keyframes } = boardSwitchStep(stage, "R", reduced)
      expect(keyframes.every((frame) => !("translate" in frame))).toBe(true)
    }
    expect(boardSwitchStep("exit", "R", reduced).options.duration).toBe(
      BOARD_SWITCH.reducedExitMs
    )
    expect(boardSwitchStep("enter", "R", reduced).options.duration).toBe(
      BOARD_SWITCH.reducedEnterMs
    )
  })
})

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import { INTRO_EXIT_TRANSITION, onIntroExit } from "@/lib/intro/transition"

describe("onIntroExit()", () => {
  it("animates under the intro-exit type only", () => {
    expect(onIntroExit("intro-morph")).toEqual({
      default: "none",
      [INTRO_EXIT_TRANSITION]: "intro-morph",
    })
  })

  it("keys the class by the exported type, so CSS and React agree", () => {
    expect(Object.keys(onIntroExit("intro-morph"))).toContain("intro-exit")
  })
})

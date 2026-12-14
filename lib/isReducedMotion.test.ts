// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import { animationsAttribute, isReducedMotion } from "@/lib/isReducedMotion"

describe("isReducedMotion()", () => {
  it.each([
    ["system", false, false],
    ["system", true, true],
    ["system", null, false],
    ["on", true, false],
    ["on", false, false],
    ["off", false, true],
    ["off", null, true],
  ] as const)("pref %s, OS reduce %s → %s", (pref, os, expected) => {
    expect(isReducedMotion(pref, os)).toBe(expected)
  })
})

describe("animationsAttribute()", () => {
  it.each([
    ["system", false, null],
    ["system", true, "off"],
    ["on", true, "on"],
    ["on", false, "on"],
    ["off", false, "off"],
    ["off", true, "off"],
  ] as const)("pref %s, OS reduce %s → %s", (pref, os, expected) => {
    expect(animationsAttribute(pref, os)).toBe(expected)
  })
})

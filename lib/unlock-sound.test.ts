// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it, vi } from "vitest"

import { RARITIES } from "@/lib/achievements"
import {
  playUnlockSound,
  unlockCapsulePlan,
  unlockSoundPlan,
} from "@/lib/unlock-sound"

const kinds = (rarity: (typeof RARITIES)[number], reduced = false) =>
  unlockSoundPlan(rarity, reduced).map((e) => e.kind)

describe("unlockSoundPlan", () => {
  it("layers grow with rarity", () => {
    expect(kinds("common")).not.toContain("boom")
    expect(kinds("rare")).toContain("boom")
    const tones = (r: (typeof RARITIES)[number]) =>
      kinds(r).filter((k) => k === "tone").length
    expect(tones("mythic")).toBeGreaterThan(tones("legendary"))
    expect(tones("legendary")).toBeGreaterThan(tones("common"))
    expect(kinds("legendary").filter((k) => k === "crack")).toHaveLength(2) // double crack
  })

  it("plays riser → crack/pop → chime in timeline order", () => {
    const plan = unlockSoundPlan("rare", false)
    const at = (kind: string) =>
      plan.find((e) => e.kind === kind)?.at ?? Number.NaN
    expect(at("riser")).toBeLessThan(at("crack"))
    expect(at("crack")).toBeLessThanOrEqual(at("tone"))
  })

  it("keeps every level gentle", () => {
    for (const r of RARITIES)
      for (const e of unlockSoundPlan(r, false))
        expect(e.gain).toBeLessThanOrEqual(0.25)
  })

  it("under reduced motion keeps only the chime, starting immediately", () => {
    const plan = unlockSoundPlan("mythic", true)
    expect(
      plan.some(
        (e) => e.kind === "riser" || e.kind === "crack" || e.kind === "pop"
      )
    ).toBe(false)
    expect(Math.min(...plan.map((e) => e.at))).toBe(0)
  })
})

describe("unlockCapsulePlan / playUnlockSound", () => {
  it("keeps only the capsule layers, in the full plan's order", () => {
    const capsule = unlockCapsulePlan("legendary", false)
    expect(capsule.map((e) => e.kind)).toEqual(
      unlockSoundPlan("legendary", false)
        .map((e) => e.kind)
        .filter((k) => k === "riser" || k === "crack" || k === "pop")
    )
    expect(unlockCapsulePlan("mythic", true)).toEqual([])
  })

  it("creates nothing (not even a context) when sound is off", () => {
    const getAudio = vi.fn((): AudioContext | null => null)
    expect(
      playUnlockSound({
        enabled: false,
        getAudio,
        rarity: "mythic",
        reduced: false,
      })
    ).toBe(false)
    expect(getAudio).not.toHaveBeenCalled()
  })

  it("degrades to silence when Web Audio is unavailable", () => {
    expect(
      playUnlockSound({
        enabled: true,
        getAudio: () => null,
        rarity: "rare",
        reduced: false,
      })
    ).toBe(false)
  })
})

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { afterEach, describe, expect, it, vi } from "vitest"

import {
  ANIMATION_STORAGE_KEY,
  ANIMATIONS_BOOT_SCRIPT,
  applyAnimationsAttribute,
} from "@/lib/animations-boot"
import { ANIMATION_PREFS, type AnimationPref } from "@/lib/globalStates"
import { animationsAttribute } from "@/lib/isReducedMotion"

function stubOsReduce(matches: boolean): void {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches, media: query }))
}

function attribute(): string | null {
  return document.documentElement.dataset.animations ?? null
}

/** The provider's reading of a stored value: unknown → "system". */
function asPref(stored: string | null): AnimationPref {
  return ANIMATION_PREFS.find((pref) => pref === stored) ?? "system"
}

const STORED = [null, "system", "on", "off", "garbage"] as const
const CASES = STORED.flatMap((stored) =>
  [false, true].map((osReduce) => [stored, osReduce] as const)
)

afterEach(() => {
  vi.unstubAllGlobals()
  delete document.documentElement.dataset.animations
  localStorage.clear()
})

describe("applyAnimationsAttribute()", () => {
  it.each(CASES)(
    "stored %s, OS reduce %s → same as animationsAttribute",
    (stored, osReduce) => {
      if (stored !== null) localStorage.setItem(ANIMATION_STORAGE_KEY, stored)
      stubOsReduce(osReduce)
      applyAnimationsAttribute(ANIMATION_STORAGE_KEY)
      expect(attribute()).toBe(animationsAttribute(asPref(stored), osReduce))
    }
  )

  it("leaves the attribute alone when storage throws", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked")
      },
    })
    stubOsReduce(true)
    expect(() => applyAnimationsAttribute(ANIMATION_STORAGE_KEY)).not.toThrow()
    expect(attribute()).toBeNull()
  })
})

describe("ANIMATIONS_BOOT_SCRIPT", () => {
  it("runs standalone (self-contained) with the storage key baked in", () => {
    localStorage.setItem(ANIMATION_STORAGE_KEY, "off")
    stubOsReduce(false)
    new Function(ANIMATIONS_BOOT_SCRIPT)()
    expect(attribute()).toBe("off")
  })
})

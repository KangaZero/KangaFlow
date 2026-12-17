// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import {
  clampVolume,
  combinedVolume,
  DEFAULT_MASTER_VOLUME,
  DEFAULT_PIANO_VOLUME,
  parseVolume,
  stepVolume,
  VOLUME_LOUD,
  VOLUME_MAX,
  VOLUME_STEP,
  volumeGain,
  volumeIcon,
} from "@/lib/volume"

describe("clampVolume", () => {
  it("rounds into 0–100", () => {
    expect(clampVolume(42.6)).toBe(43)
    expect(clampVolume(-5)).toBe(0)
    expect(clampVolume(140)).toBe(VOLUME_MAX)
  })

  it("treats non-finite values as silence", () => {
    expect(clampVolume(Number.NaN)).toBe(0)
    expect(clampVolume(Number.POSITIVE_INFINITY)).toBe(0)
  })
})

describe("stepVolume", () => {
  it("moves one step and stays in range", () => {
    expect(stepVolume(50, 1)).toBe(50 + VOLUME_STEP)
    expect(stepVolume(50, -1)).toBe(50 - VOLUME_STEP)
    expect(stepVolume(98, 1)).toBe(VOLUME_MAX)
    expect(stepVolume(2, -1)).toBe(0)
  })

  it("takes a custom step", () => {
    expect(stepVolume(50, 1, 10)).toBe(60)
  })
})

describe("volumeGain", () => {
  it("is silent at 0 and full at 100", () => {
    expect(volumeGain(clampVolume(0))).toBe(0)
    expect(volumeGain(clampVolume(VOLUME_MAX))).toBe(1)
  })

  it("follows a squared curve, so half the slider is a quarter of the gain", () => {
    expect(volumeGain(clampVolume(50))).toBeCloseTo(0.25)
  })

  it("keeps the piano's old default loudness (step 2 = gain 0.7)", () => {
    expect(volumeGain(DEFAULT_PIANO_VOLUME)).toBeCloseTo(0.7, 1)
  })

  it("only takes a clamped Volume (checked by tsc)", () => {
    // @ts-expect-error a bare number (here the piano's old preset index) is not a Volume
    expect(volumeGain(2)).toBeCloseTo(0.0004)
    expect(volumeGain(clampVolume(200))).toBe(1)
  })
})

describe("combinedVolume", () => {
  it("scales the inner level by the outer one", () => {
    expect(combinedVolume(clampVolume(50), clampVolume(80))).toBe(40)
    expect(combinedVolume(DEFAULT_MASTER_VOLUME, clampVolume(67))).toBe(67)
    expect(combinedVolume(clampVolume(0), clampVolume(100))).toBe(0)
  })

  it("rounds to a whole Volume", () => {
    expect(combinedVolume(clampVolume(95), DEFAULT_PIANO_VOLUME)).toBe(81)
  })
})

describe("volumeIcon", () => {
  it("crosses out silence and mute", () => {
    expect(volumeIcon(0)).toBe("off")
    expect(volumeIcon(80, true)).toBe("off")
  })

  it("switches to two waves at the loud threshold", () => {
    expect(volumeIcon(VOLUME_LOUD - 1)).toBe("low")
    expect(volumeIcon(VOLUME_LOUD)).toBe("high")
  })
})

describe("parseVolume", () => {
  it("reads a stored number", () => {
    expect(parseVolume("35", DEFAULT_MASTER_VOLUME)).toBe(35)
    expect(parseVolume("101", DEFAULT_PIANO_VOLUME)).toBe(VOLUME_MAX)
  })

  it("falls back on missing or junk values", () => {
    expect(parseVolume(null, DEFAULT_PIANO_VOLUME)).toBe(85)
    expect(parseVolume("", DEFAULT_PIANO_VOLUME)).toBe(85)
    expect(parseVolume("loud", DEFAULT_PIANO_VOLUME)).toBe(85)
  })
})

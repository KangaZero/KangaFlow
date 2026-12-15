// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import { bandBins, bandLevel, liftLevel } from "@/lib/intro/levels"

describe("bandBins()", () => {
  it("covers the band with whole bins", () => {
    // 48 kHz / 512-point FFT = 93.75 Hz per bin.
    expect(bandBins([400, 800], 93.75)).toEqual([4, 9])
  })

  it("is at least one bin wide", () => {
    expect(bandBins([60, 61], 93.75)).toEqual([0, 1])
  })
})

describe("bandLevel()", () => {
  it("averages the bins in range as 0–1", () => {
    const data = Uint8Array.from([255, 0, 255, 0])
    expect(bandLevel(data, [0, 4], 1)).toBe(0.5)
  })

  it("applies the gain and caps at 1", () => {
    const data = Uint8Array.from([255, 0])
    expect(bandLevel(data, [0, 2], 1.6)).toBeCloseTo(0.8)
    expect(bandLevel(data, [0, 2], 4)).toBe(1)
  })

  it("counts bins past the data as silence", () => {
    expect(bandLevel(Uint8Array.from([255]), [0, 2], 1)).toBe(0.5)
  })
})

describe("liftLevel()", () => {
  it("keeps silence at the rest height", () => {
    expect(liftLevel(0, 0.25)).toBe(0.25)
    expect(liftLevel(1, 0.25)).toBe(1)
    expect(liftLevel(0.5, 0.25)).toBe(0.625)
  })
})

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import { pointOnArc, SKY_ARC } from "@/lib/sky-arc"
import {
  centreArcPath,
  countUp,
  easeOutCubic,
  skyMeasurements,
} from "@/lib/sky-math"

describe("skyMeasurements", () => {
  const m = skyMeasurements(SKY_ARC, 0.5)

  it("reads the chord and sagitta off the arc's inputs", () => {
    expect(m.chord).toBe(880)
    expect(m.halfChord).toBe(440)
    expect(m.sagitta).toBe(380)
  })

  it("satisfies Pythagoras on the centre / midpoint / chord-end triangle", () => {
    expect(m.r ** 2).toBeCloseTo(m.halfChord ** 2 + m.rMinusS ** 2, 9)
  })

  it("has 2φ equal to the arc's sweep (two independent formulas)", () => {
    expect(2 * m.phiDeg).toBeCloseTo(SKY_ARC.sweepDeg, 9)
  })

  it("puts θ at the apex halfway and clamps progress", () => {
    expect(m.thetaDeg).toBeCloseTo(270)
    expect(skyMeasurements(SKY_ARC, 3).progress).toBe(1)
  })
})

describe("centreArcPath", () => {
  it("starts and ends on the given radius around the centre", () => {
    const d = centreArcPath(SKY_ARC, 46, 270, 300)
    const a = pointOnArc({ ...SKY_ARC, r: 46 }, 270)
    expect(d.startsWith(`M ${a.x} ${a.y} A 46 46 0 0 1 `)).toBe(true)
  })

  it("flags the large arc past 180°", () => {
    expect(centreArcPath(SKY_ARC, 10, 0, 200)).toContain(" 0 1 1 ")
  })
})

describe("countUp", () => {
  it("is 0 before the beat, eased during it and the target after", () => {
    expect(countUp(0, 100, 50, 100, 400)).toBe(0)
    expect(countUp(0, 100, 300, 100, 400)).toBeCloseTo(100 * easeOutCubic(0.5))
    expect(countUp(0, 100, 900, 100, 400)).toBe(100)
  })

  it("counts from a start value (θ rises from the horizon angle)", () => {
    expect(countUp(188, 196, 0, 0, 1000)).toBe(188)
    expect(countUp(188, 196, 1000, 0, 1000)).toBe(196)
  })

  it("eases out (ahead of linear at the midpoint)", () => {
    expect(easeOutCubic(0.5)).toBe(0.875)
  })
})

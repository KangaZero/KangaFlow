// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import {
  arcAngle,
  circularArc,
  pointOnArc,
  SKY_ARC,
  skyPosition,
} from "@/lib/sky-arc"

describe("skyPosition", () => {
  it("runs the sun from 05:00 (left) to 17:00 (right)", () => {
    expect(skyPosition(5)).toEqual({ body: "sun", progress: 0 })
    expect(skyPosition(11)).toEqual({ body: "sun", progress: 0.5 })
    expect(skyPosition(16.5).progress).toBeCloseTo(11.5 / 12)
  })

  it("hands over to the moon at 17:00 and back to the sun at 05:00", () => {
    expect(skyPosition(17)).toEqual({ body: "moon", progress: 0 })
    expect(skyPosition(23)).toEqual({ body: "moon", progress: 0.5 })
    expect(skyPosition(4.75).body).toBe("moon")
    expect(skyPosition(4.75).progress).toBeCloseTo(11.75 / 12)
  })

  it("wraps hours outside 0–24", () => {
    expect(skyPosition(29)).toEqual(skyPosition(5))
    expect(skyPosition(-1)).toEqual(skyPosition(23))
  })
})

describe("circularArc", () => {
  const close = (a: { x: number; y: number }, x: number, y: number): void => {
    expect(a.x).toBeCloseTo(x, 9)
    expect(a.y).toBeCloseTo(y, 9)
  }

  it("passes through both horizon points and the apex", () => {
    const arc = circularArc(60, 940, 470, 90)
    close(pointOnArc(arc, arc.startDeg), 60, 470)
    close(pointOnArc(arc, arc.startDeg + arc.sweepDeg), 940, 470)
    close(pointOnArc(arc, arc.startDeg + arc.sweepDeg / 2), 500, 90)
  })

  it("draws the path left to right with the same radius", () => {
    expect(SKY_ARC.path).toBe(
      `M 60 470 A ${SKY_ARC.r} ${SKY_ARC.r} 0 0 1 940 470`
    )
  })
})

describe("arcAngle", () => {
  it("maps progress onto the sweep and clamps to the horizon", () => {
    expect(arcAngle(SKY_ARC, 0)).toBe(SKY_ARC.startDeg)
    expect(arcAngle(SKY_ARC, 0.5)).toBeCloseTo(270)
    expect(arcAngle(SKY_ARC, 2)).toBe(SKY_ARC.startDeg + SKY_ARC.sweepDeg)
    expect(arcAngle(SKY_ARC, -1)).toBe(SKY_ARC.startDeg)
  })
})

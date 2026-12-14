// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import {
  bagAfterOpener,
  bubbleSide,
  isNudgeEligible,
  isOverTrash,
  NUDGE_LINE_COUNT,
  type NudgeLine,
  nextLine,
  openerFor,
  parseNekoPosition,
  quadrantOf,
  roundNekoPosition,
  shuffledPool,
  toNekoPosition,
} from "@/lib/environment-nudge"
import { translations } from "@/lib/i18n"

/** Deterministic [0, 1) sequence (mulberry32), so shuffles are repeatable. */
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state += 0x6d_2b_79_f5
    let mixed = Math.imul(state ^ (state >>> 15), state | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296
  }
}

const eligible = {
  dismissedThisSession: false,
  introComplete: true,
  onHome: true,
  visited: false,
}

describe("isNudgeEligible()", () => {
  it("shows on home after the intro, until visited or dismissed", () => {
    expect(isNudgeEligible(eligible)).toBe(true)
  })

  it.each([
    ["off home", { onHome: false }],
    ["intro still open", { introComplete: false }],
    ["Environment page visited", { visited: true }],
    ["dismissed this session", { dismissedThisSession: true }],
  ])("stays hidden when %s", (_, override) => {
    expect(isNudgeEligible({ ...eligible, ...override })).toBe(false)
  })
})

describe("openerFor()", () => {
  it("teases on a first sighting and says hello again after", () => {
    expect(openerFor(false)).toBe(0)
    expect(openerFor(true)).toBe("welcomeBack")
  })
})

describe("shuffledPool()", () => {
  it("holds every line exactly once", () => {
    const pool = shuffledPool(null, seeded(1))
    expect(pool).toHaveLength(NUDGE_LINE_COUNT)
    expect([...pool].sort((a, b) => a - b)).toEqual(
      Array.from({ length: NUDGE_LINE_COUNT }, (_, index) => index)
    )
  })

  it("never starts with the line that was just shown", () => {
    for (let seed = 0; seed < 200; seed++) {
      const last = seed % NUDGE_LINE_COUNT
      expect(shuffledPool(last, seeded(seed))[0]).not.toBe(last)
    }
  })
})

describe("nextLine()", () => {
  it("draws the whole pool before repeating, never twice in a row", () => {
    const random = seeded(7)
    let bag: readonly number[] = []
    let last: NudgeLine | null = null
    const shown: number[] = []
    for (let draw = 0; draw < NUDGE_LINE_COUNT * 5; draw++) {
      const next = nextLine(bag, last, random)
      expect(next.line).not.toBe(last)
      shown.push(next.line)
      bag = next.bag
      last = next.line
    }
    for (let round = 0; round < 5; round++) {
      const slice = shown.slice(
        round * NUDGE_LINE_COUNT,
        (round + 1) * NUDGE_LINE_COUNT
      )
      expect(new Set(slice).size).toBe(NUDGE_LINE_COUNT)
    }
  })

  it("takes from the current bag before refilling", () => {
    expect(nextLine([4, 2], 9, seeded(1))).toEqual({ bag: [2], line: 4 })
  })
})

describe("bagAfterOpener()", () => {
  it("leaves the opener out of the first round", () => {
    const bag = bagAfterOpener(0, seeded(3))
    expect(bag).toHaveLength(NUDGE_LINE_COUNT - 1)
    expect(bag).not.toContain(0)
  })

  it("keeps the full pool after a one-off opener", () => {
    expect(bagAfterOpener("welcomeBack", seeded(3))).toHaveLength(
      NUDGE_LINE_COUNT
    )
  })
})

describe("isOverTrash()", () => {
  const bin = { bottom: 200, left: 100, right: 164, top: 136 }

  it("counts a point inside the bin, or within the slop", () => {
    expect(isOverTrash({ x: 130, y: 170 }, bin, 24)).toBe(true)
    expect(isOverTrash({ x: 80, y: 120 }, bin, 24)).toBe(true)
  })

  it("misses outside the slop", () => {
    expect(isOverTrash({ x: 75, y: 170 }, bin, 24)).toBe(false)
    expect(isOverTrash({ x: 130, y: 225 }, bin, 24)).toBe(false)
  })
})

describe("parseNekoPosition()", () => {
  it("accepts two finite numbers", () => {
    expect(parseNekoPosition({ x: 0.25, y: 0.8 })).toEqual({ x: 0.25, y: 0.8 })
  })

  it("clamps an off-screen spot back on screen", () => {
    expect(parseNekoPosition({ x: -2, y: 7 })).toEqual({ x: 0, y: 1 })
  })

  it.each([
    ["null", null],
    ["a string", "0.5,0.5"],
    ["an array", [0.5, 0.5]],
    ["a missing axis", { x: 0.5 }],
    ["a string axis", { x: "0.5", y: 0.5 }],
    ["NaN", { x: Number.NaN, y: 0.5 }],
    ["Infinity", { x: 0.5, y: Number.POSITIVE_INFINITY }],
  ])("rejects %s", (_, raw) => {
    expect(parseNekoPosition(raw)).toBeNull()
  })
})

describe("roundNekoPosition()", () => {
  it("keeps four decimals", () => {
    expect(roundNekoPosition({ x: 0.123_456, y: 0.987_654 })).toEqual({
      x: 0.1235,
      y: 0.9877,
    })
  })
})

describe("toNekoPosition()", () => {
  it("turns a viewport point into clamped fractions", () => {
    const viewport = { height: 800, width: 1000 }
    expect(toNekoPosition({ x: 250, y: 600 }, viewport)).toEqual({
      x: 0.25,
      y: 0.75,
    })
    expect(toNekoPosition({ x: 1200, y: -5 }, viewport)).toEqual({
      x: 1,
      y: 0,
    })
  })
})

describe("bubbleSide()", () => {
  it("opens the bubble toward the middle of the screen", () => {
    expect(bubbleSide({ x: 0.9, y: 0.9 })).toEqual({
      below: false,
      left: false,
    })
    expect(bubbleSide({ x: 0.1, y: 0.1 })).toEqual({ below: true, left: true })
    expect(bubbleSide({ x: 0.5, y: 0.45 })).toEqual({
      below: false,
      left: false,
    })
  })
})

describe("quadrantOf()", () => {
  it.each([
    [{ x: 0.2, y: 0.2 }, "topLeft"],
    [{ x: 0.8, y: 0.2 }, "topRight"],
    [{ x: 0.2, y: 0.8 }, "bottomLeft"],
    [{ x: 0.5, y: 0.5 }, "bottomRight"],
  ] as const)("names %o %s", (position, quadrant) => {
    expect(quadrantOf(position)).toBe(quadrant)
  })
})

describe("environmentNudge dictionaries", () => {
  it("have the full line pool in every locale", () => {
    // `Widen` turns tuples into arrays, so the type check cannot catch a
    // missing line: a JA list one short would silently fall back to EN.
    for (const dictionary of Object.values(translations)) {
      expect(dictionary.environmentNudge.lines).toHaveLength(NUDGE_LINE_COUNT)
    }
  })
})

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import {
  actionOf,
  capsOf,
  charNameOf,
  doubleTapOf,
  holdOf,
  isBoardId,
  isCharToken,
  isInertBinding,
  isLayerId,
  shiftOf,
  tapOf,
} from "@/lib/keyboards/shared"

describe("key actions", () => {
  it("types each token as a discriminated action", () => {
    expect(actionOf("q")).toEqual({ char: "q", kind: "char" })
    expect(actionOf("Bksp")).toEqual({ key: "Bksp", kind: "named" })
    expect(actionOf("Ctrl")).toEqual({ kind: "mod", mod: "Ctrl" })
    expect(actionOf("Adjust")).toEqual({ kind: "layer", layer: "adjust" })
    expect(actionOf("MsUp")).toEqual({ kind: "inert", token: "MsUp" })
    expect(actionOf("F5")).toEqual({ kind: "inert", token: "F5" })
    expect(actionOf("None")).toEqual({ kind: "none" })
  })

  it("maps the Torabo layer keys to their layers", () => {
    expect(actionOf("Move")).toEqual({ kind: "layer", layer: "move" })
    expect(actionOf("Sym")).toEqual({ kind: "layer", layer: "symbols" })
    expect(actionOf("Num")).toEqual({ kind: "layer", layer: "numbers" })
  })

  it("shows IME, Bluetooth and scroll keys without acting", () => {
    const tokens = ["Lang1", "Lang2", "Int4", "Bt0", "BtClr", "Scroll"] as const
    for (const token of tokens) {
      expect(actionOf(token)).toEqual({ kind: "inert", token })
    }
  })

  it("flags inert bindings (no tap or hold can act)", () => {
    expect(isInertBinding("RgbTog")).toBe(true)
    expect(isInertBinding("None")).toBe(true)
    expect(isInertBinding("Gui")).toBe(true)
    expect(isInertBinding({ hold: "Esc", tap: "q" })).toBe(false)
    // An inert tap with an acting hold still acts (Torabo's かな / Ctrl).
    expect(isInertBinding({ hold: "Ctrl", tap: "Lang1" })).toBe(false)
    expect(isInertBinding("Shift")).toBe(false)
  })
})

describe("bindings", () => {
  const holdTap = { hold: "Ctrl", tap: "a" } as const
  const tapDance = { doubleTap: "Enter", tap: "Move" } as const

  it("reads tap, hold and double tap from each binding shape", () => {
    expect([tapOf("q"), holdOf("q"), doubleTapOf("q")]).toEqual([
      "q",
      null,
      null,
    ])
    expect([tapOf(holdTap), holdOf(holdTap), doubleTapOf(holdTap)]).toEqual([
      "a",
      "Ctrl",
      null,
    ])
    expect([tapOf(tapDance), holdOf(tapDance), doubleTapOf(tapDance)]).toEqual([
      "Move",
      null,
      "Enter",
    ])
  })
})

describe("characters", () => {
  it("shifts letters and US symbols; caps only touches letters", () => {
    expect(shiftOf("a")).toBe("A")
    expect(shiftOf(";")).toBe(":")
    expect(shiftOf("1")).toBe("!")
    expect(shiftOf("!")).toBe("!")
    expect(capsOf("a")).toBe("A")
    expect(capsOf(";")).toBe(";")
  })

  it("names punctuation for screen readers", () => {
    expect(charNameOf(";")).toBe("semicolon")
    expect(charNameOf("q")).toBeNull()
  })

  it("tells characters from everything else", () => {
    expect(isCharToken("q")).toBe(true)
    expect(isCharToken("Bksp")).toBe(false)
    expect(isCharToken("F5")).toBe(false)
    expect(isCharToken("None")).toBe(false)
    expect(isCharToken("MsUp")).toBe(false)
  })
})

describe("guards", () => {
  it("accepts only known board ids (including prototype names)", () => {
    expect(isBoardId("torabo-tsuki")).toBe(true)
    expect(isBoardId("corne")).toBe(true)
    expect(isBoardId("planck")).toBe(false)
    expect(isBoardId("toString")).toBe(false)
    expect(isBoardId(42)).toBe(false)
  })

  it("accepts only known layer ids", () => {
    expect(isLayerId("move")).toBe(true)
    expect(isLayerId("launch")).toBe(false)
    expect(isLayerId(null)).toBe(false)
  })
})

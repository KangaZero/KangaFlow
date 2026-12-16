// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import { BOARDS } from "@/lib/keyboards"
import {
  CORNE_LAYERS,
  type CorneKeyId,
  resolveCorneLayer,
} from "@/lib/keyboards/corne"
import {
  type Binding,
  holdOf,
  type LayerId,
  tapOf,
} from "@/lib/keyboards/shared"

const corne = BOARDS.corne

const mustKey = (id: CorneKeyId) => {
  const key = corne.keyById(id)
  if (key === undefined) throw new Error(`missing key ${id}`)
  return key
}

const at = (layer: LayerId, id: CorneKeyId): Binding =>
  corne.bindingAt(layer, mustKey(id).id)

// A row in screen order, hold-taps written "tap/hold".
const row = (layer: LayerId, half: "L" | "R", r: 0 | 1 | 2): string =>
  ([0, 1, 2, 3, 4, 5] as const)
    .map((c) => {
      const binding = at(layer, `${half}-${r}-${c}`)
      const hold = holdOf(binding)
      return hold === null ? tapOf(binding) : `${tapOf(binding)}/${hold}`
    })
    .join(" ")

describe("resolveCorneLayer (tri-layer)", () => {
  it("is base with nothing held or locked", () => {
    expect(resolveCorneLayer([], null)).toBe("base")
  })
  it("follows a held or locked layer key", () => {
    expect(resolveCorneLayer(["lower"], null)).toBe("lower")
    expect(resolveCorneLayer([], "raise")).toBe("raise")
  })
  it("is adjust with Lower + Raise in any mix, or with MO(3) alone", () => {
    expect(resolveCorneLayer(["lower", "raise"], null)).toBe("adjust")
    expect(resolveCorneLayer(["raise"], "lower")).toBe("adjust")
    expect(resolveCorneLayer(["adjust"], null)).toBe("adjust")
    expect(resolveCorneLayer([], "adjust")).toBe("adjust")
  })
})

describe("geometry", () => {
  it("has 42 matrix + thumb keys plus 4 v4 extension keys", () => {
    expect(corne.keys.filter((k) => !k.ext)).toHaveLength(42)
    expect(corne.keys.filter((k) => k.ext)).toHaveLength(4)
    expect(new Set(corne.keys.map((k) => k.id)).size).toBe(corne.keys.length)
    expect(corne.hasExt).toBe(true)
    expect(corne.trackball).toBeNull()
  })
  it("staggers columns (middle finger highest) and mirrors the right half", () => {
    const pinky = mustKey("L-0-1")
    const middle = mustKey("L-0-3")
    expect(middle.y).toBeLessThan(pinky.y)
    expect(mustKey("R-0-2").y).toBe(middle.y)
    expect(mustKey("LT-2").rotate).toBe(-mustKey("RT-0").rotate)
  })
})

describe("keymap (owner's Vial export)", () => {
  it("encodes the Colemak-DH base with its tap dances", () => {
    expect(row("base", "L", 0)).toBe("Esc q/Esc w f p b")
    expect(row("base", "L", 1)).toBe("Gui a r s t g")
    expect(row("base", "L", 2)).toBe("Ctrl z x c d v")
    expect(row("base", "R", 0)).toBe("j l u y ;/Bksp None")
    expect(row("base", "R", 1)).toBe("m n e i o None")
    expect(row("base", "R", 2)).toBe("k h , . //Enter None")
  })

  it("puts the layer keys and the space/ctrl hold-tap on the thumbs", () => {
    expect(at("base", "LT-0")).toBe("Alt")
    expect(at("base", "LT-1")).toBe("Lower")
    expect(at("base", "LT-2")).toEqual({ hold: "Ctrl", tap: "Space" })
    expect(at("base", "RT-0")).toBe("Adjust")
    expect(at("base", "RT-1")).toBe("Raise")
    expect(at("base", "RT-2")).toBe("Shift")
  })

  it("encodes Lower (numbers, F-keys), Raise (symbols) and Adjust (nav)", () => {
    expect(row("lower", "L", 0)).toBe("Esc 1 2 3 4 5")
    expect(row("lower", "R", 1)).toBe("F11 F12 None PgUp PgDn None")
    expect(row("raise", "L", 0)).toBe("Esc ! @ # $ %")
    expect(row("raise", "R", 2)).toBe("_ + { } | None")
    expect(row("adjust", "R", 0)).toBe("Enter Btn1 Up Btn2 Bksp None")
    expect(row("adjust", "R", 1)).toBe("Btn3 Left Down Right Gui None")
  })

  it("leaves the extension keys unbound on every shown layer", () => {
    for (const layer of CORNE_LAYERS) {
      for (const id of ["LX-0", "LX-1", "RX-0", "RX-1"] as const) {
        expect(at(layer, id)).toBe("None")
      }
    }
  })
})

describe("keyForCode (physical mirroring)", () => {
  it("QWERTY mapping ON: lights the Corne key at the same QWERTY position", () => {
    expect(corne.keyForCode("KeyE", true)).toBe("L-0-3") // Colemak-DH "f"
    expect(corne.keyForCode("KeyQ", true)).toBe("L-0-1")
    expect(corne.keyForCode("KeyJ", true)).toBe("R-1-1") // "n"
    expect(corne.keyForCode("Space", true)).toBe("LT-2")
    expect(corne.keyForCode("ShiftRight", true)).toBe("R-2-5")
  })

  it("QWERTY mapping OFF: lights the base key with the same legend", () => {
    expect(corne.keyForCode("KeyF", false)).toBe("L-0-3")
    expect(corne.keyForCode("KeyE", false)).toBe("R-1-2")
    expect(corne.keyForCode("KeyQ", false)).toBe("L-0-1")
    expect(corne.keyForCode("Semicolon", false)).toBe("R-0-4")
    expect(corne.keyForCode("Slash", false)).toBe("R-2-4")
  })

  it("OFF: named keys light their key; taps win over holds", () => {
    expect(corne.keyForCode("Escape", false)).toBe("L-0-0") // not q's hold
    expect(corne.keyForCode("Backspace", false)).toBe("R-0-4") // ; / hold Bksp
    expect(corne.keyForCode("Enter", false)).toBe("R-2-4") // / / hold Enter
    expect(corne.keyForCode("Space", false)).toBe("LT-2")
    expect(corne.keyForCode("ShiftLeft", false)).toBe("RT-2")
    expect(corne.keyForCode("ControlLeft", false)).toBe("L-2-0")
    expect(corne.keyForCode("MetaLeft", false)).toBe("L-1-0")
  })

  it("returns null for codes with no key (and prototype names)", () => {
    expect(corne.keyForCode("F5", true)).toBeNull()
    expect(corne.keyForCode("toString", true)).toBeNull()
    expect(corne.keyForCode("Digit1", false)).toBeNull() // only on Lower
    expect(corne.keyForCode("Tab", false)).toBeNull() // only on Raise
    expect(corne.keyForCode("toString", false)).toBeNull()
  })

  it("only points at keys that exist", () => {
    for (const mode of [true, false]) {
      for (const code of ["KeyA", "KeyZ", "Comma", "Period", "AltLeft"]) {
        const id = corne.keyForCode(code, mode)
        if (id !== null) expect(corne.keyById(id)).toBeDefined()
      }
    }
  })
})

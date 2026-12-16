// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import { BOARDS } from "@/lib/keyboards"
import {
  doubleTapOf,
  holdOf,
  type LayerId,
  tapOf,
} from "@/lib/keyboards/shared"
import {
  resolveTsukiLayer,
  TSUKI_LAYERS,
  type TsukiKeyId,
} from "@/lib/keyboards/torabo-tsuki"

const tsuki = BOARDS["torabo-tsuki"]

const mustKey = (id: TsukiKeyId) => {
  const key = tsuki.keyById(id)
  if (key === undefined) throw new Error(`missing key ${id}`)
  return key
}

// One cell as text: "tap", "tap/hold" or "tap/2×double".
const cell = (layer: LayerId, id: TsukiKeyId): string => {
  const binding = tsuki.bindingAt(layer, mustKey(id).id)
  const hold = holdOf(binding)
  const double = doubleTapOf(binding)
  if (hold !== null) return `${tapOf(binding)}/${hold}`
  if (double !== null) return `${tapOf(binding)}/2×${double}`
  return tapOf(binding)
}

const cells = (layer: LayerId, ids: readonly TsukiKeyId[]): string =>
  ids.map((id) => cell(layer, id)).join(" ")

// Rows in S order (screen order: left outer → inner, right inner → outer).
const TOP_L = ["S0", "S1", "S2", "S3", "S4"] as const
const TOP_R = ["S5", "S6", "S7", "S8", "S9"] as const
const HOME_L = ["S10", "S11", "S12", "S13", "S14"] as const
const HOME_R = ["S15", "S16", "S17", "S18", "S19"] as const
const BOTTOM_L = ["S20", "S21", "S22", "S23", "S24", "S25"] as const
const BOTTOM_R = ["S26", "S27", "S28", "S29", "S30", "S31"] as const
const THUMBS = [
  "S32",
  "S33",
  "S34",
  "S36",
  "S37",
  "S38",
  "S39",
  "S40",
  "S41",
  "S42",
  "S43",
] as const

describe("resolveTsukiLayer (highest layer wins)", () => {
  it("is base with nothing held or locked", () => {
    expect(resolveTsukiLayer([], null)).toBe("base")
  })

  it("follows a held or locked layer key", () => {
    expect(resolveTsukiLayer(["move"], null)).toBe("move")
    expect(resolveTsukiLayer([], "symbols")).toBe("symbols")
  })

  it("ranks numbers over symbols over move, held or locked alike", () => {
    expect(resolveTsukiLayer(["move", "symbols"], null)).toBe("symbols")
    expect(resolveTsukiLayer(["symbols"], "numbers")).toBe("numbers")
    expect(resolveTsukiLayer(["numbers"], "move")).toBe("numbers")
  })

  it("has no tri-layer and ignores the Corne's layers", () => {
    expect(resolveTsukiLayer(["lower", "raise"], null)).toBe("base")
    expect(resolveTsukiLayer([], "adjust")).toBe("base")
  })
})

describe("geometry", () => {
  it("has 43 keys: S0–S43 without the trackball's S35", () => {
    expect(tsuki.keys).toHaveLength(43)
    expect(new Set(tsuki.keys.map((k) => k.id)).size).toBe(43)
    // `TsukiKeyId` already rejects "S35" at compile time; check the data too.
    const ids: readonly string[] = tsuki.keys.map((k) => k.id)
    expect(ids).not.toContain("S35")
    expect(tsuki.hasExt).toBe(false)
  })

  it("mirrors the column stagger and the thumb fan across the halves", () => {
    expect(mustKey("S2").y).toBe(mustKey("S7").y) // middle finger, highest
    expect(mustKey("S0").y).toBe(mustKey("S9").y) // pinky
    expect(mustKey("S2").y).toBeLessThan(mustKey("S0").y)
    expect(mustKey("S37").rotate).toBe(-mustKey("S38").rotate)
    expect(mustKey("S36").rotate).toBe(-mustKey("S39").rotate)
  })

  it("puts a 1u trackball on the left half, clear of every upright key", () => {
    const ball = tsuki.trackball
    if (ball === null) throw new Error("Torabo Tsuki has a trackball")
    expect(ball.half).toBe("L")
    expect(ball.d).toBe(1)
    const r = ball.d / 2
    expect(ball.cx + r).toBeLessThanOrEqual(tsuki.halfWidthU)
    expect(ball.cy + r).toBeLessThanOrEqual(tsuki.halfHeightU)
    for (const key of tsuki.keys) {
      if (key.half !== "L" || key.rotate !== 0) continue
      const clear =
        key.x + 1 <= ball.cx - r ||
        key.x >= ball.cx + r ||
        key.y + key.h <= ball.cy - r ||
        key.y >= ball.cy + r
      expect(clear, `${key.id} overlaps the ball`).toBe(true)
    }
  })
})

describe("keymap (owner's ZMK config)", () => {
  it("encodes the Colemak Mod-DH base with its home-row mods", () => {
    expect(cells("base", TOP_L)).toBe("q/Esc w f p b")
    expect(cells("base", TOP_R)).toBe("j l u y ;/Bksp")
    expect(cells("base", HOME_L)).toBe("a/Ctrl r s t g")
    expect(cells("base", HOME_R)).toBe("m n e i o")
    expect(cells("base", BOTTOM_L)).toBe("z x c d v Gui")
    expect(cells("base", BOTTOM_R)).toBe("Bksp k h , . //Enter")
  })

  it("puts the layer keys, the Move/Enter tap dance and IME keys on the thumbs", () => {
    expect(cells("base", THUMBS)).toBe(
      "Esc/Ctrl Alt None Num Space/Ctrl Move/2×Enter Sym Shift Lang1/Ctrl Lang2 Int4"
    )
  })

  it("encodes Move (mouse, media, arrows, Bluetooth)", () => {
    expect(cells("move", TOP_L)).toBe("Esc MsUp Mute VolDown VolUp")
    expect(cells("move", TOP_R)).toBe("Enter Btn1 Up Btn2 Bksp")
    expect(cells("move", HOME_L)).toBe("MsLeft MsDown MsRight WhLeft WhRight")
    expect(cells("move", HOME_R)).toBe("m Left Down Right o")
    expect(cells("move", BOTTOM_L)).toBe("PrtSc x c WhUp WhDown Gui")
    expect(cells("move", BOTTOM_R)).toBe("BtClr k h , . //Enter")
    expect(cells("move", THUMBS)).toBe(
      "Esc/Ctrl Alt None Scroll Space/Ctrl Move/2×Enter Sym Shift Bt0 Bt1 Bt2"
    )
  })

  it("encodes Symbols and Numbers", () => {
    expect(cells("symbols", TOP_L)).toBe("! @ # $ %")
    expect(cells("symbols", TOP_R)).toBe("^ & * ( )")
    expect(cells("symbols", HOME_L)).toBe("Tab None None ' `")
    expect(cells("symbols", HOME_R)).toBe("- = [ ] \\")
    expect(cells("symbols", BOTTOM_L)).toBe('Caps None None " ~ Gui')
    expect(cells("symbols", BOTTOM_R)).toBe("Bksp _ + { } |")
    expect(cells("numbers", TOP_L)).toBe("1 2 3 4 5")
    expect(cells("numbers", HOME_L)).toBe("6 7 8 9 0")
    expect(cells("numbers", HOME_R)).toBe("F11 F12 None None None")
    expect(cells("numbers", BOTTOM_R)).toBe("Bksp F6 F7 F8 F9 F10")
  })

  it("shows the four reachable layers and no launch layer", () => {
    expect(tsuki.layers).toEqual(TSUKI_LAYERS)
    expect(tsuki.layers).toEqual(["base", "move", "symbols", "numbers"])
  })
})

describe("keyForCode (physical mirroring)", () => {
  it("QWERTY mapping ON: lights the key in the same spot", () => {
    expect(tsuki.keyForCode("KeyE", true)).toBe("S2") // Colemak "f"
    expect(tsuki.keyForCode("KeyQ", true)).toBe("S0")
    expect(tsuki.keyForCode("KeyJ", true)).toBe("S16") // "n"
    expect(tsuki.keyForCode("Space", true)).toBe("S37")
    expect(tsuki.keyForCode("Enter", true)).toBe("S38")
    expect(tsuki.keyForCode("Lang1", true)).toBe("S41")
    expect(tsuki.keyForCode("Convert", true)).toBe("S43")
  })

  it("QWERTY mapping OFF: lights the base key with the same legend", () => {
    expect(tsuki.keyForCode("KeyF", false)).toBe("S2")
    expect(tsuki.keyForCode("KeyE", false)).toBe("S17")
    expect(tsuki.keyForCode("Escape", false)).toBe("S32") // not q's hold
    expect(tsuki.keyForCode("Backspace", false)).toBe("S26") // not ;'s hold
    expect(tsuki.keyForCode("Enter", false)).toBe("S31") // / holds Enter
    expect(tsuki.keyForCode("ControlLeft", false)).toBe("S10") // a holds Ctrl
    expect(tsuki.keyForCode("ShiftLeft", false)).toBe("S40")
    expect(tsuki.keyForCode("Lang2", false)).toBe("S42")
  })

  it("returns null for codes with no key (and prototype names)", () => {
    expect(tsuki.keyForCode("Tab", true)).toBeNull() // no outer column
    expect(tsuki.keyForCode("toString", true)).toBeNull()
    expect(tsuki.keyForCode("Digit1", false)).toBeNull() // only on Numbers
    expect(tsuki.keyForCode("Tab", false)).toBeNull() // only on Symbols
    expect(tsuki.keyForCode("toString", false)).toBeNull()
  })
})

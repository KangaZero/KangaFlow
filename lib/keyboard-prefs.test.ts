// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import { LOCALES, t } from "@/lib/i18n"
import {
  DEFAULT_KEYBOARD_OPTIONS,
  DEFAULT_KEYBOARD_PREFS,
  parseKeyboardOptions,
  parseKeyboardPrefs,
  qwertyHintKey,
} from "@/lib/keyboard-prefs"

describe("parseKeyboardPrefs", () => {
  it("falls back to defaults for junk", () => {
    expect(parseKeyboardPrefs(null)).toEqual(DEFAULT_KEYBOARD_PREFS)
    expect(parseKeyboardPrefs("nope")).toEqual(DEFAULT_KEYBOARD_PREFS)
  })

  it("keeps valid fields and repairs invalid ones individually", () => {
    expect(
      parseKeyboardPrefs({
        dock: "float",
        halves: { L: { x: 10, y: -4 }, R: { x: "1", y: 2 } },
        position: { x: 5, y: Number.NaN },
        showExt: true,
      })
    ).toEqual({
      dock: "float",
      halves: { L: { x: 10, y: -4 }, R: { x: 0, y: 0 } },
      position: null,
      showExt: true,
    })
    expect(parseKeyboardPrefs({ dock: "side" }).dock).toBe("bottom")
  })
})

describe("parseKeyboardOptions", () => {
  it("defaults to QWERTY mapping ON for missing or junk values", () => {
    expect(DEFAULT_KEYBOARD_OPTIONS.qwertyMapping).toBe(true)
    expect(parseKeyboardOptions(undefined)).toEqual(DEFAULT_KEYBOARD_OPTIONS)
    expect(parseKeyboardOptions([])).toEqual(DEFAULT_KEYBOARD_OPTIONS)
    expect(parseKeyboardOptions({ qwertyMapping: "false" })).toEqual(
      DEFAULT_KEYBOARD_OPTIONS
    )
  })

  it("keeps a stored boolean", () => {
    expect(parseKeyboardOptions({ qwertyMapping: false })).toEqual({
      board: "torabo-tsuki",
      qwertyMapping: false,
    })
    expect(parseKeyboardOptions({ extra: 1, qwertyMapping: true })).toEqual({
      board: "torabo-tsuki",
      qwertyMapping: true,
    })
  })

  it("defaults to the Torabo Tsuki and keeps a known board", () => {
    expect(DEFAULT_KEYBOARD_OPTIONS.board).toBe("torabo-tsuki")
    expect(parseKeyboardOptions({ board: "corne" }).board).toBe("corne")
    // Unknown ids and prototype names fall back instead of breaking the widget.
    expect(parseKeyboardOptions({ board: "planck" }).board).toBe("torabo-tsuki")
    expect(parseKeyboardOptions({ board: "toString" }).board).toBe(
      "torabo-tsuki"
    )
    expect(
      parseKeyboardOptions({ board: "corne", qwertyMapping: "yes" })
    ).toEqual({ board: "corne", qwertyMapping: true })
  })
})

describe("qwertyHintKey", () => {
  it("offers the opposite declaration of the current state", () => {
    expect(t(qwertyHintKey(true))).toBe("I don't use QWERTY!")
    expect(t(qwertyHintKey(false))).toBe("I use QWERTY")
  })

  it("has two distinct, authored hints in every locale", () => {
    for (const locale of LOCALES) {
      const on = t(qwertyHintKey(true), locale)
      const off = t(qwertyHintKey(false), locale)
      expect(on).not.toBe(off)
      expect(on).not.toContain("qwertyMappingHint")
      expect(off).not.toContain("qwertyMappingHint")
    }
  })
})

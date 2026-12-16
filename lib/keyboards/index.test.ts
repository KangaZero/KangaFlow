// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import { BOARDS } from "@/lib/keyboards"
import { BOARD_IDS, NONE } from "@/lib/keyboards/shared"

describe("BOARDS", () => {
  it("has one board per id, each knowing its own id", () => {
    for (const id of BOARD_IDS) expect(BOARDS[id].id).toBe(id)
  })

  it("starts every board on base, with a first key that exists", () => {
    for (const id of BOARD_IDS) {
      const board = BOARDS[id]
      expect(board.layers[0]).toBe("base")
      expect(board.keyById(board.firstKey)).toBeDefined()
    }
  })

  it("treats another board's key id as no key at all", () => {
    const tsuki = BOARDS["torabo-tsuki"]
    const corne = BOARDS.corne
    expect(tsuki.keyById("L-0-1")).toBeUndefined()
    expect(tsuki.bindingAt("base", "L-0-1")).toBe(NONE)
    expect(corne.keyById("S0")).toBeUndefined()
    expect(corne.bindingAt("base", "S0")).toBe(NONE)
  })

  it("falls back to base for a layer the board does not have", () => {
    expect(BOARDS["torabo-tsuki"].bindingAt("lower", "S2")).toBe("f")
    expect(BOARDS.corne.bindingAt("move", "L-0-3")).toBe("f")
  })

  it("only mirrors physical keys onto keys of the same board", () => {
    const codes = ["KeyA", "KeyZ", "Comma", "Space", "Enter", "AltLeft"]
    for (const id of BOARD_IDS) {
      const board = BOARDS[id]
      for (const qwertyMapping of [true, false]) {
        for (const code of codes) {
          const key = board.keyForCode(code, qwertyMapping)
          if (key !== null) expect(board.keyById(key)).toBeDefined()
        }
      }
    }
  })
})

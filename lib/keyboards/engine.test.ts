// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import { BOARDS, type Board, type KeyId } from "@/lib/keyboards"
import {
  activeLayer,
  DOUBLE_TAP_MS,
  type EditAction,
  type EngineEvent,
  type EngineState,
  INITIAL_ENGINE_STATE,
  isHoldPending,
  isLayerKeyEngaged,
  isShiftActive,
  nearestKey,
  shiftAfterTap,
  step,
} from "@/lib/keyboards/engine"
import { type BoardKey, TAPPING_TERM_MS } from "@/lib/keyboards/shared"

const corne = BOARDS.corne
const tsuki = BOARDS["torabo-tsuki"]

// A runner for one board: plays a script of events, collecting every edit.
function runnerFor(board: Board) {
  return (
    events: readonly EngineEvent[],
    from: EngineState = INITIAL_ENGINE_STATE
  ) => {
    let state = from
    const actions: EditAction[] = []
    for (const event of events) {
      const result = step(board, state, event)
      state = result.state
      actions.push(...result.actions)
    }
    return { actions, state }
  }
}

const run = runnerFor(corne)

const tap = (key: KeyId, at: number): EngineEvent[] => [
  { at, key, type: "press" },
  { at: at + 10, key, type: "release" },
]

// Corne key ids (screen order: L outer→inner, R inner→outer).
const Q = "L-0-1" // q / hold Esc
const E = "R-1-2"
const SEMI = "R-0-4" // ; / hold Bksp
const SPACE = "LT-2" // Space / hold Ctrl
const LOWER = "LT-1"
const RAISE = "RT-1"
const ADJUST = "RT-0" // MO(3)
const SHIFT = "RT-2"
const CTRL = "L-2-0"

describe("Corne layer keys", () => {
  it("hold = momentary: the layer applies only while held", () => {
    const held = run([{ at: 0, key: LOWER, type: "press" }])
    expect(activeLayer(corne, held.state)).toBe("lower")
    // R-0-0 is "6" on Lower.
    const typed = run(
      [...tap("R-0-0", 50), { at: 400, key: LOWER, type: "release" }],
      held.state
    )
    expect(typed.actions).toEqual([{ text: "6", type: "insert" }])
    expect(activeLayer(corne, typed.state)).toBe("base")
    expect(typed.state.locked).toBeNull()
  })

  it("tap = lock, tap again = unlock", () => {
    const locked = run(tap(RAISE, 0))
    expect(locked.state.locked).toBe("raise")
    expect(activeLayer(corne, locked.state)).toBe("raise")
    const unlocked = run(tap(RAISE, 1000), locked.state)
    expect(unlocked.state.locked).toBeNull()
  })

  it("a press past the tapping term is a hold, not a tap", () => {
    const slow = run([
      { at: 0, key: LOWER, type: "press" },
      { at: TAPPING_TERM_MS + 1, key: LOWER, type: "release" },
    ])
    expect(slow.state.locked).toBeNull()
  })

  it("Lower + Raise held together gives Adjust", () => {
    const both = run([
      { at: 0, key: LOWER, type: "press" },
      { at: 5, key: RAISE, type: "press" },
    ])
    expect(activeLayer(corne, both.state)).toBe("adjust")
    expect(isLayerKeyEngaged(corne, both.state, "adjust")).toBe(true)
    // R-0-2 is Up on Adjust.
    expect(run(tap("R-0-2", 20), both.state).actions).toEqual([
      { move: "up", type: "move" },
    ])
  })

  it("MO(3) goes straight to Adjust", () => {
    const held = run([{ at: 0, key: ADJUST, type: "press" }])
    expect(activeLayer(corne, held.state)).toBe("adjust")
    // R-0-0 is Enter on Adjust.
    expect(run(tap("R-0-0", 20), held.state).actions).toEqual([
      { type: "enter" },
    ])
    const released = run(
      [{ at: 400, key: ADJUST, type: "release" }],
      held.state
    )
    expect(activeLayer(corne, released.state)).toBe("base")
  })

  it("tabs lock a layer; base unlocks", () => {
    const tabbed = run([{ layer: "adjust", type: "selectLayer" }])
    expect(activeLayer(corne, tabbed.state)).toBe("adjust")
    const back = run([{ layer: "base", type: "selectLayer" }], tabbed.state)
    expect(back.state.locked).toBeNull()
  })
})

describe("hold-tap (tap dances)", () => {
  it("a quick tap types the tap action on release", () => {
    const pressed = run([{ at: 0, key: Q, type: "press" }])
    expect(pressed.actions).toEqual([])
    expect(isHoldPending(pressed.state, Q)).toBe(true)
    const released = run([{ at: 50, key: Q, type: "release" }], pressed.state)
    expect(released.actions).toEqual([{ text: "q", type: "insert" }])
    expect(released.state.down.size).toBe(0)
  })

  it("holding past the term fires the hold action once, via the timer", () => {
    const pressed = run([{ at: 100, key: Q, type: "press" }])
    const timed = step(corne, pressed.state, {
      key: Q,
      pressedAt: 100,
      type: "holdTimeout",
    })
    expect(timed.actions).toEqual([{ type: "escape" }])
    expect(isHoldPending(timed.state, Q)).toBe(false)
    const released = run(
      [{ at: 100 + TAPPING_TERM_MS + 300, key: Q, type: "release" }],
      timed.state
    )
    expect(released.actions).toEqual([])
  })

  it("a release past the term (timer not yet run) is still the hold", () => {
    const result = run([
      { at: 0, key: Q, type: "press" },
      { at: TAPPING_TERM_MS, key: Q, type: "release" },
    ])
    expect(result.actions).toEqual([{ type: "escape" }])
  })

  it("ignores a stale timer from an earlier press", () => {
    const result = run([
      ...tap(Q, 0),
      { at: 500, key: Q, type: "press" },
      { key: Q, pressedAt: 0, type: "holdTimeout" },
    ])
    expect(result.actions).toEqual([{ text: "q", type: "insert" }])
    expect(isHoldPending(result.state, Q)).toBe(true)
  })

  it("a held Backspace hold repeats", () => {
    const pressed = run([{ at: 0, key: SEMI, type: "press" }])
    const timed = step(corne, pressed.state, {
      key: SEMI,
      pressedAt: 0,
      type: "holdTimeout",
    })
    expect(timed.actions).toEqual([{ type: "deleteBackward" }])
    expect(timed.repeat).toBe(true)
    expect(
      step(corne, timed.state, { key: SEMI, type: "repeat" }).actions
    ).toEqual([{ type: "deleteBackward" }])
  })

  it("a modifier hold acts as held Ctrl when another key lands", () => {
    const result = run([
      { at: 0, key: SPACE, type: "press" },
      ...tap("L-2-3", 40), // c
      { at: 90, key: SPACE, type: "release" },
      ...tap("L-2-3", 200),
    ])
    expect(result.actions).toEqual([
      { char: "c", type: "ctrl" },
      { text: "c", type: "insert" },
    ])
    expect(result.state.ctrlHeld).toBe(0)
    expect(result.state.ctrlOneShot).toBe(false)
  })

  it("a non-modifier hold-tap rolls into its tap when another key lands", () => {
    const result = run([
      { at: 0, key: Q, type: "press" },
      { at: 30, key: E, type: "press" },
      { at: 60, key: Q, type: "release" },
      { at: 70, key: E, type: "release" },
    ])
    expect(result.actions).toEqual([
      { text: "q", type: "insert" },
      { text: "e", type: "insert" },
    ])
  })

  it("tapping the space hold-tap types a space", () => {
    expect(run(tap(SPACE, 0)).actions).toEqual([{ text: " ", type: "insert" }])
  })
})

describe("shift", () => {
  it("off → one-shot → caps on a quick double tap; slow second tap turns off", () => {
    expect(shiftAfterTap("off", null, 0)).toBe("oneshot")
    expect(shiftAfterTap("oneshot", 0, DOUBLE_TAP_MS - 1)).toBe("caps")
    expect(shiftAfterTap("oneshot", 0, DOUBLE_TAP_MS + 1)).toBe("off")
    expect(shiftAfterTap("caps", 0, 10)).toBe("off")
  })

  it("one-shot shifts exactly the next character", () => {
    const result = run([...tap(SHIFT, 0), ...tap(E, 100), ...tap(E, 200)])
    expect(result.actions).toEqual([
      { text: "E", type: "insert" },
      { text: "e", type: "insert" },
    ])
    expect(result.state.shiftMode).toBe("off")
  })

  it("double tap = caps: letters stay upper, punctuation unshifted", () => {
    const result = run([
      ...tap(SHIFT, 0),
      ...tap(SHIFT, 100),
      ...tap(E, 600),
      ...tap(SEMI, 700),
    ])
    expect(result.state.shiftMode).toBe("caps")
    expect(result.actions).toEqual([
      { text: "E", type: "insert" },
      { text: ";", type: "insert" },
    ])
  })

  it("held shift is a normal shift and does not arm one-shot", () => {
    const result = run([
      { at: 0, key: SHIFT, type: "press" },
      ...tap(SEMI, 20), // ; → :
      { at: 50, key: SHIFT, type: "release" },
    ])
    expect(result.actions).toEqual([{ text: ":", type: "insert" }])
    expect(result.state.shiftMode).toBe("off")
  })

  it("physical shift counts as shift", () => {
    const result = run([{ down: true, type: "physicalShift" }])
    expect(isShiftActive(result.state)).toBe(true)
  })
})

describe("ctrl and edits", () => {
  it("one-shot ctrl turns the next character into a ctrl chord", () => {
    const result = run([
      ...tap(CTRL, 0),
      ...tap("L-1-1", 100),
      ...tap("L-1-1", 200),
    ])
    expect(result.actions).toEqual([
      { char: "a", type: "ctrl" },
      { text: "a", type: "insert" },
    ])
  })

  it("maps named keys to edit actions", () => {
    expect(run(tap("L-0-0", 0)).actions).toEqual([{ type: "escape" }])
    const raise = run(tap(RAISE, 0)).state
    expect(run(tap("L-1-1", 100), raise).actions).toEqual([{ type: "tab" }])
    const lower = run(tap(LOWER, 0)).state
    expect(run(tap("R-1-3", 100), lower).actions).toEqual([
      { move: "docStart", type: "move" },
    ])
  })

  it("inert and unbound keys do nothing at all", () => {
    expect(run(tap("LT-0", 0))).toEqual({
      actions: [],
      state: INITIAL_ENGINE_STATE,
    }) // Alt
    expect(run(tap("R-0-5", 0)).state).toBe(INITIAL_ENGINE_STATE) // KC_NO
    expect(run(tap("LX-0", 0)).state).toBe(INITIAL_ENGINE_STATE) // ext
    const adjust = run(tap(ADJUST, 0)).state
    // L-0-1 is RGB toggle, L-1-1 mouse left on Adjust.
    const inert = run([...tap("L-0-1", 100), ...tap("L-1-1", 200)], adjust)
    expect(inert.actions).toEqual([])
    expect(inert.state).toBe(adjust)
  })

  it("an inert key does not decide a pending hold-tap", () => {
    const result = run([
      { at: 0, key: Q, type: "press" },
      ...tap("LT-0", 20), // Alt
    ])
    expect(result.actions).toEqual([])
    expect(isHoldPending(result.state, Q)).toBe(true)
  })

  it("characters do not repeat", () => {
    const char = step(corne, INITIAL_ENGINE_STATE, {
      at: 0,
      key: E,
      type: "press",
    })
    expect(char.repeat).toBe(false)
    expect(step(corne, char.state, { key: E, type: "repeat" }).actions).toEqual(
      []
    )
  })

  it("reset drops held keys and one-shots but keeps a lock and caps", () => {
    const busy = run([
      ...tap(RAISE, 0), // lock raise
      { at: 100, key: CTRL, type: "press" },
      { type: "reset" },
    ])
    expect(busy.state.locked).toBe("raise")
    expect(busy.state.ctrlHeld).toBe(0)
    expect(busy.state.down.size).toBe(0)
  })
})

describe("nearestKey", () => {
  const all = () => true
  const noExt = (key: BoardKey<KeyId>) => !key.ext
  it("moves along rows and between halves", () => {
    expect(nearestKey(corne, "L-0-1", "right", noExt)).toBe("L-0-2")
    expect(nearestKey(corne, "L-0-1", "down", noExt)).toBe("L-1-1")
    expect(nearestKey(corne, "L-0-5", "right", noExt)).toBe("R-0-0")
  })
  it("stops at the edge and skips keys the predicate rejects", () => {
    expect(nearestKey(corne, "L-0-0", "left", noExt)).toBeNull()
    expect(nearestKey(corne, "L-0-5", "right", all)).toBe("LX-0")
  })
})

describe("Torabo Tsuki", () => {
  const runTsuki = runnerFor(tsuki)
  const MOVE = "S38" // Move; double tap = Enter
  const SYM = "S39"
  const NUM = "S36" // Num on base; Scroll on Move

  describe("Move / Enter tap dance", () => {
    it("one tap locks Move, like any layer key", () => {
      const once = runTsuki(tap(MOVE, 0))
      expect(once.actions).toEqual([])
      expect(once.state.locked).toBe("move")
      expect(activeLayer(tsuki, once.state)).toBe("move")
    })

    it("a quick second tap types Enter and leaves no layer locked", () => {
      const twice = runTsuki([
        ...tap(MOVE, 0),
        ...tap(MOVE, DOUBLE_TAP_MS - 50),
      ])
      expect(twice.actions).toEqual([{ type: "enter" }])
      expect(twice.state.locked).toBeNull()
      expect(twice.state.lastTap).toBeNull()
    })

    it("a slow second tap only unlocks Move", () => {
      const slow = runTsuki([
        ...tap(MOVE, 0),
        ...tap(MOVE, DOUBLE_TAP_MS + 100),
      ])
      expect(slow.actions).toEqual([])
      expect(slow.state.locked).toBeNull()
    })

    it("another key between the taps cancels the double tap", () => {
      const broken = runTsuki([
        ...tap(MOVE, 0),
        ...tap("S17", 60), // Down on Move
        ...tap(MOVE, 120),
      ])
      expect(broken.actions).toEqual([{ move: "down", type: "move" }])
      expect(broken.state.locked).toBeNull()
    })

    it("holding it is a momentary Move", () => {
      const held = runTsuki([
        { at: 0, key: MOVE, type: "press" },
        ...tap("S16", 50), // Left on Move
        { at: 400, key: MOVE, type: "release" },
      ])
      expect(held.actions).toEqual([{ move: "left", type: "move" }])
      expect(held.state.locked).toBeNull()
      expect(held.state.lastTap).toBeNull()
    })
  })

  it("the highest held or locked layer wins", () => {
    const script = runTsuki([
      ...tap(MOVE, 0), // lock Move
      { at: 500, key: SYM, type: "press" },
      ...tap("S0", 520), // "!" on Symbols
      { at: 540, key: NUM, type: "press" }, // Num, not Scroll: Symbols shows
      ...tap("S0", 560), // "1" on Numbers
      { at: 900, key: NUM, type: "release" },
      { at: 910, key: SYM, type: "release" },
    ])
    expect(script.actions).toEqual([
      { text: "!", type: "insert" },
      { text: "1", type: "insert" },
    ])
    expect(script.state.locked).toBe("move")
    expect(activeLayer(tsuki, script.state)).toBe("move")
  })

  it("lights only the layer keys that are held, locked or showing", () => {
    const locked = runTsuki(tap(MOVE, 0)).state
    expect(isLayerKeyEngaged(tsuki, locked, "move")).toBe(true)
    expect(isLayerKeyEngaged(tsuki, locked, "symbols")).toBe(false)
  })

  it("Space and the home-row mods are hold-taps", () => {
    expect(runTsuki(tap("S37", 0)).actions).toEqual([
      { text: " ", type: "insert" },
    ])
    const chord = runTsuki([
      { at: 0, key: "S10", type: "press" }, // a / hold Ctrl
      ...tap("S22", 40), // c
      { at: 90, key: "S10", type: "release" },
    ])
    expect(chord.actions).toEqual([{ char: "c", type: "ctrl" }])
  })

  it("a かな (Lang1) tap does nothing, but its Ctrl hold works", () => {
    expect(runTsuki(tap("S41", 0)).actions).toEqual([])
    const chord = runTsuki([
      { at: 0, key: "S41", type: "press" },
      ...tap("S22", 40), // c
      { at: 90, key: "S41", type: "release" },
    ])
    expect(chord.actions).toEqual([{ char: "c", type: "ctrl" }])
  })

  it("unbound and scroll keys do nothing at all", () => {
    expect(runTsuki(tap("S34", 0)).state).toBe(INITIAL_ENGINE_STATE) // &none
    const move = runTsuki(tap(MOVE, 0)).state
    expect(runTsuki(tap(NUM, 100), move).state).toBe(move) // Scroll
  })

  it("navigates keys across the split", () => {
    const all = () => true
    expect(nearestKey(tsuki, "S4", "right", all)).toBe("S5")
    expect(nearestKey(tsuki, "S0", "down", all)).toBe("S10")
    expect(nearestKey(tsuki, "S0", "left", all)).toBeNull()
  })
})

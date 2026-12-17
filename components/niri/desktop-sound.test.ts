// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"
import { panelSound, tilingSound } from "@/components/niri/desktop-sound"
import { initialNiriState, niriReducer } from "@/components/niri/engine"
import type { NiriAction, NiriState } from "@/components/niri/types"

/** Apply `action` and return the sound it makes plus the new state. */
function act(prev: NiriState, action: NiriAction) {
  const next = niriReducer(prev, action)
  return { next, sound: tilingSound(prev, next, action) }
}

function withWindows(count: number): NiriState {
  let state = initialNiriState()
  for (let i = 0; i < count; i++)
    state = niriReducer(state, { app: "terminal", type: "spawn" })
  return state
}

describe("tilingSound", () => {
  it("opens and closes windows with the widgets' window sounds", () => {
    expect(
      act(initialNiriState(), { app: "terminal", type: "spawn" }).sound
    ).toEqual({ name: "win-open" })
    expect(act(withWindows(1), { type: "close" }).sound).toEqual({
      name: "win-close",
    })
  })

  it("steps up for right, down for left, and bumps at the edge", () => {
    const two = withWindows(2) // focus is on the second (last) column
    expect(act(two, { type: "focusLeft" }).sound).toEqual({
      name: "tile-focus",
      step: -1,
    })
    expect(act(two, { type: "focusRight" }).sound).toEqual({
      name: "tile-bump",
    })
    const left = niriReducer(two, { type: "focusLeft" })
    expect(act(left, { type: "moveRight" }).sound).toEqual({
      name: "tile-move",
      step: 1,
    })
    expect(act(left, { type: "moveLeft" }).sound).toEqual({ name: "tile-bump" })
  })

  it("bumps on an empty workspace instead of staying silent", () => {
    expect(act(initialNiriState(), { type: "focusRight" }).sound).toEqual({
      name: "tile-bump",
    })
  })

  it("sends a window with the target workspace's note, not ws-switch", () => {
    expect(
      act(withWindows(1), { id: 3, type: "moveToWorkspace" }).sound
    ).toEqual({ name: "tile-send", step: 3 })
    // Already there: the reducer returns the same state.
    expect(
      act(withWindows(1), { id: 1, type: "moveToWorkspace" }).sound
    ).toEqual({ name: "tile-bump" })
  })

  it("keeps ws-switch and overview for every workspace change", () => {
    const state = initialNiriState()
    expect(act(state, { id: 2, type: "focusWorkspace" }).sound).toEqual({
      name: "ws-switch",
      step: 2,
    })
    expect(act(state, { id: 1, type: "focusWorkspace" }).sound).toBeNull()
    const { next, sound } = act(state, { type: "toggleOverview" })
    expect(sound).toEqual({ name: "overview-in" })
    expect(act(next, { type: "focusDown" }).sound).toEqual({
      name: "ws-switch",
      step: 2,
    })
    expect(act(next, { type: "toggleOverview" }).sound).toEqual({
      name: "overview-out",
    })
  })

  it("names fullscreen on and off, float and tile", () => {
    const { next: full, sound } = act(withWindows(1), { type: "fullscreen" })
    expect(sound).toEqual({ name: "tile-fullscreen" })
    expect(act(full, { type: "fullscreen" }).sound).toEqual({
      name: "tile-restore",
    })
    const { next: floating, sound: float } = act(withWindows(1), {
      type: "toggleFloat",
    })
    expect(float).toEqual({ name: "tile-float" })
    expect(act(floating, { type: "toggleFloat" }).sound).toEqual({
      name: "tile-tile",
    })
  })

  it("pitches resizes by width and bumps at the limit", () => {
    const narrow = act(withWindows(1), { delta: -0.1, type: "setWidth" })
    const wide = act(withWindows(1), { delta: 0.1, type: "setWidth" })
    expect(narrow.sound?.name).toBe("tile-resize")
    expect(wide.sound?.step ?? 0).toBeGreaterThan(narrow.sound?.step ?? 0)
    let full = withWindows(1)
    for (let i = 0; i < 10; i++)
      full = niriReducer(full, { delta: 0.1, type: "setWidth" })
    expect(act(full, { delta: 0.1, type: "setWidth" }).sound).toEqual({
      name: "tile-bump",
    })
  })

  it("is silent for a restored layout and a click-to-focus", () => {
    const state = withWindows(2)
    expect(act(initialNiriState(), { state, type: "restore" }).sound).toBeNull()
    expect(
      act(state, { column: 0, type: "focusAt", window: 0, workspace: 1 }).sound
    ).toBeNull()
  })
})

describe("panelSound", () => {
  it("gives the launcher its own pair and the dialogs the menu pair", () => {
    expect(panelSound(null, "launcher")).toBe("launcher-open")
    expect(panelSound("launcher", null)).toBe("launcher-close")
    expect(panelSound(null, "settings")).toBe("menu-open")
    expect(panelSound("help", null)).toBe("menu-close")
  })

  it("voices only the dialog when the launcher hands over to it", () => {
    expect(panelSound("launcher", "wallpaper")).toBe("menu-open")
  })

  it("is silent when nothing changes", () => {
    expect(panelSound(null, null)).toBeNull()
    expect(panelSound("settings", "settings")).toBeNull()
  })
})

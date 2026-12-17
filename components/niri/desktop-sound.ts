// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Which effect a desktop change makes: a tiling action, decided from the state
// before and after the reducer, and an overlay panel opening or closing
// (pure, so it is tested without audio). The reducer
// returns the SAME state object for a no-op (focus past the last column,
// move into the edge, a full desktop), and that identity is the "bump".

import { getFocusedColumn, getFocusedWindow } from "@/components/niri/engine"
import {
  MAX_WIDTH,
  MIN_WIDTH,
  type NiriAction,
  type NiriState,
} from "@/components/niri/types"
import type { SfxName } from "@/lib/sfx/catalog"

export type TilingSound = { name: SfxName; step?: number }

// +1 for right / down (a step up the scale), −1 for left / up.
const DIRECTION = {
  focusDown: 1,
  focusLeft: -1,
  focusRight: 1,
  focusUp: -1,
  moveDown: 1,
  moveLeft: -1,
  moveRight: 1,
  moveUp: -1,
} as const satisfies Partial<Record<NiriAction["type"], 1 | -1>>

const BUMP: TilingSound = { name: "tile-bump" }
// The sound's width ladder: 0 (narrowest) … 6 (full width).
const WIDTH_STEPS = 6

/** 1-based position of the active workspace in the stack (ws-switch pitch). */
function workspaceNumber(state: NiriState): number {
  return state.workspaces.findIndex((ws) => ws.id === state.active) + 1
}

function widthStep(state: NiriState): number {
  const width = getFocusedColumn(state)?.width ?? MIN_WIDTH
  const span = MAX_WIDTH - MIN_WIDTH
  return Math.round(((width - MIN_WIDTH) / span) * WIDTH_STEPS)
}

function sizeUnchanged(prev: NiriState, next: NiriState): boolean {
  return (
    getFocusedColumn(prev)?.width === getFocusedColumn(next)?.width &&
    getFocusedWindow(prev)?.height === getFocusedWindow(next)?.height
  )
}

export function tilingSound(
  prev: NiriState,
  next: NiriState,
  action: NiriAction
): TilingSound | null {
  // A restored layout is not a user action.
  if (action.type === "restore") return null
  if (prev.overview !== next.overview)
    return { name: next.overview ? "overview-in" : "overview-out" }
  // Any workspace change (keys, bar pills, overview navigation, a click on
  // another workspace) except sending a window, which has its own sound.
  if (prev.active !== next.active && action.type !== "moveToWorkspace")
    return { name: "ws-switch", step: workspaceNumber(next) }

  switch (action.type) {
    case "spawn":
      return next === prev ? BUMP : { name: "win-open" }
    case "close":
      return next === prev ? BUMP : { name: "win-close" }
    case "focusLeft":
    case "focusRight":
    case "focusUp":
    case "focusDown":
      return next === prev
        ? BUMP
        : { name: "tile-focus", step: DIRECTION[action.type] }
    case "moveLeft":
    case "moveRight":
    case "moveUp":
    case "moveDown":
      return next === prev
        ? BUMP
        : { name: "tile-move", step: DIRECTION[action.type] }
    case "moveToWorkspace":
      return next === prev
        ? BUMP
        : { name: "tile-send", step: workspaceNumber(next) }
    case "fullscreen":
    case "toggleFullscreen":
      if (next === prev) return BUMP
      return {
        name:
          next.fullscreenWinId === null ? "tile-restore" : "tile-fullscreen",
      }
    case "toggleFloat":
      if (next === prev) return BUMP
      return {
        name: getFocusedColumn(next)?.floating ? "tile-float" : "tile-tile",
      }
    case "cycleWidth":
    case "setWidth":
    case "setHeight":
      return sizeUnchanged(prev, next)
        ? BUMP
        : { name: "tile-resize", step: widthStep(next) }
    case "centerColumn":
      // Already centring: nothing changes, and a bump would nag.
      return next === prev ? null : { name: "tile-center" }
    case "toggleAlignment":
      return { name: "tile-center" }
    // Same workspace (the change case returned above) / a click-to-focus.
    case "focusWorkspace":
    case "focusAt":
    case "toggleOverview":
      return null
    default:
      action satisfies never
      return null
  }
}

/** The desktop's overlay panels; only one is open at a time. */
export type EnvPanel = "launcher" | "settings" | "wallpaper" | "help"

/**
 * The launcher opens all the time, so it has its own lighter pair; the other
 * panels are dialogs and sound like the site's Settings menu. Going straight
 * from the launcher to a dialog (its Settings / Wallpaper rows) only voices
 * the dialog opening.
 */
export function panelSound(
  prev: EnvPanel | null,
  next: EnvPanel | null
): SfxName | null {
  if (prev === next) return null
  if (next === "launcher") return "launcher-open"
  if (next !== null) return "menu-open"
  return prev === "launcher" ? "launcher-close" : "menu-close"
}

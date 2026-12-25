// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The niri window shown fullscreen right now (Fullscreen API), as its
// `data-win-id`, or null. A string snapshot, not the element: React compares
// snapshots with Object.is, and a primitive only changes when the window does.

import { useSyncExternalStore } from "react"

const subscribe = (onChange: () => void): (() => void) => {
  document.addEventListener("fullscreenchange", onChange)
  return () => document.removeEventListener("fullscreenchange", onChange)
}

const clientSnapshot = (): string | null =>
  document.fullscreenElement?.getAttribute("data-win-id") ?? null

const serverSnapshot = (): null => null

export function useFullscreenWinId(): string | null {
  return useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot)
}

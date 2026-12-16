// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Real mouse activity, for the on-screen keyboard's trackball: a mouse / pen
// `pointermove` anywhere on the page reads as "move" (the ball glows), a
// `wheel` as "scroll" (the ball shows a scroll icon, with its direction).
// Both listeners are passive observers on the document and only exist while
// `enabled`. Mode and direction are primitives, so the per-event setState
// calls bail out unless something changed; the ball falls back to idle
// BALL_DECAY_MS after the last input.

import { useEffect, useState } from "react"

export const BALL_DECAY_MS = 600

export type BallMode = "idle" | "move" | "scroll"
export type ScrollDirection = "up" | "down" | "left" | "right"

/** The dominant axis of a wheel delta wins; positive deltas scroll down/right. */
export function scrollDirectionOf(
  deltaX: number,
  deltaY: number
): ScrollDirection {
  if (Math.abs(deltaX) > Math.abs(deltaY)) return deltaX < 0 ? "left" : "right"
  return deltaY < 0 ? "up" : "down"
}

export function usePointerActivity(enabled: boolean): {
  mode: BallMode
  direction: ScrollDirection
} {
  const [mode, setMode] = useState<BallMode>("idle")
  const [direction, setDirection] = useState<ScrollDirection>("down")

  useEffect(() => {
    if (!enabled) return
    let timer = 0
    let scrolling = false
    const bump = (next: BallMode): void => {
      setMode(next)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        scrolling = false
        setMode("idle")
      }, BALL_DECAY_MS)
    }
    const onPointerMove = (event: PointerEvent): void => {
      // Touch drags are not a mouse on the ball.
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return
      // Moving mid-scroll keeps the scroll icon until the scroll decays.
      if (!scrolling) bump("move")
    }
    const onWheel = (event: WheelEvent): void => {
      scrolling = true
      setDirection(scrollDirectionOf(event.deltaX, event.deltaY))
      bump("scroll")
    }
    document.addEventListener("pointermove", onPointerMove, { passive: true })
    document.addEventListener("wheel", onWheel, { passive: true })
    return () => {
      document.removeEventListener("pointermove", onPointerMove)
      document.removeEventListener("wheel", onWheel)
      window.clearTimeout(timer)
      setMode("idle")
    }
  }, [enabled])

  return { direction, mode }
}

"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// A board's trackball (Torabo Tsuki: the left outer thumb slot), drawn from
// the board's TrackballSpot. It glows while the real mouse moves and shows a
// scroll icon while the wheel turns. Its own component, so pointer activity
// re-renders only the ball, never the keycaps. Decorative (aria-hidden): the
// keys carry the meaning, and the ball has no on-screen function.

import { Mouse } from "lucide-react"
import type { CSSProperties } from "react"

import { usePointerActivity } from "@/lib/hooks/use-pointer-activity"
import type { TrackballSpot } from "@/lib/keyboards/shared"

type BallStyle = CSSProperties & Record<`--${string}`, number>

export function Trackball({
  spot,
  active,
}: {
  spot: TrackballSpot
  // Listen only while the keyboard is open.
  active: boolean
}): React.JSX.Element {
  const { mode, direction } = usePointerActivity(active)
  const style: BallStyle = {
    "--ball-cx": spot.cx,
    "--ball-cy": spot.cy,
    "--ball-d": spot.d,
  }
  return (
    <div
      aria-hidden
      className="osk-ball"
      data-ball={mode}
      data-dir={direction}
      style={style}
    >
      <Mouse className="osk-ball-icon" />
    </div>
  )
}

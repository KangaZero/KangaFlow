"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// react-bits ElasticSlider, rebuilt on a native <input type="range">. The
// original was a pointer-only <div>: no role, name, keys or value for
// assistive tech (WCAG 2.1.1 / 4.1.2). Here the transparent native range
// does the semantics and the dragging (keyboard, touch and screen readers
// come free), and a decorative track underneath keeps the react-bits look:
// it thickens on hover/focus and stretches like rubber when dragged past an
// end (decay() below), springing back on release. Reduced motion keeps the
// thickening as a plain state change and drops the stretch.

import "@/components/elastic-slider.css"

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react"
import {
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent,
  useRef,
  useState,
} from "react"

import { isReducedMotion } from "@/lib/isReducedMotion"
import { cn } from "@/lib/utils"
import { VOLUME_MAX, VOLUME_MIN, VOLUME_STEP } from "@/lib/volume"
import { useGlobalStates } from "@/providers/global-state-provider"

// Furthest the track stretches past an end, in px (react-bits' value).
const MAX_OVERFLOW = 50

type ElasticSliderProps = {
  value: number
  setValue: (value: number) => void
  /** Accessible name; the slider draws no label of its own. */
  label: string
  min?: number
  max?: number
  /** One ←/→ press (dragging is continuous). */
  keyStep?: number
  className?: string
}

function ElasticSlider({
  value,
  setValue,
  label,
  min = VOLUME_MIN,
  max = VOLUME_MAX,
  keyStep = VOLUME_STEP,
  className,
}: ElasticSliderProps) {
  const { animationPref } = useGlobalStates()
  const reduced = isReducedMotion(animationPref, useReducedMotion())
  const [dragging, setDragging] = useState(false)
  const width = useRef(1)
  const overflow = useMotionValue(0)
  const origin = useMotionValue("left")
  const scaleX = useTransform(overflow, (past) => 1 + past / width.current)
  const scaleY = useTransform(overflow, [0, MAX_OVERFLOW], [1, 0.8])
  const percent = max === min ? 0 : ((value - min) / (max - min)) * 100
  const clamp = (next: number) => Math.min(max, Math.max(min, next))

  const onChange = (event: ChangeEvent<HTMLInputElement>) =>
    setValue(Number(event.currentTarget.value))

  // ←/→ move by `keyStep`; ↑/↓, Home/End and Page keys stay native.
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const direction = horizontalStep(event.key)
    if (direction === 0) return
    event.preventDefault()
    setValue(clamp(value + direction * keyStep))
  }

  const onPointerDown = (event: PointerEvent<HTMLInputElement>) => {
    width.current = event.currentTarget.getBoundingClientRect().width
    // Keep the moves coming once the pointer leaves the slider, for the stretch.
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
  }

  const onPointerMove = (event: PointerEvent<HTMLInputElement>) => {
    if (reduced || event.buttons === 0) return
    const { left, right } = event.currentTarget.getBoundingClientRect()
    const past =
      event.clientX < left
        ? left - event.clientX
        : Math.max(0, event.clientX - right)
    origin.set(event.clientX < (left + right) / 2 ? "right" : "left")
    overflow.jump(decay(past, MAX_OVERFLOW))
  }

  const release = () => {
    setDragging(false)
    if (overflow.get() !== 0)
      animate(overflow, 0, { bounce: 0.5, type: "spring" })
  }

  return (
    <div
      className={cn("elastic-slider", className)}
      data-dragging={dragging}
      data-reduced={reduced}
      style={{ "--elastic-percent": `${percent}%` }}
    >
      <motion.span
        aria-hidden="true"
        className="elastic-track"
        style={{ scaleX, scaleY, transformOrigin: origin }}
      />
      <input
        aria-label={label}
        aria-valuetext={`${Math.round(value)}%`}
        className="elastic-input"
        max={max}
        min={min}
        onChange={onChange}
        onKeyDown={onKeyDown}
        onLostPointerCapture={release}
        onPointerCancel={release}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        step={1}
        type="range"
        value={value}
      />
      <span aria-hidden="true" className="elastic-value">
        {Math.round(value)}
      </span>
    </div>
  )
}

function horizontalStep(key: string): -1 | 0 | 1 {
  if (key === "ArrowLeft") return -1
  if (key === "ArrowRight") return 1
  return 0
}

/** Rubber-band falloff: grows with `value` but never past `max`. */
function decay(value: number, max: number): number {
  if (max === 0) return 0
  const entry = value / max
  const sigmoid = 2 * (1 / (1 + Math.exp(-entry)) - 0.5)
  return sigmoid * max
}

export { ElasticSlider, type ElasticSliderProps }

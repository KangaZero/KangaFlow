"use client"

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The home-page nudge toward /environment (design: env-nudge mockup, variant
// A · Corner bubble). A shadow of the neko sits in the bottom-right corner
// with a speech bubble: an opener, then a random tease every 10 s.
//
// - "Show me →" is a plain link. Visiting /environment sets the visited flag
//   (components/niri/environment-view.tsx), and the nudge never comes back.
// - "Not now", Delete in the bubble, or dropping the cat on the trash dismiss
//   it for this visit (sessionStorage).
// - The cat can be put anywhere: drag it, tap it and then tap a spot (WCAG
//   2.5.7: a single-pointer way to move it), or focus it and use the arrow
//   keys. The spot is saved in localStorage and the bubble opens toward the
//   middle of the screen (bubbleSide).
// - One neko: while this is mounted, the roaming oneko steps aside (CSS, in
//   components/environment-nudge.css). The parked shadow IS the neko.
//
// It is an <aside> (a complementary landmark), not a dialog: it never takes
// focus, blocks nothing and has no Esc contract. Like a toast, it is
// something the visitor can reach, not something that interrupts them.
//
// The logic is pure and lives in lib/environment-nudge; the placement maths
// is CSS (components/environment-nudge.css). This file wires events to state.

import "@/components/environment-nudge.css"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import {
  bagAfterOpener,
  bubbleSide,
  DRAG_THRESHOLD_PX,
  isNudgeEligible,
  isOverTrash,
  type NekoPosition,
  NUDGE_APPEAR_MS,
  NUDGE_FLAG_ON,
  NUDGE_LINE_MS,
  NUDGE_STORAGE_KEYS,
  type NudgeLine,
  nextLine,
  openerFor,
  type Point,
  parseNekoPosition,
  quadrantOf,
  roundNekoPosition,
  toNekoPosition,
} from "@/lib/environment-nudge"
import { useOsReducedMotion } from "@/lib/hooks/use-os-reduced-motion"
import { useStoredString } from "@/lib/hooks/use-safe-storage"
import { interpolate } from "@/lib/i18n"
import { isReducedMotion } from "@/lib/isReducedMotion"
import {
  ONEKO_SHEET_GRID,
  ONEKO_SPRITE_SHEET,
  type SpriteName,
  spriteCell,
} from "@/lib/oneko-sprites"
import { hrefForRoute, PAGE, pageFromPathname } from "@/lib/pages"
import { safeLocalStorage, safeSessionStorage } from "@/lib/safe-storage"
import { playSfx } from "@/lib/sfx/play"
import { Z_LAYERS } from "@/lib/z-order"
import { useGlobalStates } from "@/providers/global-state-provider"
import { useLocale } from "@/providers/locale-provider"

/** Sprite frame length while idling, matching lib/oneko's pace. */
const SPRITE_FRAME_MS = 220
/** How long a reaction pose (alert, scratch) holds before idling again. */
const POSE_HOLD_MS = 1300
/** Per-frame chance of an idle scratch. */
const SCRATCH_CHANCE = 0.08
/** Arrow-key step for moving the cat; Shift moves four steps. */
const ARROW_STEP_PX = 16
/** A live-region message is cleared after this, once it has been read. */
const ANNOUNCE_CLEAR_MS = 1000
/** The header's Environment link (site-header.tsx), where focus goes on dismiss. */
const ENVIRONMENT_LINK_SELECTOR = '[data-nav-link="environment"]'

const ARROW_STEPS = {
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
} as const satisfies Record<string, readonly [number, number]>

type ArrowKey = keyof typeof ARROW_STEPS

function isArrowKey(key: string): key is ArrowKey {
  return Object.hasOwn(ARROW_STEPS, key)
}

/** idle: resting · drag: in the hand · carry: tapped, waiting for a spot · trash: on its way out. */
type NudgePhase = "carry" | "drag" | "idle" | "trash"

interface LineState {
  readonly bag: readonly number[]
  readonly line: NudgeLine
}

interface DragGesture {
  moved: boolean
  readonly pointerId: number
  readonly startX: number
  readonly startY: number
}

/** The viewport as `position: fixed` percentages see it (no scrollbar). */
function viewportSize(): { height: number; width: number } {
  const { clientHeight, clientWidth } = document.documentElement
  return { height: clientHeight, width: clientWidth }
}

function centreOf(rect: DOMRect): Point {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

function parseStoredPosition(raw: string | null): NekoPosition | null {
  if (raw === null) return null
  try {
    return parseNekoPosition(JSON.parse(raw))
  } catch {
    return null
  }
}

/**
 * Mounts the nudge on the home page, NUDGE_APPEAR_MS after the title intro
 * closes, while the Environment page is unvisited and the nudge has not been
 * dismissed this visit.
 */
export function EnvironmentNudge(): React.JSX.Element | null {
  const pathname = usePathname()
  const { isIntroComplete } = useGlobalStates()
  const visited = useStoredString(NUDGE_STORAGE_KEYS.visited) === NUDGE_FLAG_ON
  const dismissedThisSession =
    useStoredString(NUDGE_STORAGE_KEYS.dismissed, safeSessionStorage) ===
    NUDGE_FLAG_ON
  const eligible = isNudgeEligible({
    dismissedThisSession,
    introComplete: isIntroComplete,
    onHome: pageFromPathname(pathname) === PAGE.home.name,
    visited,
  })

  const [appeared, setAppeared] = useState(false)
  // Losing eligibility resets the delay, so a later return waits again.
  if (!eligible && appeared) setAppeared(false)

  useEffect(() => {
    if (!eligible) return
    const timer = window.setTimeout(() => setAppeared(true), NUDGE_APPEAR_MS)
    return () => window.clearTimeout(timer)
  }, [eligible])

  return eligible && appeared ? <NudgeCat /> : null
}

function NudgeCat(): React.JSX.Element {
  const { locale, translate } = useLocale()
  const {
    animationPref,
    isCommandPaletteOpen,
    isSettingsOpen,
    isTerminalOpen,
  } = useGlobalStates()
  const motionAllowed = !isReducedMotion(animationPref, useOsReducedMotion())
  const overlayOpen = isCommandPaletteOpen || isSettingsOpen || isTerminalOpen
  const headingId = useId()

  const storedPosition = useStoredString(NUDGE_STORAGE_KEYS.position)
  const position = useMemo(
    () => parseStoredPosition(storedPosition),
    [storedPosition]
  )
  const side = position === null ? null : bubbleSide(position)

  // Read once, before this mount marks the cat as seen.
  const [returning] = useState(
    () => safeLocalStorage.getItem(NUDGE_STORAGE_KEYS.seen) === NUDGE_FLAG_ON
  )
  const [lines, setLines] = useState<LineState>(() => {
    const opener = openerFor(returning)
    return { bag: bagAfterOpener(opener, Math.random), line: opener }
  })
  const [phase, setPhase] = useState<NudgePhase>("idle")
  const [pose, setPose] = useState<SpriteName>("idle")
  const [frame, setFrame] = useState(0)
  const [overTrash, setOverTrash] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focusWithin, setFocusWithin] = useState(false)
  const [announcement, setAnnouncement] = useState("")

  const nudgeRef = useRef<HTMLElement>(null)
  const catRef = useRef<HTMLButtonElement>(null)
  const trashRef = useRef<HTMLDivElement>(null)
  const binRef = useRef<HTMLSpanElement>(null)
  const gestureRef = useRef<DragGesture | null>(null)
  const offsetRef = useRef<Point>({ x: 0, y: 0 })

  useEffect(() => {
    safeLocalStorage.setItem(NUDGE_STORAGE_KEYS.seen, NUDGE_FLAG_ON)
  }, [])

  // The bubble's height is the one size CSS cannot know; the placement clamp
  // needs it to keep a tall bubble on screen.
  useLayoutEffect(() => {
    const nudge = nudgeRef.current
    if (!nudge) return
    const observer = new ResizeObserver(([entry]) => {
      const height = entry?.borderBoxSize[0]?.blockSize
      if (height !== undefined) {
        nudge.style.setProperty("--nudge-h", `${height}px`)
      }
    })
    observer.observe(nudge)
    return () => observer.disconnect()
  }, [])

  // A new line every NUDGE_LINE_MS, paused while it is being read or used
  // (WCAG 2.2.2). Any line change restarts the clock.
  const linesPaused = hovered || focusWithin || phase !== "idle" || overlayOpen
  useEffect(() => {
    if (linesPaused) return
    const timer = window.setInterval(() => {
      if (document.hidden) return
      setLines(nextLine(lines.bag, lines.line, Math.random))
    }, NUDGE_LINE_MS)
    return () => window.clearInterval(timer)
  }, [lines, linesPaused])

  const scratchNow = useEffectEvent(() => {
    if (pose === "idle" && Math.random() < SCRATCH_CHANCE)
      setPose("scratchSelf")
  })
  const spriteTicking = motionAllowed && phase === "idle" && !overlayOpen
  useEffect(() => {
    if (!spriteTicking) return
    const timer = window.setInterval(() => {
      setFrame((current) => current + 1)
      scratchNow()
    }, SPRITE_FRAME_MS)
    return () => window.clearInterval(timer)
  }, [spriteTicking])

  useEffect(() => {
    if (phase !== "idle" || pose === "idle") return
    const timer = window.setTimeout(() => setPose("idle"), POSE_HOLD_MS)
    return () => window.clearTimeout(timer)
  }, [phase, pose])

  useEffect(() => {
    if (announcement === "") return
    const timer = window.setTimeout(
      () => setAnnouncement(""),
      ANNOUNCE_CLEAR_MS
    )
    return () => window.clearTimeout(timer)
  }, [announcement])

  function setOffset(offset: Point): void {
    offsetRef.current = offset
    catRef.current?.style.setProperty("--drag-x", `${offset.x}px`)
    catRef.current?.style.setProperty("--drag-y", `${offset.y}px`)
  }

  function say(line: NudgeLine): void {
    setLines((current) => ({ ...current, line }))
  }

  function showNextLine(): void {
    setLines(nextLine(lines.bag, lines.line, Math.random))
  }

  /** The cat's centre on screen, where it is drawn (drag offset included). */
  function catCentre(): Point | null {
    const cat = catRef.current
    return cat ? centreOf(cat.getBoundingClientRect()) : null
  }

  function putDown(point: Point, { quiet = false } = {}): void {
    const next = toNekoPosition(point, viewportSize())
    gestureRef.current = null
    setOffset({ x: 0, y: 0 })
    setOverTrash(false)
    setPhase("idle")
    safeLocalStorage.setJson(
      NUDGE_STORAGE_KEYS.position,
      roundNekoPosition(next)
    )
    setAnnouncement(
      interpolate(translate("environmentNudge.movedTo"), {
        place: translate(`environmentNudge.places.${quadrantOf(next)}`),
      })
    )
    if (quiet) return
    setPose("scratchSelf")
    say("settled")
    playSfx("boop")
  }

  function pickUp(): void {
    setPhase("carry")
    setPose("alert")
    say("whereTo")
  }

  function cancelCarry(): void {
    setPhase("idle")
    setPose("idle")
    showNextLine()
  }

  function startTrash(): void {
    // Focus inside the nudge is about to be hidden (the bubble hides in
    // flight, which blurs it) and then unmounted: hand it to the header link
    // the nudge was pointing at, now. Focus elsewhere is left alone.
    if (nudgeRef.current?.contains(document.activeElement)) {
      document
        .querySelector<HTMLElement>(ENVIRONMENT_LINK_SELECTOR)
        ?.focus({ preventScroll: true })
    }
    gestureRef.current = null
    setOverTrash(true)
    setPose("scratchWallS")
    setPhase("trash")
  }

  const finishTrash = useEffectEvent(() => {
    playSfx("oneko-dismiss")
    safeSessionStorage.setItem(NUDGE_STORAGE_KEYS.dismissed, NUDGE_FLAG_ON)
  })

  // Into the bin: fly the cat to its centre (a CSS transition, so it is
  // skipped with motion off), wait for the flight and the bin's gulp, then
  // dismiss. Runs after commit so the transition rule is already in place.
  useLayoutEffect(() => {
    if (phase !== "trash") return
    const cat = catRef.current
    const bin = binRef.current
    const trash = trashRef.current
    if (!(cat && bin && trash)) return
    const from = centreOf(cat.getBoundingClientRect())
    const to = centreOf(bin.getBoundingClientRect())
    const offset = offsetRef.current
    offsetRef.current = {
      x: offset.x + to.x - from.x,
      y: offset.y + to.y - from.y,
    }
    cat.style.setProperty("--drag-x", `${offsetRef.current.x}px`)
    cat.style.setProperty("--drag-y", `${offsetRef.current.y}px`)
    cat.style.setProperty("--cat-scale", "0")

    let cancelled = false
    const running = [
      ...cat.getAnimations(),
      ...trash.getAnimations({ subtree: true }),
    ].map((animation) => animation.finished)
    void Promise.allSettled(running).then(() => {
      if (!cancelled) finishTrash()
    })
    return () => {
      cancelled = true
    }
  }, [phase])

  // Tap-to-place: while the cat is held, a layer under the nudge catches the
  // next tap (see the placement layer below). Esc lets go.
  const cancelCarryOnEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape") cancelCarry()
  })
  useEffect(() => {
    if (phase !== "carry") return
    const onKeyDown = (event: KeyboardEvent): void => cancelCarryOnEscape(event)
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [phase])

  function onPlaceClick(event: ReactMouseEvent<HTMLDivElement>): void {
    putDown({ x: event.clientX, y: event.clientY })
  }

  function onCatPointerDown(event: ReactPointerEvent<HTMLButtonElement>): void {
    if (event.button !== 0 || !(phase === "idle" || phase === "carry")) return
    // No focus ring or text selection from grabbing the cat.
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    gestureRef.current = {
      moved: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    }
    setPose("alert")
  }

  function onCatPointerMove(event: ReactPointerEvent<HTMLButtonElement>): void {
    const gesture = gestureRef.current
    if (gesture?.pointerId !== event.pointerId) return
    const offset = {
      x: event.clientX - gesture.startX,
      y: event.clientY - gesture.startY,
    }
    if (!gesture.moved) {
      if (Math.hypot(offset.x, offset.y) < DRAG_THRESHOLD_PX) return
      gesture.moved = true
      setPhase("drag")
      setPose("scratchWallS")
    }
    setOffset(offset)
    const bin = binRef.current
    setOverTrash(
      bin !== null &&
        isOverTrash(
          { x: event.clientX, y: event.clientY },
          bin.getBoundingClientRect()
        )
    )
  }

  function onCatPointerUp(event: ReactPointerEvent<HTMLButtonElement>): void {
    const gesture = gestureRef.current
    if (gesture?.pointerId !== event.pointerId) return
    gestureRef.current = null
    if (!gesture.moved) {
      if (phase === "carry") cancelCarry()
      else pickUp()
      return
    }
    // Re-test on release: the last move's render may not have landed yet.
    const bin = binRef.current
    const point = { x: event.clientX, y: event.clientY }
    if (bin && isOverTrash(point, bin.getBoundingClientRect())) {
      startTrash()
      return
    }
    const centre = catCentre()
    if (centre) putDown(centre)
  }

  /** pointercancel, or capture lost without a pointerup: put it back. */
  function onCatPointerLost(event: ReactPointerEvent<HTMLButtonElement>): void {
    if (gestureRef.current?.pointerId !== event.pointerId) return
    gestureRef.current = null
    setOffset({ x: 0, y: 0 })
    setOverTrash(false)
    setPhase("idle")
    setPose("idle")
  }

  function onCatKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>): void {
    if (phase !== "idle" || !isArrowKey(event.key)) return
    event.preventDefault()
    const centre = catCentre()
    if (!centre) return
    const [stepX, stepY] = ARROW_STEPS[event.key]
    const step = event.shiftKey ? ARROW_STEP_PX * 4 : ARROW_STEP_PX
    putDown(
      { x: centre.x + stepX * step, y: centre.y + stepY * step },
      { quiet: true }
    )
  }

  function onBubbleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>): void {
    if (phase !== "idle") return
    if (event.key !== "Delete" && event.key !== "Backspace") return
    event.preventDefault()
    startTrash()
  }

  function onFocusOut(event: ReactFocusEvent<HTMLElement>): void {
    const next = event.relatedTarget
    if (next instanceof Node && event.currentTarget.contains(next)) return
    setFocusWithin(false)
  }

  function perkUp(): void {
    if (phase === "idle") setPose("alert")
  }

  const poolLines = translate("environmentNudge.lines")
  const lineText =
    typeof lines.line === "number"
      ? (poolLines[lines.line] ?? "")
      : translate(`environmentNudge.${lines.line}`)
  const [column, row] = spriteCell(pose, frame)

  return (
    <>
      <div
        aria-hidden="true"
        className="env-nudge-trash"
        data-over={overTrash ? "" : undefined}
        data-phase={phase}
        hidden={overlayOpen}
        ref={trashRef}
        style={{ zIndex: Z_LAYERS.nudge }}
      >
        <span className="env-nudge-bin" ref={binRef}>
          {/* lucide trash-2 (ISC), split so the lid can tip open */}
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <g className="env-nudge-lid">
              <path d="M3 6h18" />
              <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </g>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
          </svg>
        </span>
        <span className="env-nudge-trash-label">
          {translate(
            overTrash ? "environmentNudge.letGo" : "environmentNudge.trash"
          )}
        </span>
      </div>

      {/* The placement layer: while the cat is held, it covers the page under
          the nudge, so the next tap lands here instead of on whatever is
          beneath (a link would navigate; bubble-wipe would even replay it).
          Pointer-only: keyboard users move the cat with the arrow keys. */}
      {phase === "carry" ? (
        <div
          aria-hidden="true"
          className="env-nudge-place"
          onClick={onPlaceClick}
          style={{ zIndex: Z_LAYERS.nudge }}
        />
      ) : null}

      <aside
        aria-labelledby={headingId}
        className="env-nudge"
        data-below={side?.below ? "" : undefined}
        data-left={side?.left ? "" : undefined}
        data-phase={phase}
        data-placed={position === null ? undefined : ""}
        hidden={overlayOpen}
        onBlur={onFocusOut}
        onFocus={() => setFocusWithin(true)}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        ref={nudgeRef}
        style={{
          "--neko-x": position?.x,
          "--neko-y": position?.y,
          zIndex: Z_LAYERS.nudge,
        }}
      >
        {/* biome-ignore lint/a11y/noStaticElementInteractions: Delete here is a shortcut for the visible "Not now" button (aria-keyshortcuts). */}
        <div className="env-nudge-bubble" onKeyDown={onBubbleKeyDown}>
          <h2 className="env-nudge-who" id={headingId}>
            {translate("environmentNudge.who")}
            <span className="sr-only">
              {translate("environmentNudge.headingRest")}
            </span>
          </h2>
          <p className="env-nudge-line">
            <span>{lineText}</span>
            <button
              aria-label={translate("environmentNudge.next")}
              className="env-nudge-next"
              onClick={showNextLine}
              type="button"
            >
              <span aria-hidden="true">▸</span>
            </button>
          </p>
          <div className="env-nudge-actions">
            <Link
              className="env-nudge-go"
              href={hrefForRoute(locale, PAGE.environment.route)}
              onFocus={perkUp}
              onPointerEnter={perkUp}
            >
              <span>{translate("environmentNudge.show")}</span>
            </Link>
            <button
              aria-keyshortcuts="Delete Backspace"
              className="env-nudge-dismiss"
              onClick={startTrash}
              type="button"
            >
              {translate("environmentNudge.notNow")}
            </button>
          </div>
        </div>
        <div className="env-nudge-cat-row">
          <button
            aria-label={translate("environmentNudge.moveCat")}
            className="env-nudge-cat"
            onKeyDown={onCatKeyDown}
            onLostPointerCapture={onCatPointerLost}
            onPointerCancel={onCatPointerLost}
            onPointerDown={onCatPointerDown}
            onPointerMove={onCatPointerMove}
            onPointerUp={onCatPointerUp}
            ref={catRef}
            style={{
              "--sheet-columns": ONEKO_SHEET_GRID.columns,
              "--sheet-rows": ONEKO_SHEET_GRID.rows,
              "--sprite-col": column,
              "--sprite-row": row,
              "--sprite-sheet": `url(${ONEKO_SPRITE_SHEET})`,
            }}
            type="button"
          />
        </div>
      </aside>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </>
  )
}

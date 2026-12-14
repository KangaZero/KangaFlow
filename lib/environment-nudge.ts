// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The home-page nudge toward /environment: a shadow neko in a corner says one
// line every few seconds until the visitor goes to the Environment page, waves
// it off, or drops it in the trash. It can also be dragged (or tap-placed) to
// any spot, which is remembered.
//
// This module is the logic only, kept pure so it can be unit-tested without a
// DOM: storage keys, timings, which line comes next, which side the bubble
// takes and how a spot is checked and named. Turning a spot into a box on
// screen (clamped inside the viewport) is CSS: components/environment-nudge.css.

/**
 * Storage keys the nudge owns. `visited` is set by the Environment page itself;
 * `seen` changes the opener to "you're back"; `dismissed` lives in
 * sessionStorage, so "Not now" lasts for this visit only.
 */
export const NUDGE_STORAGE_KEYS = {
  dismissed: "kangaflow:environmentNudgeDismissed",
  position: "kangaflow:nekoPosition",
  seen: "kangaflow:environmentNudgeSeen",
  visited: "kangaflow:environmentPageVisited",
} as const

/** Stored value of the boolean flags above. */
export const NUDGE_FLAG_ON = "true"

/** Delay between the title intro closing and the cat appearing. */
export const NUDGE_APPEAR_MS = 1200
/** How long each line stays before the next one (paused on hover/focus). */
export const NUDGE_LINE_MS = 10_000
/** Extra reach around the trash bin, so a near-miss still counts. */
export const TRASH_SLOP_PX = 24
/** Movement under this is a tap (pick up / put down), not a drag. */
export const DRAG_THRESHOLD_PX = 4
/** Size of the tease-line pool in every locale (`environmentNudge.lines`). */
export const NUDGE_LINE_COUNT = 10

/**
 * One-off lines that are not part of the rotating pool. Keys of
 * `environmentNudge.*` in the dictionaries.
 */
export type NudgeRemark = "settled" | "welcomeBack" | "whereTo"

/**
 * What the bubble says: an index into the pool, or a one-off remark. Kept as a
 * key rather than text, so a locale switch re-says the same line.
 */
export type NudgeLine = number | NudgeRemark

/** The cat's centre as fractions (0–1) of the viewport. */
export interface NekoPosition {
  readonly x: number
  readonly y: number
}

export interface Point {
  readonly x: number
  readonly y: number
}

export interface Size {
  readonly height: number
  readonly width: number
}

export interface Rect {
  readonly bottom: number
  readonly left: number
  readonly right: number
  readonly top: number
}

/** Source of randomness in [0, 1); injected so tests can seed it. */
export type RandomSource = () => number

export interface NudgeEligibility {
  readonly dismissedThisSession: boolean
  readonly introComplete: boolean
  readonly onHome: boolean
  readonly visited: boolean
}

/** Whether the nudge may mount at all. Overlays only hide it, not unmount it. */
export function isNudgeEligible({
  dismissedThisSession,
  introComplete,
  onHome,
  visited,
}: NudgeEligibility): boolean {
  return onHome && introComplete && !visited && !dismissedThisSession
}

/** First line of a visit: the tease, or "you're back" once the cat was seen. */
export function openerFor(returning: boolean): NudgeLine {
  return returning ? "welcomeBack" : 0
}

/**
 * A freshly shuffled pool (Fisher–Yates). If the shuffle would start with the
 * line that was just shown, that line is swapped to the end, so a refill never
 * repeats it back to back.
 */
export function shuffledPool(
  last: NudgeLine | null,
  random: RandomSource,
  count: number = NUDGE_LINE_COUNT
): number[] {
  const pool = Array.from({ length: count }, (_, index) => index)
  for (let index = pool.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1))
    const current = pool[index]
    const other = pool[swap]
    if (current === undefined || other === undefined) continue
    pool[index] = other
    pool[swap] = current
  }
  const first = pool[0]
  const lastIndex = pool.length - 1
  const tail = pool[lastIndex]
  if (first !== undefined && first === last && tail !== undefined) {
    pool[0] = tail
    pool[lastIndex] = first
  }
  return pool
}

export interface LineDraw {
  /** What is left to draw before the next refill. */
  readonly bag: readonly number[]
  readonly line: number
}

/**
 * The next pool line (a shuffle bag). Every line is shown once before any
 * repeats, and never the same one twice in a row, across refills too.
 */
export function nextLine(
  bag: readonly number[],
  last: NudgeLine | null,
  random: RandomSource,
  count: number = NUDGE_LINE_COUNT
): LineDraw {
  const source = bag.length > 0 ? bag : shuffledPool(last, random, count)
  const [line = 0, ...rest] = source
  return { bag: rest, line }
}

/** The bag to start from after the opener, without the opener in it. */
export function bagAfterOpener(
  opener: NudgeLine,
  random: RandomSource,
  count: number = NUDGE_LINE_COUNT
): number[] {
  return shuffledPool(opener, random, count).filter((line) => line !== opener)
}

/** Whether a pointer is over the trash bin, give or take `slop` pixels. */
export function isOverTrash(
  point: Point,
  bin: Rect,
  slop: number = TRASH_SLOP_PX
): boolean {
  return (
    point.x >= bin.left - slop &&
    point.x <= bin.right + slop &&
    point.y >= bin.top - slop &&
    point.y <= bin.bottom + slop
  )
}

function clampUnit(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

/**
 * Runtime guard for the saved spot. Storage is untrusted (an older build,
 * an extension, a hand edit), so anything but two finite numbers is "no spot"
 * and out-of-range numbers are clamped back on screen.
 */
export function parseNekoPosition(raw: unknown): NekoPosition | null {
  if (!isRecord(raw)) return null
  const { x, y } = raw
  if (typeof x !== "number" || typeof y !== "number") return null
  if (!(Number.isFinite(x) && Number.isFinite(y))) return null
  return { x: clampUnit(x), y: clampUnit(y) }
}

/** Rounds a spot for storage: four decimals is well under a pixel. */
export function roundNekoPosition({ x, y }: NekoPosition): NekoPosition {
  return { x: Number(x.toFixed(4)), y: Number(y.toFixed(4)) }
}

/** A viewport point as a spot (fractions, clamped on screen). */
export function toNekoPosition(point: Point, viewport: Size): NekoPosition {
  return {
    x: clampUnit(point.x / viewport.width),
    y: clampUnit(point.y / viewport.height),
  }
}

export interface BubbleSide {
  /** The bubble sits under the cat (top of the screen: no room above). */
  readonly below: boolean
  /** The bubble lines up with the cat's left edge (left half of the screen). */
  readonly left: boolean
}

/** Upper share of the viewport where the bubble flips below the cat. */
const BUBBLE_BELOW_UNDER = 0.45

/**
 * Which side of the cat the bubble takes: a quadrant rule, so it always opens
 * toward the middle of the screen, where there is room for it.
 */
export function bubbleSide(position: NekoPosition): BubbleSide {
  return { below: position.y < BUBBLE_BELOW_UNDER, left: position.x < 0.5 }
}

/** Screen quarter a spot is in; keys of `environmentNudge.places`. */
export type NekoQuadrant = "bottomLeft" | "bottomRight" | "topLeft" | "topRight"

/** The quarter a spot is in, for the "neko moved to the …" announcement. */
export function quadrantOf({ x, y }: NekoPosition): NekoQuadrant {
  const vertical = y < 0.5 ? "top" : "bottom"
  return `${vertical}${x < 0.5 ? "Left" : "Right"}`
}

"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The title screen's live score (html-ui-plan "E1 · Staff", live): the
// arrangement's right hand written out on the staff as it plays, with its
// tempo marks, phrase slurs, dynamics, expression words and pedalling. The engraving is pure and laid out
// once (lib/intro/score.ts, from lib/intro/melody.ts); this component only
// draws it and keeps it on time.
//
// The recording is the clock. The whole piece is one wide track; a single
// Web Animation slides it one full width over the piece's length, so the
// compositor scrolls it and position = time. While the music plays, one rAF
// loop reads the element's time, puts the animation back on it when they
// drift apart (a seek, the loop point, a stall), lights the sounding notes
// and pops each dynamic as the playhead reaches it (all but the opening one,
// which is printed, not played).
//
// Page mode (motion off, or the Motion keycap): no scrolling. The staff shows
// a page of whole bars at a time and only the lit notes move, so the score
// still follows the music without motion.

import {
  type AnimationEvent,
  memo,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react"

import type { IntroMusic } from "@/hooks/use-intro-music"
import {
  BARS,
  BASS,
  MELODY,
  PHRASES,
  SCORE_LENGTH,
  SEGMENTS,
  WORDS,
} from "@/lib/intro/melody"
import {
  latestAt,
  layoutScore,
  pageStarts,
  SCORE_SPS,
  SCORE_VIEW,
  type ScoreChunk,
  type Shape,
  type ShapeClass,
  scoreViewBox,
  sectionAt,
  soundingAt,
  systemStart,
} from "@/lib/intro/score"

const LAYOUT = layoutScore({
  bars: BARS,
  bass: BASS,
  length: SCORE_LENGTH,
  melody: MELODY,
  phrases: PHRASES,
  segments: SEGMENTS,
  words: WORDS,
})

/** The opening dynamic is printed, not played: it never pops or hides. */
const OPENING_DYNAMIC = 0

/** The animation is put back on the recording past this drift (ms). */
const RESYNC_MS = 40
/** A clock that has not moved for this long (ms) while playing is stalled. */
const STALL_MS = 150
/** The visible share of the roll a page may fill (its right edge fades). */
const PAGE_FILL = 0.86 * 0.95

function ShapeView({
  as,
  shape,
}: {
  /** A class other than the shape's own (the dynamic's pop copy). */
  as?: "dy-pop"
  shape: Shape
}) {
  const className: ShapeClass | "dy-pop" = as ?? shape.className
  switch (shape.kind) {
    case "circle":
      return (
        <circle className={className} cx={shape.cx} cy={shape.cy} r={shape.r} />
      )
    case "ellipse":
      return (
        <ellipse
          className={shape.open ? `${className} open` : className}
          cx={shape.cx}
          cy={shape.cy}
          rx={shape.rx}
          ry={shape.ry}
        />
      )
    case "line":
      return (
        <line
          className={className}
          x1={shape.x1}
          x2={shape.x2}
          y1={shape.y1}
          y2={shape.y2}
        />
      )
    case "path":
      return <path className={className} d={shape.d} />
    case "text":
      return (
        <text
          className={className}
          fontSize={shape.size}
          textAnchor={shape.anchor === "end" ? "end" : undefined}
          x={shape.x}
          y={shape.y}
        >
          {shape.text}
        </text>
      )
    default:
      return shape satisfies never
  }
}

function Shapes({ shapes }: { shapes: readonly Shape[] }) {
  return shapes.map((shape, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a fixed engraving; the list never reorders.
    <ShapeView key={i} shape={shape} />
  ))
}

/**
 * One section of the piece. User units are staff spaces (x = seconds × sps).
 * Onsets are `.n` groups and dynamics `.dy-mark` groups, both in time order,
 * so the loop finds them by index. Only the sounding section and its
 * neighbours are displayed, so the browser never paints the whole strip.
 */
const Chunk = memo(function Chunk({
  chunk,
  off,
}: {
  chunk: ScoreChunk
  off: boolean
}) {
  return (
    <svg
      aria-hidden="true"
      className={off ? "e-chunk off" : "e-chunk"}
      style={{ "--w": chunk.width, "--x0": chunk.x0 }}
      viewBox={scoreViewBox(chunk.x0, chunk.width)}
    >
      <Shapes shapes={chunk.shapes} />
      {chunk.onsets.map((onset) => (
        <g className="n" key={onset.index}>
          <Shapes shapes={onset.shapes} />
        </g>
      ))}
      {chunk.dynamics.map((mark) => (
        <g className="dy-mark" key={mark.index}>
          <ShapeView shape={mark.shape} />
          {/* The pop: a copy that springs up and floats off when reached. */}
          {mark.index === OPENING_DYNAMIC ? null : (
            <ShapeView as="dy-pop" shape={mark.shape} />
          )}
        </g>
      ))}
    </svg>
  )
})

type Clock = {
  on: Set<number>
  dynamic: number
  pages: number[]
  pageAt: number
  /** Seconds between a page's first bar and the playhead's place. */
  lead: number
  lastTime: number
  lastAdvance: number
}

// .on = sounding; .was = just released (its accent fades out once). An
// animation on release, not a colour transition: a transition would also fire
// on every note whenever the theme changes currentColor.
function light(notes: readonly Element[], c: Clock, next: Set<number>): void {
  for (const i of c.on)
    if (!next.has(i)) notes[i]?.classList.replace("on", "was")
  for (const i of next)
    if (!c.on.has(i)) {
      notes[i]?.classList.remove("was")
      notes[i]?.classList.add("on")
    }
  c.on = next
}

// .now = the dynamic in force: reaching it plays its pop (CSS), and the pop's
// end makes it .hit. .hit = fired: not displayed. Every mark behind the
// playhead has fired; every mark ahead of it is fresh again, so a seek back
// brings marks back. The opening dynamic takes no part.
function reach(marks: readonly Element[], c: Clock, index: number): void {
  if (index === c.dynamic) return
  for (const [i, mark] of marks.entries()) {
    if (i === OPENING_DYNAMIC) continue
    mark.classList.toggle("hit", i < index)
    mark.classList.toggle("now", i === index)
  }
  c.dynamic = index
}

/** Plays a mark's pop again (the class comes off for one style pass). */
function replay(mark: Element | undefined): void {
  const pop = mark?.querySelector(".dy-pop")
  if (!(mark && pop)) return
  mark.classList.remove("now", "hit")
  void getComputedStyle(pop).animationName
  mark.classList.add("now")
}

/** A pop that has played out hides its mark (`animationend` bubbles here). */
function hideFired(event: AnimationEvent<HTMLElement>): void {
  if (event.animationName !== "intro-dynamic-pop") return
  if (event.target instanceof Element)
    event.target.closest(".dy-mark")?.classList.add("hit")
}

/** Within this many seconds after a dynamic, pressing play pops it again. */
const FRESH_DYNAMIC_S = 0.5

type ScoreParts = {
  readonly score: HTMLElement
  readonly roll: HTMLElement
  readonly sig: HTMLElement
  readonly track: HTMLElement
}

/** Page mode's geometry: where pages start, and how far left of the playhead. */
function measure({ roll, score, sig, track }: ScoreParts, c: Clock): void {
  const gap = score.getBoundingClientRect().height / 4
  if (gap <= 0) return
  const pxps = SCORE_SPS * gap
  const sigEnd = sig.offsetLeft + sig.offsetWidth
  c.lead = (track.offsetLeft - sigEnd - gap) / pxps
  c.pages = pageStarts(
    LAYOUT.barTimes,
    (roll.clientWidth * PAGE_FILL - sigEnd) / pxps
  )
  c.pageAt = -1
}

export function IntroScore({
  music,
  paged,
}: {
  music: IntroMusic
  /** No scrolling: motion off or paused. */
  paged: boolean
}) {
  const [section, setSection] = useState(() =>
    sectionAt(LAYOUT.sections, music.position)
  )
  const scoreRef = useRef<HTMLDivElement>(null)
  const rollRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const sigRef = useRef<HTMLDivElement>(null)
  const anim = useRef<Animation | null>(null)
  const notes = useRef<Element[]>([])
  const marks = useRef<Element[]>([])
  const clock = useRef<Clock>({
    dynamic: -1,
    lastAdvance: 0,
    lastTime: -1,
    lead: 0,
    on: new Set(),
    pageAt: -1,
    pages: [0],
  })

  // `at`: a known time (a seek while paused); otherwise the element's own.
  const sync = useEffectEvent((force: boolean, at?: number): void => {
    const animation = anim.current
    if (!animation) return
    const c = clock.current
    const now = performance.now()
    const t = Math.min(Math.max(at ?? music.currentTime(), 0), LAYOUT.length)
    if (t !== c.lastTime) {
      c.lastTime = t
      c.lastAdvance = now
    }
    if (paged) {
      const start = c.pages[latestAt(c.pages, t)] ?? 0
      if (force || start !== c.pageAt) {
        c.pageAt = start
        animation.pause()
        animation.currentTime = (start + c.lead) * 1000
      }
    } else {
      const running =
        music.playing && now - c.lastAdvance < STALL_MS && t < LAYOUT.length
      const want = t * 1000
      if (force || Math.abs(Number(animation.currentTime) - want) > RESYNC_MS)
        animation.currentTime = want
      if (running && animation.playState !== "running") animation.play()
      if (!running && animation.playState === "running") animation.pause()
    }
    light(notes.current, c, soundingAt(LAYOUT.starts, LAYOUT.ends, t))
    reach(marks.current, c, latestAt(LAYOUT.dynamicTimes, t))
    setSection(sectionAt(LAYOUT.sections, t))
  })

  // One animation for the whole piece, paused until the clock runs it.
  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    notes.current = [...track.querySelectorAll(".n")]
    marks.current = [...track.querySelectorAll(".dy-mark")]
    const animation = track.animate(
      [{ translate: "0 0" }, { translate: "-100% 0" }],
      { duration: LAYOUT.length * 1000, easing: "linear", fill: "both" }
    )
    animation.pause()
    anim.current = animation
    sync(true)
    return () => {
      animation.cancel()
      anim.current = null
    }
  }, [])

  // Page geometry follows the roll's size (a layout read on resize, not a
  // per-frame one; nothing animates from it).
  useEffect(() => {
    const score = scoreRef.current
    const roll = rollRef.current
    const sig = sigRef.current
    const track = trackRef.current
    if (!(paged && score && roll && sig && track)) {
      sync(true)
      return
    }
    const observer = new ResizeObserver(() => {
      measure({ roll, score, sig, track }, clock.current)
      sync(true)
    })
    observer.observe(roll)
    return () => observer.disconnect()
  }, [paged])

  // Starting on a dynamic (the top of the piece, a chapter start) pops it
  // again: it was reached while paused, before anyone was watching.
  const popFresh = useEffectEvent((): void => {
    const t = music.currentTime()
    const index = latestAt(LAYOUT.dynamicTimes, t)
    const at = LAYOUT.dynamicTimes[index]
    if (
      index !== OPENING_DYNAMIC &&
      at !== undefined &&
      t - at < FRESH_DYNAMIC_S
    ) {
      replay(marks.current[index])
      clock.current.dynamic = index
    }
  })

  // The loop runs only while the music plays.
  const { playing, position } = music
  useEffect(() => {
    if (!playing) return
    popFresh()
    let frame = 0
    const tick = (): void => {
      frame = requestAnimationFrame(tick)
      sync(false)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      sync(true)
    }
  }, [playing])

  // Paused: follow seeks from the deck.
  useEffect(() => {
    if (!playing) sync(true, position)
  }, [playing, position])

  const current = LAYOUT.sections[section] ?? LAYOUT.sections[0]

  return (
    <div
      className="e-score"
      data-paged={paged ? "" : undefined}
      data-playing={playing ? "" : undefined}
      ref={scoreRef}
      style={{
        "--score-above": SCORE_VIEW.above,
        "--score-below": SCORE_VIEW.below,
        "--score-len": LAYOUT.length,
        "--score-sps": SCORE_SPS,
      }}
    >
      <div className="e-lines" />
      <div className="e-roll" ref={rollRef}>
        <div className="e-track" onAnimationEnd={hideFired} ref={trackRef}>
          {LAYOUT.chunks.map((chunk) => (
            <Chunk
              chunk={chunk}
              key={chunk.section}
              off={Math.abs(chunk.section - section) > 1}
            />
          ))}
        </div>
      </div>
      <div className="e-sig" ref={sigRef}>
        {current ? (
          // Keyed by section, so a key or clef change fades in afresh.
          <svg aria-hidden="true" key={section} viewBox={scoreViewBox(0, 10)}>
            <Shapes shapes={systemStart(current)} />
          </svg>
        ) : null}
      </div>
      <i className="e-head" />
    </div>
  )
}

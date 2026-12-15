"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The title screen's background (html-ui-plan "E1 · Staff", decorative):
// the theme's own slab as the ground, a faint strip of the site's motifs
// drifting up, a staff whose notes flow right to left, and the avatar's
// silhouette inking in, waist-deep, with watercolour edges.
//
// Deterministic and server-rendered: no randomness, so the static HTML paints
// the same scene React hydrates. Every loop is CSS (title-intro.css, motion
// layer), so motion off shows the still pose and the Motion keycap pauses it.
// The one script-driven value is --intro-swell: while the music plays, the
// notes lift with its loudness (useIntroLevels); at rest it is 1.

import { EighthNote, EighthNotes } from "lucide-react"
import { type CSSProperties, useId, useRef } from "react"

import { useIntroLevels } from "@/hooks/use-intro-levels"
import type { IntroMusic } from "@/hooks/use-intro-music"
import { withBasePath } from "@/lib/base-path"
import type { Band } from "@/lib/intro/levels"

/**
 * The avatar silhouette (public/images/avatar.png), traced once with potrace
 * from its alpha channel. Potrace's space is y-up at half scale, hence the
 * flip. It becomes a CSS mask, so each theme can paint the figure its own way
 * (gradient ink, a halo, terminal scanlines).
 */
const FIGURE_PATH =
  "M513 793 c-9 -4 -20 -10 -26 -14 -5 -3 -17 -10 -25 -15 -34 -20 -45 -43 -35 -80 6 -25 6 -34 -1 -36 -11 -4 -13 -20 -4 -47 7 -20 9 -23 15 -23 13 0 21 -56 10 -68 -1 -2 -5 -10 -8 -18 -6 -15 -6 -15 -19 -22 -18 -9 -46 -19 -67 -24 -32 -7 -65 -31 -75 -53 -8 -18 -16 -65 -24 -145 -1 -13 -3 -34 -5 -47 -3 -23 -6 -55 -12 -108 -3 -29 -7 -76 -7 -86 l0 -7 257 0 c243 0 257 0 257 3 0 4 -4 32 -9 67 -2 13 -3 47 -4 105 -2 163 -7 196 -34 222 -18 18 -26 23 -54 34 -43 17 -58 26 -61 35 -1 5 -4 14 -6 20 -8 19 -7 33 5 50 5 7 10 15 10 17 1 2 3 3 5 3 8 0 11 4 21 24 11 23 13 33 8 42 -3 6 -3 6 6 24 17 33 17 46 -1 87 -17 42 -22 46 -42 38 -3 -1 -5 1 -9 10 -10 21 -35 25 -66 12z"
const FIGURE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><g transform="translate(0 512) scale(.5 -.5)"><path d="${FIGURE_PATH}"/></g></svg>`
/** A data URL, so the mask paints with the static HTML (no fetch, no gap). */
const FIGURE_MASK = `url("data:image/svg+xml,${encodeURIComponent(FIGURE_SVG)}")`

/** The KangaZero signature, the footer's own trademark file, as a mask. */
const SIGNATURE_MASK = `url("${withBasePath("/trademarks/kanga-zero.svg")}")`

/** Decorative glyphs; "3/4" and "KF" are drawn as type (artwork, not copy). */
type Glyph = "3/4" | "beam" | "chevron" | "KF" | "key" | "note" | "signature"

/** [glyph, x %, y %, size (× --unit), rotation (deg)] */
type Motif = readonly [
  glyph: Glyph,
  x: number,
  y: number,
  size: number,
  turn: number,
]

/** One tile of the motif strip; drawn twice, so the drift loops seamlessly. */
const MOTIFS = [
  ["note", 3, 4, 1.2, -14],
  ["signature", 16, 10, 2.6, -8],
  ["3/4", 36, 3, 1, 10],
  ["key", 6, 27, 1.1, 14],
  ["beam", 25, 31, 1.5, -6],
  ["chevron", 44, 22, 1.2, -10],
  ["note", 15, 50, 0.9, 18],
  ["KF", 33, 47, 1.3, -12],
  ["3/4", 2, 66, 1.1, -4],
  ["beam", 21, 72, 1.2, 12],
  ["key", 42, 66, 0.8, -18],
  ["signature", 4, 86, 2, 6],
  ["note", 31, 88, 1.1, -10],
  ["chevron", 48, 82, 0.8, 8],
] as const satisfies readonly Motif[]

/** [glyph, x %, staff position in half-steps from the top line, accent?] */
type StaffNote = readonly [
  glyph: Extract<Glyph, "beam" | "note">,
  x: number,
  step: number,
  accent: boolean,
]

/** One tile of the staff's notes; drawn twice, like the motifs. */
const STAFF_NOTES = [
  ["note", 3, 6, false],
  ["note", 12, 4, true],
  ["beam", 21, 3, false],
  ["note", 32, 5, false],
  ["note", 40, 2, true],
  ["beam", 51, 4, false],
  ["note", 62, 7, false],
  ["note", 70, 3, true],
  ["beam", 79, 5, false],
  ["note", 90, 1, false],
] as const satisfies readonly StaffNote[]

/** The swell follows the piano's whole body, as one band. */
const SWELL_BANDS = [[60, 4000]] as const satisfies readonly Band[]
const SWELL_GAIN = 2

function GlyphMark({
  className,
  glyph,
  style,
}: {
  className: string
  glyph: Glyph
  style: CSSProperties
}) {
  switch (glyph) {
    case "note":
      return (
        <EighthNote className={className} strokeWidth={1.6} style={style} />
      )
    case "beam":
      return (
        <EighthNotes className={className} strokeWidth={1.6} style={style} />
      )
    case "key":
      return (
        <svg
          aria-hidden="true"
          className={className}
          style={style}
          viewBox="0 0 24 24"
        >
          <rect
            fill="none"
            height="18"
            rx="3"
            stroke="currentColor"
            strokeWidth="1.4"
            width="20"
            x="2"
            y="3"
          />
          <rect
            fill="currentColor"
            height="10"
            rx="1.5"
            width="14"
            x="5"
            y="5"
          />
        </svg>
      )
    case "chevron":
      return (
        <svg
          aria-hidden="true"
          className={className}
          style={style}
          viewBox="0 0 24 24"
        >
          <path d="M5 6h17l-3 12H2z" fill="currentColor" />
        </svg>
      )
    case "signature":
      return <i className={`${className} mo-signature`} style={style} />
    case "3/4":
    case "KF":
      return (
        <span className={`${className} mo-text`} style={style}>
          {glyph}
        </span>
      )
    default:
      return glyph satisfies never
  }
}

function MotifTile() {
  return (
    <div className="e-tile">
      {MOTIFS.map(([glyph, x, y, size, turn]) => (
        <GlyphMark
          className="mo"
          glyph={glyph}
          key={`${glyph}-${x}-${y}`}
          style={{
            "--r": `${turn}deg`,
            "--s": size,
            "--x": `${x}%`,
            "--y": `${y}%`,
          }}
        />
      ))}
    </div>
  )
}

function NotesTile() {
  return (
    <div className="e-notes-tile">
      {STAFF_NOTES.map(([glyph, x, step, accent]) => (
        <GlyphMark
          className={accent ? "nt hi" : "nt"}
          glyph={glyph}
          key={x}
          style={{ "--p": step, "--x": `${x}%` }}
        />
      ))}
    </div>
  )
}

export function IntroScene({
  music,
  swellOn,
}: {
  music: IntroMusic
  /** Motion allowed and not paused; the music's own state is checked too. */
  swellOn: boolean
}) {
  // One title screen at a time, but a per-instance id keeps filter
  // references honest if that ever changes.
  const filterId = useId()
  const swell = useRef<HTMLDivElement>(null)

  useIntroLevels(music, {
    bands: SWELL_BANDS,
    enabled: swellOn,
    gain: SWELL_GAIN,
    onLevels: ([level = 1]) => {
      swell.current?.style.setProperty("--intro-swell", level.toFixed(3))
    },
    onRest: () => {
      swell.current?.style.removeProperty("--intro-swell")
    },
  })

  return (
    <div
      aria-hidden="true"
      className="scene"
      style={{
        "--fig-filter": `url("#${filterId}")`,
        "--fig-mask": FIGURE_MASK,
        "--sig-mask": SIGNATURE_MASK,
      }}
    >
      <svg aria-hidden="true" className="e-defs">
        {/* Watercolour edges. sRGB: linearRGB bands the dark theme's ink. */}
        <filter
          colorInterpolationFilters="sRGB"
          height="110%"
          id={filterId}
          width="110%"
          x="-5%"
          y="-5%"
        >
          <feTurbulence
            baseFrequency="0.035"
            numOctaves={3}
            result="noise"
            seed={7}
            type="fractalNoise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale={9}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
      <div className="e-ground" />
      <div className="e-motifs">
        <div className="e-strip">
          <MotifTile />
          <MotifTile />
        </div>
      </div>
      <div className="e-staff">
        <div className="e-notes sw" ref={swell}>
          <div className="e-notes-track">
            <NotesTile />
            <NotesTile />
          </div>
        </div>
      </div>
      <div className="e-subject">
        <div className="e-figure">
          <i className="bloom" />
          <i className="ink" />
        </div>
      </div>
    </div>
  )
}

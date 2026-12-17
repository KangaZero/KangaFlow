// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The orb cursor (Settings → Display → Cursor): a glossy orb in the theme's
// --qa-hi with one image per CSS `cursor` keyword. Pure: builds the SVGs and
// the stylesheet text; components/orb-cursor.tsx resolves the colours and
// installs the sheet.
//
// How a cursor reaches an element: every rule says `cursor: var(--cursor-<kw>)`
// (Tailwind: `cursor-(--cursor-<kw>)`). globals.css defines each token as its
// plain keyword (the System setting, and the first paint before hydration);
// the Custom setting adopts a stylesheet that redefines them as orb images.
// An SVG inside `url()` cannot read the page's custom properties, which is why
// the colours are resolved in JS and baked into each image.

/**
 * Every CSS `cursor` keyword except `none` (which draws nothing), in MDN's
 * order. `auto` is a token too: System keeps the UA's choice (I-beam over
 * text), Custom draws the default orb.
 */
export const CURSOR_KEYWORDS = [
  "auto",
  "default",
  "context-menu",
  "help",
  "pointer",
  "progress",
  "wait",
  "cell",
  "crosshair",
  "text",
  "vertical-text",
  "alias",
  "copy",
  "move",
  "no-drop",
  "not-allowed",
  "grab",
  "grabbing",
  "all-scroll",
  "col-resize",
  "row-resize",
  "n-resize",
  "e-resize",
  "s-resize",
  "w-resize",
  "ne-resize",
  "nw-resize",
  "se-resize",
  "sw-resize",
  "ew-resize",
  "ns-resize",
  "nesw-resize",
  "nwse-resize",
  "zoom-in",
  "zoom-out",
] as const
export type CursorKeyword = (typeof CURSOR_KEYWORDS)[number]

/** Tokens that swap to a pressed image while the mouse button is down. */
export const PRESSED_KEYWORDS = [
  "auto",
  "default",
  "pointer",
] as const satisfies readonly CursorKeyword[]
type PressedKeyword = (typeof PRESSED_KEYWORDS)[number]

/** One drawing per keyword (`auto` reuses `default`) plus the pressed pair. */
export type OrbGlyph =
  | Exclude<CursorKeyword, "auto">
  | "pressed"
  | "pointer-pressed"

const PRESSED_GLYPH = {
  auto: "pressed",
  default: "pressed",
  pointer: "pointer-pressed",
} as const satisfies Record<PressedKeyword, OrbGlyph>

export function glyphFor(keyword: CursorKeyword): OrbGlyph {
  return keyword === "auto" ? "default" : keyword
}

/** Colours, as CSS (expressions before resolving, computed values after). */
export type OrbPalette = {
  /** Destructive slash and badge (not-allowed, no-drop). */
  readonly bad: string
  /** Body core, lower left. */
  readonly deep: string
  /** Overlay strokes: rings, arrows, ticks. */
  readonly gold: string
  /** The disabled body (not-allowed). */
  readonly grey: string
  readonly greyLight: string
  /** Body mid-tone: the theme accent. */
  readonly hi: string
  /** Body rim highlight and halo centre. */
  readonly light: string
  /** Outline under every stroke, so glyphs read on any background. */
  readonly rim: string
}

/**
 * The palette as CSS for a given accent (`var(--qa-hi)`, or the desktop's
 * accent colour). Mixes with neutrals use `in oklab`: `in oklch` tints
 * low-chroma tokens red in Chromium (see CLAUDE.md, rule 2a).
 */
export function paletteExpressions(accent: string): OrbPalette {
  return {
    bad: "var(--destructive)",
    deep: `color-mix(in oklab, ${accent} 70%, black)`,
    gold: "var(--qa-gold)",
    grey: `color-mix(in oklab, var(--muted-foreground) 75%, ${accent})`,
    greyLight: "color-mix(in oklab, var(--muted-foreground) 40%, white)",
    hi: accent,
    light: `color-mix(in oklab, ${accent} 40%, white)`,
    rim: `color-mix(in oklab, ${accent} 32%, black)`,
  }
}

export function mapPalette(
  palette: OrbPalette,
  map: (css: string) => string
): OrbPalette {
  return {
    bad: map(palette.bad),
    deep: map(palette.deep),
    gold: map(palette.gold),
    grey: map(palette.grey),
    greyLight: map(palette.greyLight),
    hi: map(palette.hi),
    light: map(palette.light),
    rim: map(palette.rim),
  }
}

export type OrbTuning = {
  /** Halo strength, 0–1. */
  readonly glow: number
  /** Trail halo catch-up per frame, 0–1 (lower = lazier). */
  readonly lag: number
  /** Cursor image edge in px (browsers ignore images over 128; 32 is the norm). */
  readonly size: number
  /** Number of trail dots. */
  readonly trail: number
}

/** The mockup's tuning defaults (variant C: native orb + glow trail). */
export const ORB_TUNING = {
  glow: 0.6,
  lag: 0.3,
  size: 32,
  trail: 8,
} as const satisfies OrbTuning

// ── SVG drawing, on a 32-unit grid with the hotspot at the centre ──

const CENTRE = 16

const round = (value: number): number => Math.round(value * 100) / 100

function polar(degrees: number, radius: number): readonly [number, number] {
  const radians = (degrees * Math.PI) / 180
  return [
    round(CENTRE + radius * Math.cos(radians)),
    round(CENTRE + radius * Math.sin(radians)),
  ]
}

function arcPath(from: number, to: number, radius: number): string {
  const [x0, y0] = polar(from, radius)
  const [x1, y1] = polar(to, radius)
  const largeArc = to - from > 180 ? 1 : 0
  return `M${x0} ${y0} A${radius} ${radius} 0 ${largeArc} 1 ${x1} ${y1}`
}

// A horizontal arrow pointing right; the resize glyphs rotate it.
const ARROW_ONE_WAY = "M19 16 H27.5 M24 12.5 L27.5 16 L24 19.5"
const ARROW_TWO_WAY =
  "M4.5 16 H27.5 M8 12.5 L4.5 16 L8 19.5 M24 12.5 L27.5 16 L24 19.5"
const SPLIT_BARS = "M14 8 V24 M18 8 V24"
const SPLIT_ARROWS =
  "M18 16 H27.5 M24 12.5 L27.5 16 L24 19.5 M14 16 H4.5 M8 12.5 L4.5 16 L8 19.5"
const MOVE_ARROWS =
  "M16 4.5 V27.5 M4.5 16 H27.5 M13 7.5 L16 4.5 L19 7.5 M13 24.5 L16 27.5 L19 24.5 M7.5 13 L4.5 16 L7.5 19 M24.5 13 L27.5 16 L24.5 19"

/** Drawing helpers bound to one palette. */
function drawKit(palette: OrbPalette) {
  const outline = (path: string, colour: string, width = 1.6): string =>
    `<path d='${path}' fill='none' stroke='${palette.rim}' stroke-width='${round(width + 1.8)}' stroke-linecap='round' stroke-linejoin='round'/>` +
    `<path d='${path}' fill='none' stroke='${colour}' stroke-width='${width}' stroke-linecap='round' stroke-linejoin='round'/>`
  const plainStroke = (path: string, colour: string, width: number): string =>
    `<path d='${path}' fill='none' stroke='${colour}' stroke-width='${width}' stroke-linecap='round' stroke-linejoin='round'/>`
  const shine = (radius: number): string =>
    `<path d='${arcPath(-100, 5, Math.max(1.5, radius - 1.9))}' fill='none' stroke='white' stroke-opacity='.88' stroke-width='${round(Math.max(0.9, radius / 6))}' stroke-linecap='round'/>`
  const rotate = (degrees: number, art: string): string =>
    degrees === 0 ? art : `<g transform='rotate(${degrees} 16 16)'>${art}</g>`
  return {
    /** A small gold disc at the lower right carrying a sub-glyph. */
    badge: (fill: string, art: string): string =>
      `<circle cx='24.5' cy='24.5' r='6' fill='${fill}' stroke='${palette.rim}' stroke-width='1'/>${art}`,
    body: (radius: number): string =>
      `<circle cx='16' cy='16' r='${radius}' fill='url(#b)' stroke='${palette.rim}' stroke-width='1'/>${shine(radius)}`,
    dots: (radius: number): string =>
      [45, 135, 225, 315]
        .map((degrees) => {
          const [x, y] = polar(degrees, radius)
          return `<circle cx='${x}' cy='${y}' r='1.4' fill='${palette.gold}' stroke='${palette.rim}' stroke-width='.9'/>`
        })
        .join(""),
    ellipse: (rx: number, ry: number): string =>
      `<ellipse cx='16' cy='16.6' rx='${rx}' ry='${ry}' fill='url(#b)' stroke='${palette.rim}' stroke-width='1'/>${shine(ry)}`,
    halo: (radius = 15.5): string =>
      `<circle cx='16' cy='16' r='${radius}' fill='url(#h)'/>`,
    outline,
    palette,
    plainStroke,
    ring: (radius: number): string =>
      `<circle cx='16' cy='16' r='${radius}' fill='none' stroke='${palette.rim}' stroke-width='3.2'/>` +
      `<circle cx='16' cy='16' r='${radius}' fill='none' stroke='${palette.gold}' stroke-width='1.6'/>`,
    rotate,
    spot: (cx: number, cy: number, radius: number, fill: string): string =>
      `<circle cx='${cx}' cy='${cy}' r='${radius}' fill='${fill}'/>`,
    ticks: (radius: number): string =>
      [0, 90, 180, 270]
        .map((degrees) => {
          const [x0, y0] = polar(degrees, radius)
          const [x1, y1] = polar(degrees - 18, radius - 3.2)
          const [x2, y2] = polar(degrees + 18, radius - 3.2)
          return `<polygon points='${x0},${y0} ${x1},${y1} ${x2},${y2}' fill='${palette.gold}' stroke='${palette.rim}' stroke-width='.9' stroke-linejoin='round'/>`
        })
        .join(""),
    waitRing: (radius: number): string =>
      `<circle cx='16' cy='16' r='${radius}' fill='none' stroke='${palette.rim}' stroke-width='3.7' stroke-dasharray='6.6 3.3'/>` +
      `<circle cx='16' cy='16' r='${radius}' fill='none' stroke='${palette.gold}' stroke-width='1.9' stroke-dasharray='6.6 3.3'/>`,
  }
}
type DrawKit = ReturnType<typeof drawKit>

const resizeOneWay =
  (degrees: number) =>
  (d: DrawKit): string =>
    d.halo() +
    d.rotate(degrees, d.outline(ARROW_ONE_WAY, d.palette.gold)) +
    d.body(5.2)
const resizeTwoWay =
  (degrees: number) =>
  (d: DrawKit): string =>
    d.halo() +
    d.rotate(degrees, d.outline(ARROW_TWO_WAY, d.palette.gold)) +
    d.body(4.2)
const resizeSplit =
  (degrees: number) =>
  (d: DrawKit): string =>
    d.halo() +
    d.rotate(
      degrees,
      d.outline(SPLIT_BARS, d.palette.hi) +
        d.outline(SPLIT_ARROWS, d.palette.gold)
    )

/**
 * The art for every glyph. A `Record` over `OrbGlyph`, so a keyword added to
 * CURSOR_KEYWORDS without a drawing fails the typecheck.
 */
const GLYPH_ART = {
  alias: (d) =>
    d.halo() +
    d.body(7.5) +
    d.badge(
      d.palette.gold,
      d.plainStroke(
        "M21.9 27 C21.9 23.8 23.4 22.4 26.6 22.4 M24.6 20.5 L26.7 22.4 L24.6 24.3",
        d.palette.rim,
        1.3
      )
    ),
  "all-scroll": (d) => d.halo() + d.ticks(15.2) + d.dots(11.5) + d.body(5.5),
  cell: (d) =>
    d.halo(12) +
    d.outline("M16 7.5 V24.5 M7.5 16 H24.5", d.palette.light, 3.6) +
    d.body(2.8),
  "col-resize": resizeSplit(0),
  "context-menu": (d) =>
    d.halo() +
    d.body(7.5) +
    d.badge(
      d.palette.gold,
      d.plainStroke(
        "M22 22.4 H27 M22 24.5 H27 M22 26.6 H27",
        d.palette.rim,
        1.1
      )
    ),
  copy: (d) =>
    d.halo() +
    d.body(7.5) +
    d.badge(
      d.palette.gold,
      d.plainStroke("M24.5 21.6 V27.4 M21.6 24.5 H27.4", d.palette.rim, 1.5)
    ),
  crosshair: (d) =>
    d.halo(10) +
    d.outline(
      "M16 3.5 V11 M16 21 V28.5 M3.5 16 H11 M21 16 H28.5",
      d.palette.light,
      1.4
    ) +
    d.body(3.2),
  default: (d) => d.halo() + d.body(8.5),
  "e-resize": resizeOneWay(0),
  "ew-resize": resizeTwoWay(0),
  grab: (d) => d.halo() + d.ticks(15) + d.body(7.5),
  grabbing: (d) => d.halo() + d.ticks(13) + d.ellipse(9.6, 6.8),
  help: (d) =>
    d.halo() +
    d.body(7.5) +
    d.badge(
      d.palette.gold,
      d.plainStroke(
        "M22.7 23 A1.9 1.9 0 1 1 25.3 24.75 C24.75 24.97 24.5 25.35 24.5 25.9",
        d.palette.rim,
        1.4
      ) + d.spot(24.5, 28.1, 0.8, d.palette.rim)
    ),
  move: (d) =>
    d.halo() + d.outline(MOVE_ARROWS, d.palette.gold, 1.5) + d.body(4.5),
  "n-resize": resizeOneWay(270),
  "ne-resize": resizeOneWay(315),
  "nesw-resize": resizeTwoWay(135),
  "no-drop": (d) =>
    d.halo() +
    d.body(7.5) +
    d.badge(
      d.palette.bad,
      `<circle cx='24.5' cy='24.5' r='3' fill='none' stroke='white' stroke-width='1.3'/>` +
        d.plainStroke("M22.4 26.6 L26.6 22.4", "white", 1.3)
    ),
  "not-allowed": (d) =>
    d.halo() +
    d.body(8.5) +
    d.outline("M10.6 21.4 L21.4 10.6", d.palette.bad, 2.1),
  "ns-resize": resizeTwoWay(90),
  "nw-resize": resizeOneWay(225),
  "nwse-resize": resizeTwoWay(45),
  pointer: (d) => d.halo() + d.ring(12.6) + d.body(8),
  "pointer-pressed": (d) => d.halo() + d.ring(11.4) + d.body(9.6),
  pressed: (d) => d.halo() + d.body(10.5),
  progress: (d) =>
    d.halo() +
    d.outline(arcPath(-90, 40, 12.6), d.palette.gold, 1.9) +
    d.body(7.5),
  "row-resize": resizeSplit(90),
  "s-resize": resizeOneWay(90),
  "se-resize": resizeOneWay(45),
  "sw-resize": resizeOneWay(135),
  text: (d) =>
    d.halo(11) +
    d.outline(
      "M12.5 6.5 H19.5 M16 6.5 V25.5 M12.5 25.5 H19.5",
      d.palette.hi,
      1.8
    ),
  "vertical-text": (d) =>
    d.halo(11) +
    d.outline(
      "M6.5 12.5 V19.5 M6.5 16 H25.5 M25.5 12.5 V19.5",
      d.palette.hi,
      1.8
    ),
  "w-resize": resizeOneWay(180),
  wait: (d) => d.halo() + d.waitRing(12.6) + d.body(7.5),
  "zoom-in": (d) =>
    d.halo() +
    d.body(9.2) +
    d.plainStroke("M16 11.6 V20.4 M11.6 16 H20.4", d.palette.rim, 2.3),
  "zoom-out": (d) =>
    d.halo() +
    d.body(9.2) +
    d.plainStroke("M11.6 16 H20.4", d.palette.rim, 2.3),
} as const satisfies Record<OrbGlyph, (d: DrawKit) => string>

/** One glyph as a standalone SVG document, `size` px square. */
export function orbSvg(
  glyph: OrbGlyph,
  palette: OrbPalette,
  tuning: Pick<OrbTuning, "glow" | "size">
): string {
  const pressed = glyph === "pressed" || glyph === "pointer-pressed"
  const glow = pressed ? Math.min(1, tuning.glow * 1.35) : tuning.glow
  // Disabled: the body goes grey so the slash reads as "not this".
  const grey = glyph === "not-allowed"
  const core = grey ? palette.grey : palette.deep
  const mid = grey ? palette.grey : palette.hi
  const edge = grey ? palette.greyLight : palette.light
  const defs =
    "<defs>" +
    `<radialGradient id='h'><stop offset='.3' stop-color='${edge}' stop-opacity='${round(0.8 * glow)}'/><stop offset='1' stop-color='${mid}' stop-opacity='0'/></radialGradient>` +
    `<radialGradient id='b' cx='.38' cy='.64' r='.75'><stop offset='0' stop-color='${core}'/><stop offset='.62' stop-color='${mid}'/><stop offset='1' stop-color='${edge}'/></radialGradient>` +
    "</defs>"
  const art = GLYPH_ART[glyph](drawKit(palette))
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${tuning.size}' height='${tuning.size}' viewBox='0 0 32 32'>${defs}${art}</svg>`
}

/** A `cursor` value: the orb image, its centre hotspot, then the keyword. */
export function orbCursorValue(
  keyword: CursorKeyword,
  glyph: OrbGlyph,
  palette: OrbPalette,
  tuning: Pick<OrbTuning, "glow" | "size">
): string {
  const hotspot = Math.round(tuning.size / 2)
  const image = encodeURIComponent(orbSvg(glyph, palette, tuning))
  return `url("data:image/svg+xml,${image}") ${hotspot} ${hotspot}, ${keyword}`
}

/**
 * The stylesheet the Custom setting adopts: every `--cursor-*` token as an
 * orb, and the pressed images while any mouse button is down (`:active`
 * matches the root whenever something in the page is being pressed). Forced
 * colours keep the system cursors, which follow the OS contrast settings.
 */
export function orbCursorSheet(
  palette: OrbPalette,
  tuning: Pick<OrbTuning, "glow" | "size">
): string {
  const resting = CURSOR_KEYWORDS.map(
    (keyword) =>
      `--cursor-${keyword}: ${orbCursorValue(keyword, glyphFor(keyword), palette, tuning)};`
  ).join("\n")
  const pressed = PRESSED_KEYWORDS.map(
    (keyword) =>
      `--cursor-${keyword}: ${orbCursorValue(keyword, PRESSED_GLYPH[keyword], palette, tuning)};`
  ).join("\n")
  return `@media not (forced-colors: active) {\n:root {\n${resting}\n}\n:root:active {\n${pressed}\n}\n}`
}

// ── The trail (decorative layer behind the native cursor) ──

export type TrailDot = {
  readonly diameter: number
  readonly id: string
  readonly opacity: number
}

/** Trail dots, head first: each smaller and fainter than the one before. */
export function trailDots(tuning: OrbTuning): readonly TrailDot[] {
  return Array.from({ length: tuning.trail }, (_, index) => {
    const progress = index / Math.max(1, tuning.trail)
    return {
      diameter: round(tuning.size * 0.5 * (1 - progress * 0.6)),
      id: `dot-${index}`,
      opacity: round((1 - progress) * 0.55 * tuning.glow + 0.05),
    }
  })
}

/** Sizes of the halo and press ripple, and the halo's colour strength. */
export function trailMetrics(tuning: OrbTuning): {
  readonly glowPercent: number
  readonly halo: number
  readonly ripple: number
} {
  return {
    glowPercent: Math.round(tuning.glow * 75),
    halo: Math.round(tuning.size * 2.6),
    ripple: Math.round(tuning.size * 1.4),
  }
}

/** One easing step from `from` toward `to` (`rate` 1 = jump there). */
export function follow(from: number, to: number, rate: number): number {
  return from + (to - from) * rate
}

/** The frame the per-frame rates (`lag`, TRAIL_CHASE_RATE) were tuned at. */
export const TUNED_FRAME_MS = 1000 / 60

/**
 * A per-frame rate rescaled to the time that actually passed, so the trail
 * catches up just as fast at 30 Hz, 60 Hz or 144 Hz. Long gaps (a hidden
 * tab, a stalled main thread) are capped so the trail does not teleport.
 */
export function rateFor(perFrameRate: number, elapsedMs: number): number {
  const frames = Math.min(Math.max(elapsedMs, 0), 100) / TUNED_FRAME_MS
  return 1 - (1 - perFrameRate) ** frames
}

/** Dots chase each other at this rate per 60 Hz frame (the halo uses `lag`). */
export const TRAIL_CHASE_RATE = 0.45

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Engraving for the title screen's live score (components/intro/intro-score.tsx):
// the arrangement's right hand (lib/intro/melody.ts) laid out once as plain
// shapes, in staff spaces. x = seconds × SCORE_SPS, so position IS time; y
// counts down from the top staff line (0) to the bottom one (4).
//
// Pure: no DOM, no React. The component renders the shapes and moves a
// playhead; everything a reader sees on the staff is decided here, and tested.

/** Staff spaces per second of music. */
export const SCORE_SPS = 9

/**
 * The window every score SVG draws, in staff spaces above the top line and
 * below the bottom one: 8va brackets and slurs above; ledger notes,
 * dynamics, words and a lowered pedal line below. The CSS sizes the boxes
 * from the same numbers (intro-score.tsx passes them on).
 */
export const SCORE_VIEW = { above: 7, below: 11 } as const

/** A score SVG's viewBox: `width` staff spaces from `x0`, the full window high. */
export function scoreViewBox(x0: number, width: number): string {
  return `${x0} ${-SCORE_VIEW.above} ${width} ${SCORE_VIEW.above + 4 + SCORE_VIEW.below}`
}

export const KEY_FIFTHS = {
  Ab: -4,
  Bb: -2,
  C: 0,
  Cm: -3,
  Dm: -1,
  Eb: -3,
  F: -1,
  Gm: -2,
} as const satisfies Record<string, number>

export type ScoreKey = keyof typeof KEY_FIFTHS
export type Clef = "bass" | "treble"

/** [ms, midi, beats × 100, sounding ms, ornament (1) or tune (0)] */
export type MelodyNote = readonly [
  ms: number,
  midi: number,
  beats: number,
  durMs: number,
  ornament: 0 | 1,
]
// ── Tempo and expression words: the arrangement's own terms ──

/** The words a section's tempo mark may open with. */
export const TEMPO_HEADINGS = [
  "Animato",
  "Brillante",
  "Cadenza",
  "Grandioso",
  "Moderato",
  "Recitativo",
  "Tempestoso",
  "Tempo di valse",
] as const
export type TempoHeading = (typeof TEMPO_HEADINGS)[number]

/**
 * Words under the staff, with their advance width (em) as the score draws
 * them: Fraunces italic 700 (the dynamics' weight, title-intro.css) at its
 * smallest optical size, measured with getComputedTextLength at 100px with
 * opsz pinned to 9 (at the score's own 1.5px the advances round). The layout
 * flows them after a dynamic ("p dolce") without a DOM to measure in.
 */
const WORD_WIDTH = {
  "a tempo": 3.85,
  "accel.": 2.77,
  cantabile: 4.58,
  dolce: 2.56,
  leggierissimo: 6.64,
  leggiero: 4.01,
  morendo: 4.39,
  "rit.": 1.61,
} as const satisfies Record<string, number>
export type ScoreWord = keyof typeof WORD_WIDTH
/** The words the written tempo produces (tempoWords); the plan never names them. */
export type TempoWord = Extract<ScoreWord, "a tempo" | "accel." | "rit.">
/** The words the plan puts on its bars. */
export type ExpressionWord = Exclude<ScoreWord, TempoWord>

/** [ms, mean melody velocity × 100 (null: no melody), written ♩ per minute] */
export type ScoreBar = readonly [
  ms: number,
  velocity: number | null,
  bpm: number,
]
/** [from ms, to ms] */
export type ScorePhrase = readonly [fromMs: number, toMs: number]
/** [ms, key, clef, ♩ per minute, tempo heading] */
export type ScoreSegment = readonly [
  ms: number,
  key: ScoreKey,
  clef: Clef,
  bpm: number,
  heading: TempoHeading | null,
]
/** [ms, word] */
export type ScoreWordRow = readonly [ms: number, word: ExpressionWord]

export type ScoreData = {
  /** The recording's length, in seconds. */
  readonly length: number
  readonly melody: readonly MelodyNote[]
  readonly bars: readonly ScoreBar[]
  /** Downbeat basses, in ms. */
  readonly bass: readonly number[]
  readonly phrases: readonly ScorePhrase[]
  readonly segments: readonly ScoreSegment[]
  readonly words: readonly ScoreWordRow[]
}

export type ScoreSection = {
  readonly t: number
  readonly key: ScoreKey
  readonly clef: Clef
  /** The tempo mark: ♩ per minute, and the word it opens with. */
  readonly bpm: number
  readonly heading: TempoHeading | null
}

// ── Shapes: what the component draws. Class names are the CSS hooks. ──

export type ShapeClass =
  | "ac" // a glyph from the music font (clef, accidental, dynamic, pedal)
  | "bl" // bar line
  | "dy" // dynamic mark
  | "hd" // filled ink (flags, beams, dots)
  | "lg" // ledger line
  | "nh" // notehead
  | "oc" // 8va / 8vb label
  | "ov" // 8va / 8vb dashes
  | "pd" // pedal line
  | "sl" // slur
  | "st" // stem
  | "tm" // tempo mark
  | "ts" // time signature digit
  | "wd" // expression / tempo word

type Common = { readonly className: ShapeClass }
export type Shape =
  | (Common & {
      readonly kind: "circle"
      readonly cx: number
      readonly cy: number
      readonly r: number
    })
  | (Common & {
      readonly kind: "ellipse"
      readonly cx: number
      readonly cy: number
      readonly rx: number
      readonly ry: number
      readonly open: boolean
    })
  | (Common & {
      readonly kind: "line"
      readonly x1: number
      readonly y1: number
      readonly x2: number
      readonly y2: number
    })
  | (Common & { readonly kind: "path"; readonly d: string })
  | (Common & {
      readonly kind: "text"
      readonly x: number
      readonly y: number
      readonly size: number
      readonly text: string
      readonly anchor: "end" | "start"
    })

const r2 = (v: number): number => Math.round(v * 100) / 100

const line = (
  className: ShapeClass,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): Shape => ({
  className,
  kind: "line",
  x1: r2(x1),
  x2: r2(x2),
  y1: r2(y1),
  y2: r2(y2),
})

const text = (
  className: ShapeClass,
  x: number,
  y: number,
  size: number,
  content: string,
  anchor: "end" | "start" = "start"
): Shape => ({
  anchor,
  className,
  kind: "text",
  size: r2(size),
  text: content,
  x: r2(x),
  y: r2(y),
})

const path = (className: ShapeClass, d: string): Shape => ({
  className,
  d,
  kind: "path",
})

// ── Pitch ──

export type Accidental = -1 | 0 | 1

const LETTER_PC = [0, 2, 4, 5, 7, 9, 11] as const
const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3] as const // B E A D G C F
const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6] as const // F C G D A E B

type ClefSpec = {
  /** The glyph's baseline line at full size (Noto Music draws clefs for a staff whose bottom line is the baseline). */
  readonly line: number
  readonly glyph: string
  /** Diatonic step of the top line (C4 = 28). */
  readonly top: number
  /** Where a key signature's flats / sharps sit, in signature order. */
  readonly flats: readonly number[]
  readonly sharps: readonly number[]
}

export const CLEFS = {
  bass: {
    flats: [20, 23, 19, 22, 18, 21, 17],
    glyph: "\u{1D122}",
    line: 1,
    sharps: [24, 21, 25, 22, 19, 23, 20],
    top: 26,
  },
  treble: {
    flats: [34, 37, 33, 36, 32, 35, 31],
    glyph: "\u{1D11E}",
    line: 3,
    sharps: [38, 35, 39, 36, 33, 37, 34],
    top: 38,
  },
} as const satisfies Record<Clef, ClefSpec>

const ACC_GLYPH = { "-1": "♭", "0": "♮", "1": "♯" } as const satisfies Record<
  `${Accidental}`,
  string
>
// Noto Music is not SMuFL-anchored: measured ink (staff spaces at font-size 3)
// puts a flat's bowl / a natural's or sharp's centre this far above the
// baseline, so the glyph drops by it to sit on its note.
const ACC_DY = { "-1": 0.5, "0": 0.4, "1": 0.4 } as const satisfies Record<
  `${Accidental}`,
  number
>

const accKey = (acc: Accidental): `${Accidental}` => `${acc}`

/** The key signature as one accidental per letter (C = 0 … B = 6). */
export function keyAccidentals(key: ScoreKey): readonly Accidental[] {
  const fifths = KEY_FIFTHS[key]
  const order = fifths < 0 ? FLAT_ORDER : SHARP_ORDER
  const sign: Accidental = fifths < 0 ? -1 : 1
  const acc: Accidental[] = [0, 0, 0, 0, 0, 0, 0]
  for (const letter of order.slice(0, Math.abs(fifths))) acc[letter] = sign
  return acc
}

export type Spelling = {
  readonly acc: Accidental
  readonly keyAcc: Accidental
  /** Diatonic step (C4 = 28). */
  readonly step: number
}

/**
 * Pitch → letter + accidental in `key`: the key's own spelling when the note
 * is diatonic, a minor key's raised leading tone next, then a natural, then
 * the key's direction (flats in flat keys).
 */
export function spell(midi: number, key: ScoreKey): Spelling {
  const keyAcc = keyAccidentals(key)
  const fifths = KEY_FIFTHS[key]
  const pc = midi % 12
  const tonic = "CDEFGAB".indexOf(key.charAt(0))
  const tonicPc = ((LETTER_PC[tonic] ?? 0) + (keyAcc[tonic] ?? 0) + 12) % 12
  const leading =
    key.endsWith("m") && pc === (tonicPc + 11) % 12 ? (tonic + 6) % 7 : -1
  let best = { acc: 0 as Accidental, letter: 0, rank: Number.POSITIVE_INFINITY }
  for (const [letter, letterPc] of LETTER_PC.entries()) {
    const raw = ((pc - letterPc + 18) % 12) - 6
    if (raw !== -1 && raw !== 0 && raw !== 1) continue
    const acc: Accidental = raw
    let rank = 4
    if (acc === keyAcc[letter]) rank = 0
    else if (letter === leading) rank = 1
    else if (acc === 0) rank = 2
    else if (Math.sign(acc) === (fifths < 0 ? -1 : 1)) rank = 3
    if (rank < best.rank) best = { acc, letter, rank }
  }
  const octave = Math.floor((midi - best.acc) / 12) - 1
  return {
    acc: best.acc,
    keyAcc: keyAcc[best.letter] ?? 0,
    step: octave * 7 + best.letter,
  }
}

// ── Rhythm ──

export type Rhythm = {
  /** Small (cue size): ornaments and very short notes. */
  readonly cue: boolean
  readonly dot: boolean
  readonly flags: 0 | 1 | 2
  readonly open: boolean
  /** An acciaccatura's slash. */
  readonly slash: boolean
}

/** The written value a note's length in beats reads as. */
export function rhythm(beats: number, ornament: boolean): Rhythm {
  if (ornament)
    return { cue: true, dot: false, flags: 1, open: false, slash: true }
  return {
    cue: beats < 0.3,
    dot:
      beats >= 2.75 ||
      (beats >= 1.4 && beats < 1.9) ||
      (beats >= 0.65 && beats < 0.9),
    flags: beats >= 0.9 ? 0 : beats >= 0.4 ? 1 : 2,
    open: beats >= 1.9,
    slash: false,
  }
}

// ── Dynamics ──

export const DYNAMICS = ["pp", "p", "mp", "mf", "f", "ff"] as const
export type Dynamic = (typeof DYNAMICS)[number]

/**
 * Each dynamic's lowest mean melody velocity (× 100), its glyphs, and where
 * their ink ends (em from the text origin, measured in Noto Music).
 */
const DYNAMIC_SPECS = {
  f: { floor: 82, glyph: "\u{1D191}", right: 0.375 },
  ff: { floor: 100, glyph: "\u{1D191}\u{1D191}", right: 0.665 },
  mf: { floor: 68, glyph: "\u{1D190}\u{1D191}", right: 0.845 },
  mp: { floor: 55, glyph: "\u{1D190}\u{1D18F}", right: 0.815 },
  p: { floor: 38, glyph: "\u{1D18F}", right: 0.345 },
  pp: { floor: 0, glyph: "\u{1D18F}\u{1D18F}", right: 0.715 },
} as const satisfies Record<
  Dynamic,
  { floor: number; glyph: string; right: number }
>
/** How far past a boundary a bar must be before the level moves. */
const DYNAMIC_MARGIN = 3

/** Index into DYNAMICS of the loudest dynamic `velocity` reaches. */
function dynamicIndex(velocity: number): number {
  let index = 0
  for (const [i, level] of DYNAMICS.entries())
    if (velocity >= DYNAMIC_SPECS[level].floor) index = i
  return index
}

/** The dynamic a bar reads as, given the one already in force. */
function nextDynamic(velocity: number, current: number): number {
  const raw = dynamicIndex(velocity)
  if (raw === current) return current
  // Hysteresis: it only moves once the bar is clearly past the boundary.
  const shifted = dynamicIndex(
    velocity + (raw > current ? -DYNAMIC_MARGIN : DYNAMIC_MARGIN)
  )
  return shifted === current ? current : raw
}

export type DynamicMark = { readonly t: number; readonly level: Dynamic }

/**
 * Where the dynamics change: the first bar with melody gets one; after that a
 * new level needs two bars in a row (a single loud bar is an accent, not a
 * new dynamic), unless it jumps two levels or more (subito).
 */
export function dynamicMarks(bars: readonly ScoreBar[]): DynamicMark[] {
  const marks: DynamicMark[] = []
  let current = -1
  // The level one bar has moved to, waiting for a second bar (-1: none).
  let pendingIndex = -1
  let pendingT = 0
  for (const [ms, velocity] of bars) {
    if (velocity === null) continue
    const t = ms / 1000
    if (current < 0) {
      current = dynamicIndex(velocity)
      marks.push({ level: DYNAMICS[current] ?? "mf", t })
      continue
    }
    const next = nextDynamic(velocity, current)
    if (next === current) {
      pendingIndex = -1
      continue
    }
    const confirmed = pendingIndex === next
    if (confirmed || Math.abs(next - current) >= 2) {
      current = next
      marks.push({
        level: DYNAMICS[current] ?? "mf",
        t: confirmed ? pendingT : t,
      })
      pendingIndex = -1
    } else {
      pendingIndex = next
      pendingT = t
    }
  }
  return marks
}

// ── Tempo words ──

/** A bar-to-bar change of the written tempo at least this large is a move, not a breath. */
const TEMPO_STEP = 0.01
/** A move is written once it adds up to this much. */
const TEMPO_WRITTEN = 0.06
/** Back within this of the section's mark reads "a tempo". */
const TEMPO_HOME = 0.02

export type WordMark = { readonly t: number; readonly word: ScoreWord }

/**
 * rit. / accel. where the written tempo moves: bars stepping the same way by
 * 1 % or more each, adding up to 6 % or more, get one word on the first bar
 * that moves. After such a move, the first bar back within 2 % of the
 * section's mark reads "a tempo"; a jump straight back is only that, not an
 * accel. or rit. on the same bar. Each section states its own tempo, so
 * nothing carries across one. Times in seconds.
 */
export function tempoWords(
  bars: readonly ScoreBar[],
  segments: readonly ScoreSegment[]
): WordMark[] {
  const words: WordMark[] = []
  for (const [i, segment] of segments.entries()) {
    const [from, , , mark] = segment
    const to = segments[i + 1]?.[0] ?? Number.POSITIVE_INFINITY
    const inside = bars.filter(([ms]) => ms >= from && ms < to)
    const bpm = (k: number): number => inside[k]?.[2] ?? mark
    const home = (k: number): boolean =>
      Math.abs(bpm(k) / mark - 1) <= TEMPO_HOME
    const write = (k: number, word: ScoreWord): void => {
      const bar = inside[k]
      if (bar) words.push({ t: bar[0] / 1000, word })
    }
    let moved = false
    let homeAt = -1
    let runFrom = 0
    let direction = 0
    const close = (end: number): void => {
      if (direction === 0 || runFrom + 1 === homeAt) return
      if (Math.abs(bpm(end) / bpm(runFrom) - 1) < TEMPO_WRITTEN) return
      write(runFrom + 1, direction > 0 ? "accel." : "rit.")
      moved = true
    }
    for (let k = 1; k < inside.length; k++) {
      const step = bpm(k) / bpm(k - 1) - 1
      let next = 0
      if (step >= TEMPO_STEP) next = 1
      else if (step <= -TEMPO_STEP) next = -1
      if (next !== direction) {
        close(k - 1)
        runFrom = k - 1
        direction = next
      }
      if (moved && home(k) && !home(k - 1)) {
        write(k, "a tempo")
        moved = false
        homeAt = k
      }
    }
    close(inside.length - 1)
  }
  return words.sort((a, b) => a.t - b.t)
}

// ── Pedal ──

/** A held pedal: down at `from`, changed at each of `changes`, up at `to`. */
export type PedalRun = {
  readonly from: number
  readonly changes: readonly number[]
  readonly to: number
}

/** A gap longer than this (seconds) between basses lifts the pedal. */
const PEDAL_GAP = 2.4

/**
 * One pedal per bar, the waltz way: down with each downbeat bass, changed at
 * the next one. Basses close together share one run; a run ends one bar
 * after its last bass and never crosses a section (`breaks`). All in seconds.
 */
export function pedalRuns(
  bass: readonly number[],
  breaks: readonly number[]
): PedalRun[] {
  const runs: PedalRun[] = []
  let run: { from: number; changes: number[]; last: number } | null = null
  const close = (): void => {
    if (run) runs.push({ changes: run.changes, from: run.from, to: run.last })
    run = null
  }
  for (const t of bass) {
    const crosses =
      run !== null &&
      breaks.some((b) => run !== null && b > run.last && b <= t + 0.001)
    if (run === null || crosses || t - run.last > PEDAL_GAP) {
      close()
      run = { changes: [], from: t, last: t }
      continue
    }
    run.changes.push(t)
    run.last = t
  }
  close()
  return runs.map((r) => ({
    ...r,
    // Up just before the bar after the last change (~one bar on).
    to:
      r.changes.length > 0
        ? r.to + (r.to - (r.changes.at(-2) ?? r.from)) * 0.9
        : r.to + 0.9,
  }))
}

// ── Layout ──

type Head = Spelling & { show: Accidental | null }
type Group = {
  t: number
  end: number
  x: number
  ornament: boolean
  section: number
  bar: number
  beat: number
  heads: Head[]
  ys: number[]
  rh: Rhythm
  stem: { end: number; up: boolean }
  beamed: boolean
}

export type ScoreOnset = {
  /** Index into ScoreLayout.starts / ends (time order). */
  readonly index: number
  readonly shapes: readonly Shape[]
}

export type ScoreDynamic = DynamicMark & {
  /** Index into ScoreLayout.dynamicTimes. */
  readonly index: number
  readonly shape: Shape
}

export type ScoreChunk = {
  readonly section: number
  /** Left edge and width, in staff spaces. */
  readonly x0: number
  readonly width: number
  /** Everything static: bar lines, changes, beams, slurs, 8va, words, pedal. */
  readonly shapes: readonly Shape[]
  readonly onsets: readonly ScoreOnset[]
  readonly dynamics: readonly ScoreDynamic[]
}

export type ScoreLayout = {
  readonly length: number
  readonly sections: readonly ScoreSection[]
  readonly barTimes: readonly number[]
  readonly chunks: readonly ScoreChunk[]
  /** Onset times and release times, in seconds, in time order. */
  readonly starts: readonly number[]
  readonly ends: readonly number[]
  readonly dynamicTimes: readonly number[]
}

const minOf = (values: readonly number[]): number => Math.min(...values)
const maxOf = (values: readonly number[]): number => Math.max(...values)

/** Index of the last time ≤ t, or -1 (times ascending). */
export function latestAt(times: readonly number[], t: number): number {
  let lo = 0
  let hi = times.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if ((times[mid] ?? Number.POSITIVE_INFINITY) <= t + 0.001) lo = mid + 1
    else hi = mid
  }
  return lo - 1
}

export function sectionAt(
  sections: readonly ScoreSection[],
  t: number
): number {
  return Math.max(
    0,
    latestAt(
      sections.map((s) => s.t),
      t
    )
  )
}

/** Every onset sounding at t (a handful at most; looks back 4 s). */
export function soundingAt(
  starts: readonly number[],
  ends: readonly number[],
  t: number
): Set<number> {
  const out = new Set<number>()
  for (
    let i = latestAt(starts, t - 0.001);
    i >= 0 && (starts[i] ?? 0) > t - 4;
    i--
  )
    if ((ends[i] ?? 0) > t) out.add(i)
  return out
}

/**
 * Page mode (no scrolling): the time each page starts. A page holds whole
 * bars; the first bar that would run past `visible` seconds starts the next.
 */
export function pageStarts(
  barTimes: readonly number[],
  visible: number
): number[] {
  const pages = [0]
  let previous = 0
  for (const t of barTimes) {
    const start = pages.at(-1) ?? 0
    if (t - start > visible && previous > start) pages.push(previous)
    previous = t
  }
  return pages
}

/** Where a clef glyph's baseline goes; a smaller cue clef shrinks toward its own line. */
function clefY(clef: ClefSpec, size: number): number {
  return clef.line + ((4 - clef.line) * size) / 4
}

function keySignature(
  x0: number,
  key: ScoreKey,
  clef: ClefSpec,
  size = 1
): Shape[] {
  const fifths = KEY_FIFTHS[key]
  const sign: Accidental = fifths < 0 ? -1 : 1
  const steps = (fifths < 0 ? clef.flats : clef.sharps).slice(
    0,
    Math.abs(fifths)
  )
  return steps.map((step, i) =>
    text(
      "ac",
      x0 + i * 0.9 * size,
      (clef.top - step) / 2 + ACC_DY[accKey(sign)] * size,
      3 * size,
      ACC_GLYPH[accKey(sign)]
    )
  )
}

/**
 * A section's tempo mark: its heading, if any, then the metronome. The note
 * is U+1D15F, which Noto Music draws at notation size (stem above the caps);
 * U+2669 ♩ comes out shorter than a capital.
 */
export function tempoMark(
  section: Pick<ScoreSection, "bpm" | "heading">
): string {
  const metronome = `\u{1D15F} = ${section.bpm}`
  return section.heading ? `${section.heading} ${metronome}` : metronome
}

/** The tempo mark stands above the system start, clear of the clef's curl. */
const TEMPO_MARK_Y = -3.2
const TEMPO_MARK_SIZE = 1.7

/** The fixed system start: tempo mark, clef, key signature, 3/4. */
export function systemStart(section: ScoreSection): Shape[] {
  const clef = CLEFS[section.clef]
  const tx = 3 + Math.abs(KEY_FIFTHS[section.key]) * 0.9 + 0.5
  return [
    text("tm", 0.2, TEMPO_MARK_Y, TEMPO_MARK_SIZE, tempoMark(section)),
    text("ac", 0.2, clefY(clef, 4), 4, clef.glyph),
    ...keySignature(3, section.key, clef),
    text("ts", tx, 1.95, 2.6, "3"),
    text("ts", tx, 3.95, 2.6, "4"),
  ]
}

/** Default stem: down from the middle line up, up below it, reaching the middle line from far ledger notes. */
function naturalStem(g: Group): { end: number; up: boolean } {
  const k = g.rh.cue ? 0.64 : 1
  const top = minOf(g.ys)
  const bottom = maxOf(g.ys)
  const up = (top + bottom) / 2 > 2
  const length = 3.5 * k
  const end = up
    ? Math.min(top - length, g.rh.cue ? top - length : 2)
    : Math.max(bottom + length, g.rh.cue ? bottom + length : 2)
  return { end, up }
}

/** One onset: heads (an octave doubling shares the stem), ledgers, accidentals, stem, flags unless beamed. */
function onsetShapes(g: Group): Shape[] {
  const { heads, rh, x, ys } = g
  const k = rh.cue ? 0.64 : 1
  const top = minOf(ys)
  const bottom = maxOf(ys)
  const shapes: Shape[] = []
  const ledgers = new Set<number>()
  for (const y of ys) {
    for (let l = -1; l >= Math.ceil(y); l--) ledgers.add(l)
    for (let l = 5; l <= Math.floor(y); l++) ledgers.add(l)
  }
  for (const l of ledgers)
    shapes.push(line("lg", x - 0.95 * k, l, x + 0.95 * k, l))
  for (const [i, head] of heads.entries()) {
    const y = ys[i] ?? 0
    if (head.show !== null)
      shapes.push(
        text(
          "ac",
          x - 0.8 * k,
          y + ACC_DY[accKey(head.show)] * k,
          3 * k,
          ACC_GLYPH[accKey(head.show)],
          "end"
        )
      )
    shapes.push({
      className: "nh",
      cx: r2(x),
      cy: r2(y),
      kind: "ellipse",
      open: rh.open,
      rx: r2(0.6 * k),
      ry: r2(0.42 * k),
    })
    if (rh.dot)
      shapes.push({
        className: "hd",
        cx: r2(x + 1.05 * k),
        cy: r2(Number.isInteger(y) ? y - 0.5 : y),
        kind: "circle",
        r: 0.16,
      })
  }
  const { end, up } = g.stem
  const sx = up ? x + 0.57 * k : x - 0.57 * k
  shapes.push(line("st", sx, up ? bottom : top, sx, end))
  const dir = up ? 1 : -1
  if (!g.beamed)
    for (let f = 0; f < rh.flags; f++) {
      const fy = end + dir * f * 0.8 * k
      shapes.push(
        path(
          "hd",
          `M${r2(sx)} ${r2(fy)}c${r2(0.1 * k)} ${r2(dir * 1.1 * k)} ${r2(1.3 * k)} ${r2(dir * 1.4 * k)} ${r2(0.95 * k)} ${r2(dir * 2.8 * k)}c${r2(0.2 * k)} ${r2(-dir * 1.1 * k)} ${r2(-0.45 * k)} ${r2(-dir * 1.6 * k)} ${r2(-0.95 * k)} ${r2(-dir * 1.9 * k)}z`
        )
      )
    }
  if (rh.slash && !g.beamed)
    shapes.push(
      line(
        "st",
        sx - 0.55 * k,
        end + dir * 1.6 * k,
        sx + 0.75 * k,
        end + dir * 0.4 * k
      )
    )
  return shapes
}

type OctaveRun = { kind: "8va" | "8vb"; members: Group[]; section: number }

/**
 * 8va / 8vb as an engraver uses it: a run starts where a note would need more
 * than three ledger lines and holds while the line stays off the staff on that
 * side (hysteresis), so one bracket covers a passage. Sets each group's ys.
 */
function octaveRuns(
  groups: readonly Group[],
  sections: readonly ScoreSection[]
): OctaveRun[] {
  const runs: OctaveRun[] = []
  let run: OctaveRun | null = null
  for (const g of groups) {
    const clef = CLEFS[sections[g.section]?.clef ?? "treble"]
    const raw = g.heads.map((h) => (clef.top - h.step) / 2)
    const high = minOf(raw)
    const low = maxOf(raw)
    const lastT = run?.members.at(-1)?.t ?? Number.NEGATIVE_INFINITY
    const open = run !== null && run.section === g.section && g.t - lastT < 1.2
    let shift = 0
    if (open && run?.kind === "8va" && high < 0.5) shift = 3.5
    else if (open && run?.kind === "8vb" && low > 3.5) shift = -3.5
    else if (high < -3.5) {
      run = { kind: "8va", members: [], section: g.section }
      runs.push(run)
      shift = 3.5
    } else if (low > 7.5) {
      run = { kind: "8vb", members: [], section: g.section }
      runs.push(run)
      shift = -3.5
    } else run = null
    if (shift !== 0) run?.members.push(g)
    g.ys = raw.map((y) => y + shift)
  }
  return runs
}

type OctaveSpan = {
  readonly kind: OctaveRun["kind"]
  readonly x0: number
  readonly x1: number
  /** The label's baseline. */
  readonly y: number
}

/** The 8vb label's ink above its baseline (heading face, 1.3). */
const OCTAVE_INK_ABOVE = 0.95

/**
 * Where a run's bracket goes: past every head and stem it covers. Below the
 * staff it also stands outside the dynamics and words (`under`), which keep
 * their place by the notes.
 */
function octaveSpan(run: OctaveRun, under: readonly Ink[]): OctaveSpan | null {
  const first = run.members[0]
  const last = run.members.at(-1)
  if (!(first && last)) return null
  const up = run.kind === "8va"
  const edges = run.members.map((g) =>
    up ? minOf([...g.ys, g.stem.end]) : maxOf([...g.ys, g.stem.end])
  )
  const x0 = first.x - 0.8
  const x1 = last.x + 0.8
  if (up) return { kind: run.kind, x0, x1, y: minOf([-1, ...edges]) - 1 }
  const marks = lowestInk(under, x0, x1) + CLEARANCE + OCTAVE_INK_ABOVE
  return {
    kind: run.kind,
    x0,
    x1,
    y: Math.max(maxOf([5, ...edges]) + 2, marks),
  }
}

// The dashes start a small gap past the label: "8va" / "8vb" advance 2.3 in
// Fraunces italic 700 at 1.3 (measured), and they sit at its x-height, so
// starting inside the advance struck through the "a".
const OCTAVE_DASH_X = 2.3 + 0.3

function octaveShapes({ kind, x0, x1, y }: OctaveSpan): Shape[] {
  const up = kind === "8va"
  const shapes = [text("oc", x0, y, 1.3, kind)]
  if (x1 - x0 > 3)
    shapes.push(
      path(
        "ov",
        `M${r2(x0 + OCTAVE_DASH_X)} ${r2(y - 0.4)}H${r2(x1)}v${up ? 0.7 : -0.7}`
      )
    )
  return shapes
}

/** Groups split into runs where `joins` fails; runs of one are dropped. */
function runsOf(
  groups: readonly Group[],
  take: (g: Group) => boolean,
  joins: (prev: Group, g: Group) => boolean
): Group[][] {
  const runs: Group[][] = []
  let run: Group[] = []
  const close = (): void => {
    if (run.length > 1) runs.push(run)
    run = []
  }
  for (const g of groups) {
    if (!take(g)) {
      close()
      continue
    }
    const prev = run.at(-1)
    if (prev && !joins(prev, g)) close()
    run.push(g)
  }
  close()
  return runs
}

/** Flagged notes in the same beat share a beam. */
const beamRuns = (groups: readonly Group[]): Group[][] =>
  runsOf(
    groups.filter((g) => !g.ornament),
    (g) => g.rh.flags > 0,
    (prev, g) =>
      prev.section === g.section &&
      prev.bar === g.bar &&
      prev.beat === g.beat &&
      prev.rh.cue === g.rh.cue
  )

/** Ornaments a moment apart form one beamed group (no slash); a lone one keeps its slash and flag. */
const ornamentRuns = (groups: readonly Group[]): Group[][] =>
  runsOf(
    groups,
    (g) => g.ornament,
    (prev, g) => g.t - prev.t <= 0.35 && prev.section === g.section
  )

/**
 * One beam per run: one stem direction, a gently clamped slope (a long run
 * rises or falls at most 1.25 spaces, never steeper than 0.2), every stem at
 * least 2.6 spaces long; a second beam joins neighbouring sixteenths.
 */
function beamShapes(run: readonly Group[]): Shape[] {
  const first = run[0]
  const last = run.at(-1)
  if (!(first && last)) return []
  const k = first.rh.cue ? 0.64 : 1
  const all = run.flatMap((g) => g.ys)
  const up = all.reduce((a, b) => a + b, 0) / all.length > 2
  const sx = (g: Group): number => g.x + (up ? 0.57 : -0.57) * k
  const tip = (g: Group): number =>
    up ? minOf(g.ys) - 3.5 * k : maxOf(g.ys) + 3.5 * k
  const dx = sx(last) - sx(first)
  const rise = Math.max(-1.25, Math.min(1.25, tip(last) - tip(first)))
  const slope = dx > 0 ? Math.max(-0.2, Math.min(0.2, rise / dx)) : 0
  let y0 = tip(first)
  const at = (g: Group): number => y0 + slope * (sx(g) - sx(first))
  let shift = 0
  for (const g of run) {
    const limit = up ? minOf(g.ys) - 2.6 * k : maxOf(g.ys) + 2.6 * k
    shift = Math.max(shift, up ? at(g) - limit : limit - at(g))
  }
  y0 += up ? -shift : shift
  for (const g of run) {
    g.stem = { end: at(g), up }
    g.beamed = true
  }
  const towards = up ? 1 : -1
  const thick = 0.45 * k
  const slab = (a: Group, b: Group, off: number): Shape =>
    path(
      "hd",
      `M${r2(sx(a))} ${r2(at(a) + off)}L${r2(sx(b))} ${r2(at(b) + off)}l0 ${r2(towards * thick)}L${r2(sx(a))} ${r2(at(a) + off + towards * thick)}z`
    )
  const shapes = [slab(first, last, 0)]
  for (const [i, g] of run.entries()) {
    const next = run[i + 1]
    if (next && g.rh.flags > 1 && next.rh.flags > 1)
      shapes.push(slab(g, next, towards * 0.75 * k))
  }
  return shapes
}

/** A gap longer than this (seconds) between one note's release and the next onset breaks a slur. */
const SLUR_REST = 0.4

/**
 * Phrase marks: one slur over each four-bar phrase's tune, broken where the
 * tune rests. Ornaments ride under their note's slur.
 */
function slurRuns(
  groups: readonly Group[],
  phrases: readonly ScorePhrase[]
): Group[][] {
  const runs: Group[][] = []
  for (const [fromMs, toMs] of phrases) {
    const from = fromMs / 1000 - 0.001
    const to = toMs / 1000 - 0.001
    const inside = groups.filter((g) => !g.ornament && g.t >= from && g.t < to)
    runs.push(
      ...runsOf(
        inside,
        () => true,
        (prev, g) => g.t - prev.end <= SLUR_REST && prev.section === g.section
      )
    )
  }
  return runs
}

/** A slur arching over its notes: a thin crescent (two curves), clear of every head and up-stem in between. */
function slurShape(run: readonly Group[]): Shape[] {
  const first = run[0]
  const last = run.at(-1)
  if (!(first && last)) return []
  const tops = run.map((g) => minOf([...g.ys, g.stem.up ? g.stem.end : 99]))
  const x0 = first.x
  const x1 = last.x
  const y0 = minOf(first.ys) - 0.9
  const y1 = minOf(last.ys) - 0.9
  const clear = minOf(tops) - 0.9
  // A cubic with both controls at yc peaks at 0.125(y0 + y1) + 0.75 yc.
  const peak = Math.min(clear, Math.min(y0, y1) - 0.6 - (x1 - x0) * 0.01)
  const yc = Math.max(-6.5, (peak - 0.125 * (y0 + y1)) / 0.75)
  const dx = (x1 - x0) / 3
  const thick = 0.22
  return [
    path(
      "sl",
      `M${r2(x0)} ${r2(y0)}C${r2(x0 + dx)} ${r2(yc)} ${r2(x1 - dx)} ${r2(yc)} ${r2(x1)} ${r2(y1)}C${r2(x1 - dx)} ${r2(yc + thick)} ${r2(x0 + dx)} ${r2(yc + thick)} ${r2(x0)} ${r2(y0)}z`
    ),
  ]
}

// ── Under the staff: dynamics and words on one line, the pedal below ──

/**
 * Where the marks under the staff sit when nothing above reaches them: the
 * line a dynamic's ink ends on and a word stands on, and the pedal line. A
 * mark drops further wherever ink above it (a low note, its stem, an 8vb)
 * comes closer than CLEARANCE, as engraving software avoids collisions.
 */
const UNDER_LINE = 7.7
const PEDAL_LINE = 9.7
const CLEARANCE = 0.35
/** Marks closer than this flow onto one line, one after the other ("p dolce"). */
const FLOW_GAP = 0.6

// Measured ink. Noto Music floats a dynamic above its baseline: from 0.19 em
// up to 0.78 em (𝆑, the tallest), starting 0.15 em left of the origin.
// Fraunces italic: ascenders 0.73 em, descenders 0.25 em. The pedal sign
// reaches 0.73 em above its baseline, which sits 0.3 under the pedal line.
const DYNAMIC_SIZE = 3
const DYNAMIC_INK = {
  above: (0.78 - 0.19) * DYNAMIC_SIZE,
  baseline: 0.19 * DYNAMIC_SIZE,
  left: 0.15 * DYNAMIC_SIZE,
} as const
const WORD_SIZE = 1.5
const WORD_INK = { above: 0.73 * WORD_SIZE, below: 0.25 * WORD_SIZE } as const
const PEDAL_SIZE = 2.6
const PEDAL_INK_ABOVE = 0.73 * PEDAL_SIZE - 0.3

/** Ink a mark must clear: its span and how low it reaches. */
type Ink = { readonly x0: number; readonly x1: number; readonly bottom: number }

/** How low anything over [x0, x1] reaches (-∞ when nothing does). */
function lowestInk(inks: readonly Ink[], x0: number, x1: number): number {
  let bottom = Number.NEGATIVE_INFINITY
  for (const ink of inks)
    if (ink.x1 > x0 && ink.x0 < x1) bottom = Math.max(bottom, ink.bottom)
  return bottom
}

/** A note's ink below the staff: its heads (an accidental's tail), a down-stem and its beam. */
function noteInk(g: Group): Ink {
  const k = g.rh.cue ? 0.64 : 1
  const accidental = g.heads.some((h) => h.show !== null)
  const heads = maxOf(g.ys) + (accidental ? 1.2 : 0.6) * k
  return {
    bottom: g.stem.up ? heads : Math.max(heads, g.stem.end + 0.1),
    x0: g.x - (accidental ? 2.4 : 1.1) * k,
    x1: g.x + 1.2 * k,
  }
}

/** A dynamic or a word, before it is placed. */
type UnderMark = {
  readonly source:
    | {
        readonly kind: "dynamic"
        readonly mark: DynamicMark
        readonly index: number
      }
    | { readonly kind: "word"; readonly t: number }
  readonly className: "dy" | "wd"
  readonly content: string
  readonly size: number
  /** Where its ink starts (by the note it belongs to) and how wide it is. */
  readonly x: number
  readonly width: number
  /** Its ink above and below its line; its text origin from the ink's start, and below the line. */
  readonly above: number
  readonly below: number
  readonly originX: number
  readonly originY: number
}

/** A placed mark: `x` is where its ink now starts, `line` the line it sits on. */
type LaidMark = UnderMark & { readonly line: number }

/**
 * Lays dynamics and words on their line, left to right: a mark that would
 * touch the one before moves on after it, and marks that touch share one
 * line, lowered as far as the lowest ink above any of them needs. Returns
 * the marks in input order (ties keep input order, so a dynamic listed
 * first reads before its word).
 */
function placeUnder(
  marks: readonly UnderMark[],
  inks: readonly Ink[]
): LaidMark[] {
  const placed = marks.map((mark) => ({ line: UNDER_LINE, x: mark.x }))
  const order = marks
    .map((_, i) => i)
    .toSorted((a, b) => (marks[a]?.x ?? 0) - (marks[b]?.x ?? 0))
  let run: number[] = []
  let right = Number.NEGATIVE_INFINITY
  const settle = (): void => {
    let line = UNDER_LINE
    for (const i of run) {
      const mark = marks[i]
      const spot = placed[i]
      if (mark && spot) {
        const reach = lowestInk(inks, spot.x, spot.x + mark.width)
        line = Math.max(line, reach + CLEARANCE + mark.above)
      }
    }
    for (const i of run) {
      const spot = placed[i]
      if (spot) spot.line = line
    }
    run = []
  }
  for (const i of order) {
    const mark = marks[i]
    const spot = placed[i]
    if (!(mark && spot)) continue
    if (mark.x >= right + FLOW_GAP) settle()
    spot.x = Math.max(mark.x, right + FLOW_GAP)
    right = spot.x + mark.width
    run.push(i)
  }
  settle()
  return marks.map((mark, i) => ({
    ...mark,
    line: placed[i]?.line ?? UNDER_LINE,
    x: placed[i]?.x ?? mark.x,
  }))
}

function underShape(mark: LaidMark): Shape {
  return text(
    mark.className,
    mark.x + mark.originX,
    mark.line + mark.originY,
    mark.size,
    mark.content
  )
}

/** A laid mark as ink the pedal line must clear. */
const underInk = (mark: LaidMark): Ink => ({
  bottom: mark.line + mark.below,
  x0: mark.x,
  x1: mark.x + mark.width,
})

/** Neighbouring stretches of pedal line closer than this share one level: a smaller step reads as jitter. */
const PEDAL_STEP = 0.5

/** Each run of levels that step less than PEDAL_STEP takes its lowest. */
function evenOut(levels: readonly number[]): number[] {
  const out = [...levels]
  let from = 0
  for (let i = 1; i <= out.length; i++) {
    const step = Math.abs((out[i] ?? Number.NaN) - (out[i - 1] ?? Number.NaN))
    if (step < PEDAL_STEP) continue
    out.fill(Math.max(...out.slice(from, i)), from, i)
    from = i
  }
  return out
}

/**
 * The pedal sign, then its line notched at each change. Each bar's stretch
 * of line sits at PEDAL_LINE, or lower where ink above it needs (the sign's
 * own height on the first, a notch's on the rest), so one low note drops one
 * bar, not the whole run.
 */
function pedalShapes(run: PedalRun, inks: readonly Ink[]): Shape[] {
  const x0 = run.from * SCORE_SPS
  const start = x0 + 2.6
  const end = Math.max(run.to * SCORE_SPS, start + 1)
  const changes = run.changes
    .map((t) => t * SCORE_SPS)
    .filter((x) => x > start + 0.5)
  const edges = [x0, ...changes, end]
  const levels = evenOut(
    edges.slice(1).map((x1, i) => {
      const reach = lowestInk(inks, (edges[i] ?? x0) - 0.45, x1 + 0.45)
      const above = i === 0 ? PEDAL_INK_ABOVE : 0.8
      return r2(Math.max(PEDAL_LINE, reach + CLEARANCE + above))
    })
  )
  const first = levels[0] ?? PEDAL_LINE
  let d = `M${r2(start)} ${first}`
  for (const [i, x] of changes.entries()) {
    const before = levels[i] ?? first
    const after = levels[i + 1] ?? before
    d += `L${r2(x - 0.45)} ${before}L${r2(x)} ${r2(Math.min(before, after) - 0.8)}L${r2(x + 0.45)} ${after}`
  }
  d += `L${r2(end)} ${levels.at(-1) ?? first}v-0.8`
  return [text("ac", x0, first + 0.3, PEDAL_SIZE, "\u{1D1AE}"), path("pd", d)]
}

/** A mid-piece key / clef change, just before its section's first note: double bar, new clef (cue size), new key. */
function changeShapes(
  x: number,
  section: ScoreSection,
  previous: ScoreSection
): Shape[] {
  const clef = CLEFS[section.clef]
  const clefChanged = section.clef !== previous.clef
  const keyChanged = section.key !== previous.key
  const n = Math.abs(KEY_FIFTHS[section.key])
  const width = 0.7 + (clefChanged ? 2.3 : 0) + (keyChanged ? n * 0.9 + 0.3 : 0)
  let cx = x - 0.6 - width
  const shapes = [
    line("bl", cx, 0, cx, 4),
    line("bl", cx + 0.3, 0, cx + 0.3, 4),
  ]
  cx += 0.7
  if (clefChanged) {
    shapes.push(text("ac", cx, clefY(clef, 3), 3, clef.glyph))
    cx += 2.3
  }
  if (keyChanged) shapes.push(...keySignature(cx + 0.3, section.key, clef))
  return shapes
}

/** Notes closer than this (seconds) are one chord. */
const CHORD_TOLERANCE = 0.006

/**
 * The whole melody, laid out once: onsets in time order (ornaments nudged
 * left of their note, accidentals carried through the bar), then octave
 * brackets, stems, beams, slurs, dynamics and pedal; one chunk per section.
 */
export function layoutScore(data: ScoreData): ScoreLayout {
  const sections = data.segments.map(
    ([ms, key, clef, bpm, heading]): ScoreSection => ({
      bpm,
      clef,
      heading,
      key,
      t: ms / 1000,
    })
  )
  const barTimes = data.bars.map(([ms]) => ms / 1000)

  // Onsets: a chord's notes share one group; the top voice (and its octave
  // doubling) is what is written.
  const groups: Group[] = []
  const chords: { t: number; ornament: boolean; notes: MelodyNote[] }[] = []
  for (const note of data.melody) {
    const t = note[0] / 1000
    const ornament = note[4] === 1
    const last = chords.at(-1)
    if (
      !ornament &&
      last &&
      !last.ornament &&
      Math.abs(last.t - t) < CHORD_TOLERANCE
    )
      last.notes.push(note)
    else chords.push({ notes: [note], ornament, t })
  }
  for (const chord of chords) {
    const top = chord.notes.reduce((a, b) => (b[1] > a[1] ? b : a))
    const pitches = [top[1]]
    if (chord.notes.some((n) => n[1] === top[1] - 12)) pitches.push(top[1] - 12)
    const section = sectionAt(sections, chord.t)
    const key = sections[section]?.key ?? "Eb"
    const rh = rhythm(top[2] / 100, chord.ornament)
    groups.push({
      bar: 0,
      beamed: false,
      beat: 0,
      end:
        chord.t +
        (chord.ornament ? 0.12 : Math.min(Math.max(top[3] / 1000, 0.18), 4)),
      heads: pitches.map((midi) => ({ ...spell(midi, key), show: null })),
      ornament: chord.ornament,
      rh,
      section,
      stem: { end: 0, up: true },
      t: chord.t,
      x: chord.t * SCORE_SPS,
      ys: [],
    })
  }

  // Ornaments sit just left of the note they lead into.
  let limit = Number.POSITIVE_INFINITY
  for (const g of groups.toReversed()) {
    if (g.ornament) g.x = Math.min(g.x, limit)
    limit = g.x - (g.ornament ? 1 : 1.3)
  }

  // Bars and beats; an accidental holds to the end of its bar.
  let bar = 0
  let carried = new Map<number, Accidental>()
  for (const g of groups) {
    while ((barTimes[bar + 1] ?? Number.POSITIVE_INFINITY) <= g.t + 0.001) {
      bar++
      carried = new Map()
    }
    const b0 = barTimes[bar] ?? 0
    const b1 = barTimes[bar + 1] ?? data.length
    g.bar = bar
    g.beat = Math.floor(((g.t - b0) / (b1 - b0)) * 3 + 0.05)
    for (const h of g.heads) {
      const expected = carried.get(h.step) ?? h.keyAcc
      if (h.acc !== expected) {
        h.show = h.acc
        carried.set(h.step, h.acc)
      }
    }
  }

  const octaves = octaveRuns(groups, sections)
  for (const g of groups) g.stem = naturalStem(g)
  const beams = [...beamRuns(groups), ...ornamentRuns(groups)].map((run) => ({
    section: run[0]?.section ?? 0,
    shapes: beamShapes(run),
  }))
  const slurs = slurRuns(groups, data.phrases).map((run) => ({
    section: run[0]?.section ?? 0,
    shapes: slurShape(run),
  }))
  // Outward from the staff: the notes, then dynamics and words, then an
  // 8vb bracket, then the pedal. Each clears the ink of those before it.
  const inks: Ink[] = groups.map(noteInk)

  // A mark sits under the first note of its bar (or where it falls, in a rest).
  const anchor = (t: number): number => {
    const onset = groups.find((g) => !g.ornament && g.t >= t - 0.001)
    return (onset && onset.t - t < 1 ? onset.t : t) * SCORE_SPS
  }
  const words: WordMark[] = [
    ...data.words.map(([ms, word]) => ({ t: ms / 1000, word })),
    ...tempoWords(data.bars, data.segments),
  ]
  const laid = placeUnder(
    [
      ...dynamicMarks(data.bars).map((mark, index): UnderMark => {
        const spec = DYNAMIC_SPECS[mark.level]
        return {
          above: DYNAMIC_INK.above,
          below: 0,
          className: "dy",
          content: spec.glyph,
          originX: DYNAMIC_INK.left,
          originY: DYNAMIC_INK.baseline,
          size: DYNAMIC_SIZE,
          source: { index, kind: "dynamic", mark },
          width: DYNAMIC_INK.left + spec.right * DYNAMIC_SIZE,
          x: anchor(mark.t) - 0.6 - DYNAMIC_INK.left,
        }
      }),
      ...words.map(
        (mark): UnderMark => ({
          above: WORD_INK.above,
          below: WORD_INK.below,
          className: "wd",
          content: mark.word,
          originX: 0,
          originY: 0,
          size: WORD_SIZE,
          source: { kind: "word", t: mark.t },
          width: WORD_WIDTH[mark.word] * WORD_SIZE,
          x: anchor(mark.t) - 0.6,
        })
      ),
    ],
    inks
  )
  const dynamics = laid.flatMap((mark) =>
    mark.source.kind === "dynamic"
      ? [
          {
            ...mark.source.mark,
            index: mark.source.index,
            section: sectionAt(sections, mark.source.mark.t),
            shape: underShape(mark),
          },
        ]
      : []
  )
  const wordShapes = laid.flatMap((mark) =>
    mark.source.kind === "word"
      ? [
          {
            section: sectionAt(sections, mark.source.t),
            shapes: [underShape(mark)],
          },
        ]
      : []
  )

  const laidInks = laid.map(underInk)
  const spans = octaves.flatMap((run) => {
    const span = octaveSpan(run, laidInks)
    return span ? [{ section: run.section, span }] : []
  })
  const pedalInks = [
    ...inks,
    ...laidInks,
    ...spans.flatMap(({ span }) =>
      span.kind === "8vb"
        ? [{ bottom: span.y + 0.1, x0: span.x0, x1: span.x1 }]
        : []
    ),
  ]
  const pedals = pedalRuns(
    data.bass.map((ms) => ms / 1000),
    sections.map((s) => s.t)
  ).map((run) => ({
    section: sectionAt(sections, run.from),
    shapes: pedalShapes(run, pedalInks),
  }))

  const chunks = sections.map((section, i): ScoreChunk => {
    const t1 = sections[i + 1]?.t ?? data.length
    const x0 = section.t * SCORE_SPS
    const shapes: Shape[] = []
    const previous = sections[i - 1]
    if (
      previous &&
      (section.key !== previous.key || section.clef !== previous.clef)
    )
      shapes.push(...changeShapes(x0, section, previous))
    for (const t of barTimes)
      if (t > section.t + 0.01 && t < t1 - 0.01)
        shapes.push(line("bl", t * SCORE_SPS - 0.7, 0, t * SCORE_SPS - 0.7, 4))
    for (const list of [beams, slurs, wordShapes, pedals])
      for (const item of list)
        if (item.section === i) shapes.push(...item.shapes)
    for (const { section: at, span } of spans)
      if (at === i) shapes.push(...octaveShapes(span))
    return {
      dynamics: dynamics
        .filter((d) => d.section === i)
        .map(({ index, level, shape, t }) => ({ index, level, shape, t })),
      onsets: groups.flatMap((g, index) =>
        g.section === i ? [{ index, shapes: onsetShapes(g) }] : []
      ),
      section: i,
      shapes,
      width: (t1 - section.t) * SCORE_SPS,
      x0,
    }
  })

  return {
    barTimes,
    chunks,
    dynamicTimes: dynamics.map((d) => d.t),
    ends: groups.map((g) => g.end),
    length: data.length,
    sections,
    starts: groups.map((g) => g.t),
  }
}

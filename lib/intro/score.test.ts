// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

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
  dynamicMarks,
  keyAccidentals,
  latestAt,
  layoutScore,
  pageStarts,
  pedalRuns,
  rhythm,
  SCORE_VIEW,
  type ScoreBar,
  type ScoreData,
  type ScoreSegment,
  type Shape,
  soundingAt,
  spell,
  systemStart,
  tempoMark,
  tempoWords,
} from "@/lib/intro/score"

/** A bar at a steady tempo unless one is given. */
const bar = (ms: number, velocity: number | null, bpm = 120): ScoreBar => [
  ms,
  velocity,
  bpm,
]

describe("keyAccidentals()", () => {
  it("flats B, E and A in E♭ (C = 0 … B = 6)", () => {
    expect(keyAccidentals("Eb")).toEqual([0, 0, -1, 0, 0, -1, -1])
  })

  it("is empty in C", () => {
    expect(keyAccidentals("C")).toEqual([0, 0, 0, 0, 0, 0, 0])
  })
})

describe("spell()", () => {
  it("uses the key's own spelling for a diatonic note", () => {
    // E♭4: letter E (2) in octave 4 → step 30.
    expect(spell(63, "Eb")).toEqual({ acc: -1, keyAcc: -1, step: 30 })
  })

  it("raises a minor key's leading tone", () => {
    // F♯4 in G minor, not G♭.
    expect(spell(66, "Gm")).toEqual({ acc: 1, keyAcc: 0, step: 31 })
  })

  it("prefers a natural to the opposite direction", () => {
    // B♮4 in E♭ (the key flats B).
    expect(spell(71, "Eb")).toEqual({ acc: 0, keyAcc: -1, step: 34 })
  })

  it("spells a chromatic note in the key's direction", () => {
    // D♭4 in E♭, not C♯.
    expect(spell(61, "Eb")).toEqual({ acc: -1, keyAcc: 0, step: 29 })
  })
})

describe("rhythm()", () => {
  it("reads a beat and a half as a dotted crotchet", () => {
    expect(rhythm(1.5, false)).toMatchObject({ dot: true, flags: 0 })
  })

  it("reads half a beat as a quaver and a quarter as a cue semiquaver", () => {
    expect(rhythm(0.5, false)).toMatchObject({ cue: false, flags: 1 })
    expect(rhythm(0.25, false)).toMatchObject({ cue: true, flags: 2 })
  })

  it("opens the head of a dotted minim", () => {
    expect(rhythm(3, false)).toMatchObject({ dot: true, open: true })
  })

  it("slashes an ornament", () => {
    expect(rhythm(0.5, true)).toMatchObject({ cue: true, slash: true })
  })
})

describe("dynamicMarks()", () => {
  it("marks the first bar with melody", () => {
    expect(dynamicMarks([bar(0, null), bar(1000, 50)])).toEqual([
      { level: "p", t: 1 },
    ])
  })

  it("needs two bars at a new level, marked at the first", () => {
    expect(
      dynamicMarks([bar(0, 50), bar(1000, 60), bar(2000, 62)]).map((m) => [
        m.t,
        m.level,
      ])
    ).toEqual([
      [0, "p"],
      [1, "mp"],
    ])
  })

  it("ignores a single bar's accent", () => {
    expect(
      dynamicMarks([bar(0, 50), bar(1000, 62), bar(2000, 50)])
    ).toHaveLength(1)
  })

  it("only moves once a bar is clearly past the boundary", () => {
    // 56 is mp by its floor (55) but within the margin of p.
    expect(
      dynamicMarks([bar(0, 50), bar(1000, 56), bar(2000, 56)])
    ).toHaveLength(1)
  })

  it("puts a subito at its own bar, not at an unconfirmed one before it", () => {
    expect(
      dynamicMarks([bar(0, 50), bar(1000, 62), bar(2000, 105)]).map((m) => [
        m.t,
        m.level,
      ])
    ).toEqual([
      [0, "p"],
      [2, "ff"],
    ])
  })

  it("takes a jump of two levels at once (subito)", () => {
    expect(
      dynamicMarks([bar(0, 90), bar(1000, 30), bar(2000, 90)]).map(
        (m) => m.level
      )
    ).toEqual(["f", "pp", "f"])
  })
})

describe("tempoWords()", () => {
  const segment: ScoreSegment = [0, "Eb", "treble", 100, null]
  const bars = (bpms: readonly number[]): ScoreBar[] =>
    bpms.map((bpm, i) => bar(i * 1000, 60, bpm))
  const words = (bpms: readonly number[], segments = [segment]) =>
    tempoWords(bars(bpms), segments).map((w) => [w.t, w.word])

  it("writes accel. and rit. on the first bar that moves", () => {
    expect(words([100, 100, 102, 104, 106, 108, 104, 96])).toEqual([
      [2, "accel."],
      [6, "rit."],
    ])
  })

  it("leaves out a drift and a breath (under 1 % a bar, or 6 % in all)", () => {
    expect(words([100, 99.6, 99.2, 98.8, 98.4, 98, 97.6, 97.2])).toEqual([])
    expect(words([100, 100, 96, 100, 100])).toEqual([])
  })

  it("writes a tempo once back home", () => {
    expect(words([100, 100, 92, 85, 92, 100, 100])).toEqual([
      [2, "rit."],
      [4, "accel."],
      [5, "a tempo"],
    ])
  })

  it("reads a jump straight back as a tempo alone", () => {
    expect(words([100, 100, 92, 85, 100, 100])).toEqual([
      [2, "rit."],
      [4, "a tempo"],
    ])
  })

  it("does not read a new section's tempo as a move", () => {
    expect(
      words([100, 100, 80, 80], [segment, [2000, "Eb", "treble", 80, null]])
    ).toEqual([])
  })
})

describe("tempoMark() / systemStart()", () => {
  it("opens with the heading, then the metronome", () => {
    expect(tempoMark({ bpm: 172, heading: "Animato" })).toBe(
      "Animato \u{1D15F} = 172"
    )
    expect(tempoMark({ bpm: 92, heading: null })).toBe("\u{1D15F} = 92")
  })

  it("puts the tempo mark at the system start", () => {
    const shapes = systemStart({
      bpm: 130,
      clef: "treble",
      heading: "Moderato",
      key: "Eb",
      t: 0,
    })
    expect(shapes).toContainEqual(
      expect.objectContaining({
        className: "tm",
        text: "Moderato \u{1D15F} = 130",
      })
    )
  })
})

describe("pedalRuns()", () => {
  it("changes at each bass, lifts at a long gap and at a section break", () => {
    expect(pedalRuns([0, 1, 2, 6, 7], [0, 6.5])).toEqual([
      { changes: [1, 2], from: 0, to: 2.9 },
      { changes: [], from: 6, to: 6.9 },
      { changes: [], from: 7, to: 7.9 },
    ])
  })
})

describe("latestAt() / soundingAt() / pageStarts()", () => {
  it("finds the last time at or before t", () => {
    expect(latestAt([0, 1, 2], 1.5)).toBe(1)
    expect(latestAt([0, 1, 2], -1)).toBe(-1)
  })

  it("lists the onsets still sounding", () => {
    const starts = [0, 1, 2]
    const ends = [1.5, 1.8, 3]
    expect(soundingAt(starts, ends, 1.2)).toEqual(new Set([0, 1]))
    expect(soundingAt(starts, ends, 1.6)).toEqual(new Set([1]))
  })

  it("starts a page at the first bar that would run past the edge", () => {
    expect(pageStarts([0, 1, 2, 3, 4, 5], 2.5)).toEqual([0, 2, 4])
  })
})

describe("layoutScore()", () => {
  const data: ScoreData = {
    bars: [bar(0, 50), bar(1500, 58), bar(3000, null)],
    bass: [0, 1500],
    length: 4,
    melody: [
      // B♮5 doubled at the octave, then B5 again in the same beat.
      [0, 83, 50, 240, 0],
      [0, 71, 50, 240, 0],
      [250, 83, 50, 240, 0],
      // An ornament into a G7 (far above the staff: 8va).
      [1400, 101, 25, 50, 1],
      [1500, 103, 100, 400, 0],
    ],
    phrases: [[0, 1500]],
    segments: [[0, "Eb", "treble", 120, null]],
    words: [[0, "dolce"]],
  }
  const layout = layoutScore(data)
  const chunk = layout.chunks[0]
  const all: readonly Shape[] = [
    ...(chunk?.shapes ?? []),
    ...(chunk?.onsets.flatMap((o) => o.shapes) ?? []),
  ]
  const texts = (glyph: string): number =>
    all.filter((s) => s.kind === "text" && s.text === glyph).length

  it("groups a chord into one onset, in time order", () => {
    expect(layout.starts).toEqual([0, 0.25, 1.4, 1.5])
    const heads = chunk?.onsets[0]?.shapes.filter((s) => s.kind === "ellipse")
    expect(heads).toHaveLength(2)
  })

  it("carries an accidental through the bar, per octave", () => {
    expect(texts("♮")).toBe(2)
  })

  it("beams quavers in one beat instead of flagging them", () => {
    const flags = chunk?.onsets[1]?.shapes.filter(
      (s) => s.kind === "path" && s.className === "hd"
    )
    expect(flags).toHaveLength(0)
  })

  it("draws the phrase slur, the 8va bracket and the pedal line", () => {
    const classes = new Set(all.map((s) => s.className))
    expect(classes).toContain("sl")
    expect(classes).toContain("pd")
    expect(texts("8va")).toBe(1)
  })

  it("places the dynamics (a single loud bar is not one)", () => {
    expect(chunk?.dynamics.map((d) => d.level)).toEqual(["p"])
    expect(layout.dynamicTimes).toEqual([0])
  })

  it("flows a word after the dynamic on its line (p dolce)", () => {
    const dynamic = chunk?.dynamics[0]?.shape
    const word = all.find((s) => s.className === "wd")
    if (dynamic?.kind !== "text" || word?.kind !== "text")
      throw new Error("expected a dynamic and a word")
    expect(word.text).toBe("dolce")
    expect(word.x).toBeGreaterThan(dynamic.x + 1)
    // One line: the word stands where the dynamic's ink ends.
    expect(word.y).toBeCloseTo(dynamic.y - 0.57, 1)
  })
})

/** The deepest point of a pedal path ("M x y L x y …"). */
const pedalY = (d: string): number =>
  Math.max(...[...d.matchAll(/[ML][\d.]+ ([\d.]+)/g)].map((m) => Number(m[1])))

describe("layoutScore() under the staff", () => {
  const lineOf = (data: ScoreData) => {
    const chunk = layoutScore(data).chunks[0]
    const dynamic = chunk?.dynamics[0]?.shape
    const pedal = chunk?.shapes.find((s) => s.className === "pd")
    if (dynamic?.kind !== "text" || pedal?.kind !== "path")
      throw new Error("expected a dynamic and a pedal line")
    return { dynamic: dynamic.y, pedal: pedalY(pedal.d) }
  }
  const at = (midi: number): ScoreData => ({
    bars: [bar(0, 50), bar(1500, 50)],
    bass: [0, 1500],
    length: 3,
    melody: [[0, midi, 300, 1400, 0]],
    phrases: [],
    segments: [[0, "Eb", "treble", 120, null]],
    words: [],
  })

  it("drops the dynamic and the pedal under a low note, and only there", () => {
    const high = lineOf(at(79)) // G5, inside the staff
    const low = lineOf(at(55)) // G3, three ledger lines down
    expect(low.dynamic).toBeGreaterThan(high.dynamic + 1)
    expect(low.pedal).toBeGreaterThan(high.pedal + 1)
  })
})

describe("layoutScore() on the arrangement", () => {
  const layout = layoutScore({
    bars: BARS,
    bass: BASS,
    length: SCORE_LENGTH,
    melody: MELODY,
    phrases: PHRASES,
    segments: SEGMENTS,
    words: WORDS,
  })
  const bottomOf = (s: Shape): number => {
    switch (s.kind) {
      case "circle":
        return s.cy + s.r
      case "ellipse":
        return s.cy + s.ry
      case "line":
        return Math.max(s.y1, s.y2)
      default:
        return Number.NEGATIVE_INFINITY
    }
  }
  const xOf = (s: Shape): number => {
    switch (s.kind) {
      case "circle":
      case "ellipse":
        return s.cx
      case "line":
        return s.x1
      default:
        return Number.NaN
    }
  }
  const notes = layout.chunks.flatMap((c) => c.onsets.flatMap((o) => o.shapes))
  const lowestOver = (x0: number, x1: number): number =>
    Math.max(
      Number.NEGATIVE_INFINITY,
      ...notes.filter((s) => xOf(s) > x0 && xOf(s) < x1).map((s) => bottomOf(s))
    )

  it("keeps every dynamic's ink clear of the notes above it", () => {
    for (const chunk of layout.chunks)
      for (const { shape } of chunk.dynamics) {
        if (shape.kind !== "text") continue
        // Noto Music: ink from 0.78 em above the baseline (size 3).
        const top = shape.y - 0.78 * 3
        expect(lowestOver(shape.x - 0.5, shape.x + 2.6)).toBeLessThan(top)
      }
  })

  it("keeps every mark inside the SVGs' window", () => {
    const floor = 4 + SCORE_VIEW.below
    for (const chunk of layout.chunks)
      for (const s of [...chunk.shapes, ...chunk.dynamics.map((d) => d.shape)])
        if (s.kind === "text") expect(s.y).toBeLessThan(floor)
        else if (s.className === "pd" && s.kind === "path")
          expect(pedalY(s.d)).toBeLessThan(floor)
  })

  it("writes the arrangement's words and its tempo's moves", () => {
    const words = layout.chunks.flatMap((c) =>
      c.shapes.flatMap((s) =>
        s.className === "wd" && s.kind === "text" ? [s.text] : []
      )
    )
    expect(words).toEqual(expect.arrayContaining(["dolce", "morendo", "rit."]))
  })
})

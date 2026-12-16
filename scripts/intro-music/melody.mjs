// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// render().score → lib/intro/melody.ts: the data the title screen's live score
// draws (components/intro/intro-score.tsx). Run it whenever the arrangement
// changes (`just melody`); lib/intro/melody.test.ts fails while the file is
// stale.
//
// usage: node scripts/intro-music/melody.mjs [out.ts]   (default: lib/intro/melody.ts)

import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { mergeSections, PLAN, render } from "./paraphrase.mjs"

const ms = (seconds) => Math.round(seconds * 1000)
// A segment whose median melody pitch sits below this reads in the bass clef.
const BASS_CLEF_BELOW = 58
// A passage with no key of its own keeps the piece's home key.
const HOME_KEY = "Eb"

/** The score's pages, merged into sections (the same input para-midi.mjs reads). */
export function loadSections() {
  const pages = [2, 3, 4, 5].map((n) =>
    JSON.parse(
      readFileSync(new URL(`./score/page${n}.json`, import.meta.url), "utf8")
    )
  )
  return mergeSections(pages)
}

/** The live score's data, compacted to whole milliseconds. */
export function melodyData(sections = loadSections()) {
  const { length, score } = render(sections, PLAN)
  const melody = score.melody.map(([t, midi, beats, dur, , role]) => [
    ms(t),
    midi,
    Math.round(beats * 100),
    ms(dur),
    role === "orn" ? 1 : 0,
  ])
  const bars = score.bars.map(([t, bpm], i) => {
    const next = score.bars[i + 1]?.[0] ?? length
    const vels = score.melody
      .filter(([nt, , , , , role]) => role === "mel" && nt >= t && nt < next)
      .map(([, , , , vel]) => vel)
    const mean = vels.length
      ? Math.round((vels.reduce((a, b) => a + b, 0) / vels.length) * 100)
      : null
    return [ms(t), mean, bpm]
  })
  const segments = score.segments.map(([t, key, bpm, heading], i) => {
    const next = score.segments[i + 1]?.[0] ?? length
    const tops = new Map()
    for (const [nt, midi, , , , role] of score.melody)
      if (role === "mel" && nt >= t && nt < next)
        tops.set(nt, Math.max(tops.get(nt) ?? 0, midi))
    const sorted = [...tops.values()].sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)] ?? 72
    return [
      ms(t),
      key ?? HOME_KEY,
      median < BASS_CLEF_BELOW ? "bass" : "treble",
      bpm,
      heading,
    ]
  })
  return {
    bars,
    bass: score.bass.map(ms),
    length: Math.round(length * 1000) / 1000,
    melody,
    phrases: score.phrases.map(([from, to]) => [ms(from), ms(to)]),
    segments,
    words: score.words.map(([t, word]) => [ms(t), word]),
  }
}

const rows = (list) =>
  list.map((row) => JSON.stringify(row).replaceAll(",", ", ")).join(",\n  ")

/** The generated module's source (excluded from Biome, like tokyo-map-data). */
export function melodySource(data = melodyData()) {
  return `// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
//
// GENERATED FILE — do not edit by hand. Run \`just melody\`.
//
// The title screen's live score (components/intro/intro-score.tsx), from
// scripts/intro-music/paraphrase.mjs via melody.mjs.

import type {
  MelodyNote,
  ScoreBar,
  ScorePhrase,
  ScoreSegment,
  ScoreWordRow,
} from "@/lib/intro/score"

/** The recording's length, in seconds. */
export const SCORE_LENGTH = ${data.length}

/** [ms, midi, beats × 100, sounding ms, ornament (1) or tune (0)] */
export const MELODY: readonly MelodyNote[] = [
  ${rows(data.melody)},
]

/** [ms, mean melody velocity × 100 or null without melody, written ♩ per minute] per bar line */
export const BARS: readonly ScoreBar[] = [
  ${rows(data.bars)},
]

/** Downbeat basses, in ms: where a pianist changes pedal. */
export const BASS: readonly number[] = [${data.bass.join(", ")}]

/** A strain's four-bar phrases, [from ms, to ms]. */
export const PHRASES: readonly ScorePhrase[] = [
  ${rows(data.phrases)},
]

/** [ms, key, clef, ♩ per minute, tempo heading or null] per segment of the arrangement. */
export const SEGMENTS: readonly ScoreSegment[] = [
  ${rows(data.segments)},
]

/** [ms, expression word] at the bar the plan puts it on. */
export const WORDS: readonly ScoreWordRow[] = [
  ${rows(data.words)},
]
`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out =
    process.argv[2] ??
    fileURLToPath(new URL("../../lib/intro/melody.ts", import.meta.url))
  writeFileSync(out, melodySource())
  console.log(`wrote ${out}`)
}

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The title screen's music: an original Liszt-style paraphrase on J. Strauss
// II, "Wein, Weib und Gesang" Op. 333, rendered offline to one recording
// (scripts/intro-music/). This module is its single source of truth: the file,
// its length and the chapter marks the deck seeks to. Chapter TITLES live in
// i18n (`intro.chapters.<id>`), keyed by the ids below.

import type { PublicPath } from "@/lib/base-path"

export const INTRO_AUDIO_SRC =
  "/audio/intro-waltz.m4a" as const satisfies PublicPath

/** Seconds of music. The file runs ~6 s longer: the hall reverb's tail. */
export const INTRO_LENGTH = 232.17

/**
 * Where a looping pass restarts. 3 s into the tail the reverb is ~-50 dB, so
 * the next pass starts from silence instead of clipping a ringing chord.
 */
export const INTRO_LOOP_AT = INTRO_LENGTH + 3

/** Later passes sit back under the menu. */
export const INTRO_REPEAT_GAIN = 0.7

/** Default deck volume (percent): the render peaks at -1.5 dBTP, so 100 never clips. */
export const INTRO_DEFAULT_VOLUME = 60

/** "Previous" restarts the current chapter once it has played this long. */
export const PREVIOUS_RESTARTS_AFTER = 3

type ChapterMark = { readonly id: string; readonly start: number }

// Start times come from the paraphrase engine's section marks
// (scripts/intro-music/paraphrase.mjs, `render().marks`), which the recording
// matches sample-for-sample.
export const INTRO_CHAPTERS = [
  { id: "preludio", start: 0 },
  { id: "cadenza", start: 15.873 },
  { id: "waltz1Animato", start: 26.554 },
  { id: "waltz1SecondStrain", start: 34.789 },
  { id: "linkCMinor", start: 50.587 },
  { id: "waltz2Leggiero", start: 58.856 },
  { id: "linkToAFlat", start: 66.812 },
  { id: "waltz2Dolce", start: 74.945 },
  { id: "development", start: 98.025 },
  { id: "waltz3Tempestoso", start: 106.121 },
  { id: "linkBassRecitative", start: 118.075 },
  { id: "waltz3Brillante", start: 124.049 },
  { id: "waltz4Fanfare", start: 139.969 },
  { id: "waltz4Animato", start: 143.815 },
  { id: "waltz4SecondStrain", start: 159.669 },
  { id: "linkClimb", start: 173.505 },
  { id: "apotheosis", start: 180.554 },
  { id: "coda", start: 201.088 },
] as const satisfies readonly ChapterMark[]

export type IntroChapter = (typeof INTRO_CHAPTERS)[number]
export type IntroChapterId = IntroChapter["id"]

const FIRST: IntroChapter = INTRO_CHAPTERS[0]

/** The chapter at index `i`, wrapping at both ends. */
export function chapterAtIndex(i: number): IntroChapter {
  const n = INTRO_CHAPTERS.length
  return INTRO_CHAPTERS[((i % n) + n) % n] ?? FIRST
}

/**
 * Index of the chapter playing at `seconds`. A 10 ms tolerance so seeking
 * exactly to a mark (float maths) lands IN that chapter, not the one before.
 */
export function chapterIndexAt(seconds: number): number {
  let index = 0
  INTRO_CHAPTERS.forEach(({ start }, i) => {
    if (start <= seconds + 0.01) index = i
  })
  return index
}

/** Media-player "previous": restart the chapter, or go back one if it just began. */
export function previousChapterStart(seconds: number): number {
  const index = chapterIndexAt(seconds)
  const current = chapterAtIndex(index)
  return seconds - current.start > PREVIOUS_RESTARTS_AFTER
    ? current.start
    : chapterAtIndex(index - 1).start
}

/** Media-player "next": the following chapter, wrapping to the top. */
export function nextChapterStart(seconds: number): number {
  return chapterAtIndex(chapterIndexAt(seconds) + 1).start
}

/** Where pressing play should start from: the top once the piece has ended. */
export function resumePoint(seconds: number): number {
  return seconds >= INTRO_LENGTH - 0.05 ? 0 : Math.max(0, seconds)
}

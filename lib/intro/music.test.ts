// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import {
  chapterAtIndex,
  chapterIndexAt,
  INTRO_CHAPTERS,
  INTRO_LENGTH,
  INTRO_LOOP_AT,
  nextChapterStart,
  PREVIOUS_RESTARTS_AFTER,
  previousChapterStart,
  resumePoint,
} from "@/lib/intro/music"

const last = INTRO_CHAPTERS.length - 1

describe("INTRO_CHAPTERS", () => {
  it("starts at 0, is strictly increasing and ends inside the piece", () => {
    expect(INTRO_CHAPTERS[0].start).toBe(0)
    INTRO_CHAPTERS.slice(1).forEach(({ start }, i) => {
      expect(start).toBeGreaterThan(INTRO_CHAPTERS[i]?.start ?? 0)
    })
    expect(INTRO_CHAPTERS[last]?.start).toBeLessThan(INTRO_LENGTH)
  })

  it("has unique ids", () => {
    const ids = INTRO_CHAPTERS.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("loops after the piece ends", () => {
    expect(INTRO_LOOP_AT).toBeGreaterThan(INTRO_LENGTH)
  })
})

describe("chapterIndexAt()", () => {
  it("finds the chapter playing at a time", () => {
    expect(chapterIndexAt(0)).toBe(0)
    expect(chapterIndexAt(20)).toBe(1)
    expect(chapterIndexAt(INTRO_LENGTH)).toBe(last)
  })

  it("lands IN a chapter when seeking to its mark despite float error", () => {
    const mark = INTRO_CHAPTERS[5].start
    expect(chapterIndexAt(mark - 0.005)).toBe(5)
  })

  it("clamps negative times to the first chapter", () => {
    expect(chapterIndexAt(-4)).toBe(0)
  })
})

describe("chapterAtIndex()", () => {
  it("wraps at both ends", () => {
    expect(chapterAtIndex(-1).id).toBe(INTRO_CHAPTERS[last]?.id)
    expect(chapterAtIndex(INTRO_CHAPTERS.length).id).toBe("preludio")
  })
})

describe("previousChapterStart()", () => {
  const start = INTRO_CHAPTERS[3].start

  it("restarts the chapter once it has played a while", () => {
    expect(previousChapterStart(start + PREVIOUS_RESTARTS_AFTER + 1)).toBe(
      start
    )
  })

  it("goes back a chapter right after a chapter starts", () => {
    expect(previousChapterStart(start + 1)).toBe(INTRO_CHAPTERS[2].start)
  })

  it("wraps from the first chapter to the last", () => {
    expect(previousChapterStart(0.5)).toBe(INTRO_CHAPTERS[last]?.start)
  })
})

describe("nextChapterStart()", () => {
  it("steps forward and wraps to the top", () => {
    expect(nextChapterStart(0)).toBe(INTRO_CHAPTERS[1].start)
    expect(nextChapterStart(INTRO_LENGTH)).toBe(0)
  })
})

describe("resumePoint()", () => {
  it("starts over once the piece has ended", () => {
    expect(resumePoint(INTRO_LENGTH)).toBe(0)
    expect(resumePoint(INTRO_LENGTH - 0.01)).toBe(0)
  })

  it("resumes where it paused otherwise", () => {
    expect(resumePoint(42)).toBe(42)
    expect(resumePoint(-1)).toBe(0)
  })
})

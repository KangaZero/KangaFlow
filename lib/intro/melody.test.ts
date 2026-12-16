// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

import { BARS, MELODY, SCORE_LENGTH, SEGMENTS } from "@/lib/intro/melody"
import { INTRO_CHAPTERS, INTRO_LENGTH } from "@/lib/intro/music"

describe("lib/intro/melody.ts", () => {
  it("is what the arrangement renders today (run `just melody`)", () => {
    const dir = mkdtempSync(join(tmpdir(), "melody-"))
    try {
      const out = join(dir, "melody.ts")
      execFileSync("node", ["scripts/intro-music/melody.mjs", out])
      expect(readFileSync(out, "utf8")).toBe(
        readFileSync("lib/intro/melody.ts", "utf8")
      )
    } finally {
      rmSync(dir, { force: true, recursive: true })
    }
  })

  it("matches the recording's length and chapters", () => {
    expect(SCORE_LENGTH).toBeCloseTo(INTRO_LENGTH, 1)
    expect(SEGMENTS.map(([ms]) => ms / 1000)).toEqual(
      INTRO_CHAPTERS.map((chapter) => chapter.start)
    )
  })

  it("is in time order", () => {
    for (const list of [MELODY, BARS])
      for (const [i, row] of list.entries())
        expect(row[0]).toBeGreaterThanOrEqual(list[i - 1]?.[0] ?? 0)
  })
})

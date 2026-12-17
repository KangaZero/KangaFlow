// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import {
  CURSOR_KEYWORDS,
  follow,
  glyphFor,
  type OrbGlyph,
  type OrbPalette,
  orbCursorSheet,
  orbCursorValue,
  orbSvg,
  PRESSED_KEYWORDS,
  paletteExpressions,
  rateFor,
  trailDots,
  trailMetrics,
} from "@/lib/cursor"

// MDN's CSS `cursor` keyword table, checked 2026-12-17
// (developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/cursor).
const MDN_CURSOR_KEYWORDS = [
  "auto",
  "default",
  "none",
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
]

// Distinct, recognisable stand-ins for resolved colours.
const PALETTE: OrbPalette = {
  bad: "rgb(200, 0, 0)",
  deep: "rgb(0, 60, 40)",
  gold: "rgb(230, 180, 40)",
  grey: "rgb(120, 120, 120)",
  greyLight: "rgb(200, 200, 200)",
  hi: "rgb(0, 120, 80)",
  light: "rgb(150, 220, 190)",
  rim: "rgb(0, 30, 20)",
}
const TUNING = { glow: 0.6, size: 32 }

const ALL_GLYPHS: readonly OrbGlyph[] = [
  ...new Set(CURSOR_KEYWORDS.map(glyphFor)),
  "pressed",
  "pointer-pressed",
]

function parseSvg(svg: string): Document {
  return new DOMParser().parseFromString(svg, "image/svg+xml")
}

describe("CURSOR_KEYWORDS", () => {
  it("covers every CSS cursor keyword except none", () => {
    expect([...CURSOR_KEYWORDS].sort()).toEqual(
      MDN_CURSOR_KEYWORDS.filter((keyword) => keyword !== "none").sort()
    )
  })

  it("draws auto as the default orb and every other keyword as itself", () => {
    expect(glyphFor("auto")).toBe("default")
    for (const keyword of CURSOR_KEYWORDS.filter((k) => k !== "auto")) {
      expect(glyphFor(keyword)).toBe(keyword)
    }
  })
})

describe("orbSvg", () => {
  it.each(ALL_GLYPHS)(
    "%s is a well-formed SVG of the requested size",
    (glyph) => {
      const doc = parseSvg(orbSvg(glyph, PALETTE, { glow: 0.6, size: 24 }))
      expect(doc.querySelector("parsererror")).toBeNull()
      const svg = doc.documentElement
      expect(svg.getAttribute("width")).toBe("24")
      expect(svg.getAttribute("height")).toBe("24")
      expect(svg.getAttribute("viewBox")).toBe("0 0 32 32")
    }
  )

  it("draws a different image for every glyph", () => {
    const images = ALL_GLYPHS.map((glyph) => orbSvg(glyph, PALETTE, TUNING))
    expect(new Set(images).size).toBe(ALL_GLYPHS.length)
  })

  it("greys the body for not-allowed and keeps the accent elsewhere", () => {
    expect(orbSvg("not-allowed", PALETTE, TUNING)).toContain(PALETTE.grey)
    expect(orbSvg("not-allowed", PALETTE, TUNING)).not.toContain(PALETTE.deep)
    expect(orbSvg("default", PALETTE, TUNING)).not.toContain(PALETTE.grey)
  })

  it("brightens the halo while pressed, capped at full strength", () => {
    const haloOpacity = (svg: string) =>
      Number(
        parseSvg(svg).querySelector("#h stop")?.getAttribute("stop-opacity")
      )
    expect(haloOpacity(orbSvg("default", PALETTE, TUNING))).toBe(0.48)
    expect(haloOpacity(orbSvg("pressed", PALETTE, TUNING))).toBe(0.65)
    expect(haloOpacity(orbSvg("pressed", PALETTE, { glow: 1, size: 32 }))).toBe(
      0.8
    )
  })
})

describe("orbCursorValue", () => {
  it("is an encoded data URL, a centre hotspot, then the keyword", () => {
    const value = orbCursorValue("pointer", "pointer", PALETTE, TUNING)
    expect(value).toMatch(
      /^url\("data:image\/svg\+xml,[^"]+"\) 16 16, pointer$/
    )
    expect(value).not.toContain("#")
    expect(
      orbCursorValue("grab", "grab", PALETTE, { glow: 0.6, size: 24 })
    ).toMatch(/ 12 12, grab$/)
  })
})

describe("orbCursorSheet", () => {
  const sheet = orbCursorSheet(PALETTE, TUNING)
  const [resting = "", pressed = ""] = sheet.split(":root:active")

  it("defines every token once and swaps only the pressed ones", () => {
    for (const keyword of CURSOR_KEYWORDS) {
      expect(resting.split(`--cursor-${keyword}:`).length - 1).toBe(1)
    }
    const swapped = [...pressed.matchAll(/--cursor-([a-z-]+):/g)].map(
      (match) => match[1]
    )
    expect(swapped).toEqual([...PRESSED_KEYWORDS])
  })

  it("keeps the system cursors in forced colours", () => {
    expect(sheet.startsWith("@media not (forced-colors: active) {")).toBe(true)
  })
})

describe("paletteExpressions", () => {
  it("mixes the accent with neutrals in oklab, never oklch", () => {
    const palette = paletteExpressions("var(--qa-hi)")
    expect(palette.hi).toBe("var(--qa-hi)")
    for (const css of Object.values(palette)) {
      expect(css).not.toContain("oklch")
    }
    expect(palette.light).toBe("color-mix(in oklab, var(--qa-hi) 40%, white)")
  })
})

describe("trail", () => {
  it("shrinks and fades each dot behind the head", () => {
    const dots = trailDots({ glow: 0.6, lag: 0.3, size: 32, trail: 8 })
    expect(dots).toHaveLength(8)
    expect(dots[0]).toEqual({ diameter: 16, id: "dot-0", opacity: 0.38 })
    for (let index = 1; index < dots.length; index++) {
      expect(dots[index]?.diameter).toBeLessThan(dots[index - 1]?.diameter ?? 0)
      expect(dots[index]?.opacity).toBeLessThan(dots[index - 1]?.opacity ?? 0)
    }
    expect(trailDots({ glow: 0.6, lag: 0.3, size: 32, trail: 0 })).toEqual([])
  })

  it("sizes the halo and ripple from the cursor size", () => {
    expect(trailMetrics({ glow: 0.6, lag: 0.3, size: 32, trail: 8 })).toEqual({
      glowPercent: 45,
      halo: 83,
      ripple: 45,
    })
  })

  it("scales a per-frame rate to the elapsed time", () => {
    expect(rateFor(0.3, 1000 / 60)).toBeCloseTo(0.3)
    // Two 60 Hz frames' worth in one 30 Hz frame: 1 - 0.7²
    expect(rateFor(0.3, 2000 / 60)).toBeCloseTo(0.51)
    expect(rateFor(0.3, 0)).toBe(0)
    // Capped at 100 ms, so a stalled tab does not jump straight to the end.
    expect(rateFor(0.3, 5000)).toBeCloseTo(rateFor(0.3, 100))
    expect(rateFor(0.3, 100)).toBeLessThan(1)
  })

  it("eases a step toward the target", () => {
    expect(follow(0, 100, 0.3)).toBe(30)
    expect(follow(40, 40, 0.3)).toBe(40)
    expect(follow(10, 20, 1)).toBe(20)
  })
})

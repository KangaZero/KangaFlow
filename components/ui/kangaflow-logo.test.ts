// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import {
  inkBoxLayout,
  KANGAFLOW_INK_BOX,
  KANGAFLOW_LOGO_D,
  KANGAFLOW_LOGO_TRANSFORM,
  KANGAFLOW_STROKE_WIDTH,
} from "@/components/ui/kangaflow-logo"

const CANVAS = { height: 400, width: 800 } as const

/** Extremes of one cubic Bézier coordinate: t where its derivative is 0. */
function cubicExtremes(p0: number, p1: number, p2: number, p3: number) {
  const a = -p0 + 3 * p1 - 3 * p2 + p3
  const b = 2 * (p0 - 2 * p1 + p2)
  const c = p1 - p0
  const roots =
    Math.abs(a) < 1e-12
      ? [-c / b]
      : [1, -1].map(
          (sign) => (-b + sign * Math.sqrt(b * b - 4 * a * c)) / (2 * a)
        )
  return roots
    .filter((t) => t > 0 && t < 1)
    .map(
      (t) =>
        (1 - t) ** 3 * p0 +
        3 * (1 - t) ** 2 * t * p1 +
        3 * (1 - t) * t ** 2 * p2 +
        t ** 3 * p3
    )
}

/** Painted bounds of the logo, in % of the canvas: path bounds + half stroke. */
function measureInk() {
  expect(KANGAFLOW_LOGO_D).toMatch(/^M[^A-Za-z]+(C[^A-Za-z]+)+$/)
  const [x0 = 0, y0 = 0, ...rest] = (
    KANGAFLOW_LOGO_D.match(/-?\d+(\.\d+)?/g) ?? []
  ).map(Number)
  const xs = [x0]
  const ys = [y0]
  for (let i = 0; i < rest.length; i += 6) {
    const [x1 = 0, y1 = 0, x2 = 0, y2 = 0, x3 = 0, y3 = 0] = rest.slice(
      i,
      i + 6
    )
    const px = xs.at(-1) ?? 0
    const py = ys.at(-1) ?? 0
    xs.push(...cubicExtremes(px, x1, x2, x3), x3)
    ys.push(...cubicExtremes(py, y1, y2, y3), y3)
  }
  const [scale = 1, , , , dx = 0, dy = 0] = (
    KANGAFLOW_LOGO_TRANSFORM.match(/-?\d+(\.\d+)?/g) ?? []
  ).map(Number)
  const half = KANGAFLOW_STROKE_WIDTH / 2
  const left = (Math.min(...xs) - half) * scale + dx
  const right = (Math.max(...xs) + half) * scale + dx
  const top = (Math.min(...ys) - half) * scale + dy
  const bottom = (Math.max(...ys) + half) * scale + dy
  return {
    height: ((bottom - top) / CANVAS.height) * 100,
    left: (left / CANVAS.width) * 100,
    top: (top / CANVAS.height) * 100,
    width: ((right - left) / CANVAS.width) * 100,
  }
}

describe("KANGAFLOW_INK_BOX", () => {
  it("matches the painted stroke of the path (to 0.01%)", () => {
    const ink = measureInk()
    expect(KANGAFLOW_INK_BOX.left).toBeCloseTo(ink.left, 2)
    expect(KANGAFLOW_INK_BOX.top).toBeCloseTo(ink.top, 2)
    expect(KANGAFLOW_INK_BOX.width).toBeCloseTo(ink.width, 2)
    expect(KANGAFLOW_INK_BOX.height).toBeCloseTo(ink.height, 2)
  })
})

describe("inkBoxLayout()", () => {
  it("places the canvas so the drawing stays put inside the clip box", () => {
    const box = { height: 50, left: 25, top: 10, width: 40 }
    expect(inkBoxLayout(box)).toEqual({
      box: { height: "50%", left: "25%", top: "10%", width: "40%" },
      canvas: { height: "200%", left: "-62.5%", top: "-20%", width: "250%" },
    })
  })

  it("is the identity for a box covering the whole canvas", () => {
    const { canvas } = inkBoxLayout({
      height: 100,
      left: 0,
      top: 0,
      width: 100,
    })
    expect(canvas).toEqual({
      height: "100%",
      left: "0%",
      top: "0%",
      width: "100%",
    })
  })
})

"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.

import type { Locale } from "@/lib/i18n"
import { pointOnArc, SKY_ARC } from "@/lib/sky-arc"
import { centreArcPath, countUp, skyMeasurements } from "@/lib/sky-math"
import { cn } from "@/lib/utils"
import { useLocale } from "@/providers/locale-provider"

type Beat = { at: number; dur: number }

/** When each overlay piece runs (ms from play). The single source for both
 * the CSS draw-ins (passed as inline --at / --dur) and the JS count-ups. */
export const MATH_BEATS = {
  chord: { at: 100, dur: 600 },
  cross: { at: 0, dur: 300 },
  dimensions: { at: 200, dur: 1400 },
  orbit: { at: 0, dur: 1400 },
  phi: { at: 1600, dur: 500 },
  phiGlow: { at: 1600, dur: 800 },
  radius: { at: 250, dur: 1200 },
  sagitta: { at: 250, dur: 600 },
  triangle: { at: 250, dur: 500 },
  triangleGlow: { at: 250, dur: 1450 },
} as const satisfies Record<string, Beat>

export const beatStyle = (beat: Beat): React.CSSProperties => ({
  "--at": `${beat.at}ms`,
  "--dur": `${beat.dur}ms`,
})
const glowStyle = (beat: Beat): React.CSSProperties => ({
  "--glow-at": `${beat.at}ms`,
  "--glow-dur": `${beat.dur}ms`,
})

const SLOT = "{v}"

const formatters = new Map<string, Intl.NumberFormat>()
function formatNumber(locale: Locale, value: number, digits: number): string {
  const key = `${locale}:${digits}`
  let format = formatters.get(key)
  if (!format) {
    format = new Intl.NumberFormat(locale, {
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
    })
    formatters.set(key, format)
  }
  return format.format(value)
}

type CountSpec = {
  /** Label with one {v} slot, e.g. "r = {v}". */
  template: string
  from?: number
  to: number
  digits?: number
  beat: Beat
}

/** The final label text plus the data-* attributes startCountUps() reads to
 * count it up. Rendered final, so reduced motion / a skip needs no JS. */
export function counted(
  locale: Locale,
  { template, from = 0, to, digits = 1, beat }: CountSpec
): { attrs: Record<`data-count-${string}`, string | number>; text: string } {
  return {
    attrs: {
      "data-count-at": beat.at,
      "data-count-digits": digits,
      "data-count-dur": beat.dur,
      "data-count-from": from,
      "data-count-template": template,
      "data-count-to": to,
    },
    text: template.replace(SLOT, formatNumber(locale, to, digits)),
  }
}

type CountItem = {
  node: Text
  template: string
  from: number
  to: number
  digits: number
  at: number
  dur: number
}

// The attributes are ours, but they are still read back from the DOM: check
// them rather than trusting the shape.
function readCount(el: Element): CountItem | null {
  if (!(el instanceof HTMLElement || el instanceof SVGElement)) return null
  const { countAt, countDigits, countDur, countFrom, countTemplate, countTo } =
    el.dataset
  const node = el.firstChild
  const nums = [countAt, countDigits, countDur, countFrom, countTo].map(Number)
  const [at, digits, dur, from, to] = nums
  if (
    !(node instanceof Text) ||
    countTemplate === undefined ||
    at === undefined ||
    digits === undefined ||
    dur === undefined ||
    from === undefined ||
    to === undefined ||
    !nums.every(Number.isFinite)
  )
    return null
  return { at, digits, dur, from, node, template: countTemplate, to }
}

/** Counts every [data-count-to] label under `root` up to its final value on
 * one rAF loop. Writes the existing text node (React keeps owning it).
 * Returns a finisher that stops the loop and writes the final values. */
export function startCountUps(root: Element, locale: Locale): () => void {
  const items = Array.from(
    root.querySelectorAll("[data-count-to]"),
    readCount
  ).filter((item): item is CountItem => item !== null)
  const end = Math.max(0, ...items.map((item) => item.at + item.dur))
  const write = (elapsed: number): void => {
    for (const item of items) {
      const value = countUp(item.from, item.to, elapsed, item.at, item.dur)
      item.node.nodeValue = item.template.replace(
        SLOT,
        formatNumber(locale, value, item.digits)
      )
    }
  }
  const start = performance.now()
  let raf = 0
  const frame = (now: number): void => {
    const elapsed = now - start
    write(elapsed)
    if (elapsed < end) raf = requestAnimationFrame(frame)
  }
  write(0)
  raf = requestAnimationFrame(frame)
  return () => {
    cancelAnimationFrame(raf)
    write(Number.POSITIVE_INFINITY)
  }
}

/**
 * The greeting's blueprint: the real construction of the sky arc drawn on
 * it. Chord c and sagitta s as dimension lines, the right triangle
 * (centre, chord midpoint, chord end) whose sides c/2, r − s, r give the
 * radius, the half-angle φ and the orb's angle θ at the centre. Rendered
 * inside the greeting's SVG (same viewBox); the radius line and the p label
 * ride the orb's rotation in login-greeting.tsx. Decorative: aria-hidden.
 */
export function LoginGreetingMath({
  progress,
}: {
  progress: number
}): React.JSX.Element {
  const { locale } = useLocale()
  const m = skyMeasurements(SKY_ARC, progress)
  const { apexY, baseY, cx, cy, startDeg, x0, x1 } = SKY_ARC
  const phiAt = pointOnArc({ ...SKY_ARC, r: 62 }, 270 + m.phiDeg / 2)

  const labels = [
    {
      anchor: "middle",
      beat: MATH_BEATS.chord,
      count: { beat: MATH_BEATS.dimensions, template: "c = {v}", to: m.chord },
      x: cx - 330,
      y: baseY + 22,
    },
    {
      anchor: "start",
      beat: MATH_BEATS.sagitta,
      count: {
        beat: MATH_BEATS.dimensions,
        template: "s = {v}",
        to: m.sagitta,
      },
      x: cx + 12,
      y: apexY + 120,
    },
    {
      anchor: "middle",
      beat: MATH_BEATS.triangle,
      count: {
        beat: MATH_BEATS.dimensions,
        template: "c⁄2 = {v}",
        to: m.halfChord,
      },
      x: (cx + x1) / 2,
      y: baseY - 10,
    },
    {
      anchor: "start",
      beat: MATH_BEATS.triangle,
      count: {
        beat: MATH_BEATS.dimensions,
        template: "r − s = {v}",
        to: m.rMinusS,
      },
      x: cx + 10,
      y: (cy + baseY) / 2 + 5,
    },
    {
      anchor: "start",
      beat: MATH_BEATS.triangle,
      count: { beat: MATH_BEATS.radius, template: "r = {v}", to: m.r },
      x: (cx + x1) / 2 + 8,
      y: (cy + baseY) / 2 + 26,
    },
    {
      anchor: "start",
      beat: MATH_BEATS.phi,
      count: { beat: MATH_BEATS.phi, template: "φ = {v}°", to: m.phiDeg },
      key: true,
      x: phiAt.x + 4,
      y: phiAt.y,
    },
    {
      anchor: "end",
      beat: MATH_BEATS.cross,
      big: true,
      count: {
        beat: MATH_BEATS.orbit,
        from: startDeg,
        template: "θ = {v}°",
        to: m.thetaDeg,
      },
      key: true,
      x: cx - 96,
      y: cy - 28,
    },
  ] as const

  const readout = [
    {
      beat: MATH_BEATS.orbit,
      from: startDeg,
      template: "θ {v}°",
      to: m.thetaDeg,
    },
    { beat: MATH_BEATS.radius, template: "r {v}", to: m.r },
    { beat: MATH_BEATS.orbit, template: "p {v}%", to: m.progress * 100 },
  ].map((spec) => counted(locale, spec))

  return (
    <>
      <g aria-hidden className="lg-math" data-env-part="greet-math">
        <path
          className="lg-m lg-m-draw"
          d={`M ${cx - 10} ${cy} H ${cx + 10} M ${cx} ${cy - 10} V ${cy + 10}`}
          pathLength={1}
          style={beatStyle(MATH_BEATS.cross)}
        />
        <path
          className="lg-m lg-m-dash lg-m-fade"
          d={`M ${x0} ${baseY} H ${x1}`}
          style={beatStyle(MATH_BEATS.chord)}
        />
        <path
          className="lg-m lg-m-fade"
          d={`M ${x0} ${baseY - 8} v 16 M ${x1} ${baseY - 8} v 16`}
          style={beatStyle(MATH_BEATS.chord)}
        />
        <path
          className="lg-m lg-m-dash lg-m-fade"
          d={`M ${cx} ${apexY} V ${baseY}`}
          style={beatStyle(MATH_BEATS.sagitta)}
        />
        {/* Pythagoras: r² = (c/2)² + (r − s)², with its right-angle mark. */}
        <path
          className="lg-m lg-m-draw lg-m-glow"
          d={`M ${cx} ${cy} L ${cx} ${baseY} L ${x1} ${baseY} Z`}
          pathLength={1}
          style={{
            ...beatStyle(MATH_BEATS.triangle),
            ...glowStyle(MATH_BEATS.triangleGlow),
          }}
        />
        <path
          className="lg-m lg-m-fade"
          d={`M ${cx + 12} ${baseY} v 12 h -12`}
          style={beatStyle(MATH_BEATS.triangle)}
        />
        {/* φ: straight up to the chord end; 2φ is the whole sweep. */}
        <path
          className="lg-m lg-m-draw lg-m-glow"
          d={centreArcPath(SKY_ARC, 46, 270, 270 + m.phiDeg)}
          pathLength={1}
          style={{
            ...beatStyle(MATH_BEATS.phi),
            ...glowStyle(MATH_BEATS.phiGlow),
          }}
        />
        {/* θ: from the left horizon to the orb, drawn with the orbit. */}
        <path
          className="lg-m lg-m-draw lg-m-orbit"
          d={centreArcPath(
            SKY_ARC,
            70,
            startDeg,
            Math.max(startDeg + 0.01, m.thetaDeg)
          )}
          pathLength={1}
          style={beatStyle(MATH_BEATS.orbit)}
        />
        {labels.map((label) => {
          const { attrs, text } = counted(locale, label.count)
          const key = "key" in label
          return (
            <text
              className={cn(
                "lg-m-text lg-m-fade",
                key && "lg-m-key",
                "big" in label && "lg-m-big"
              )}
              data-env-part={key ? "greet-math-key" : "greet-math-text"}
              key={label.count.template}
              style={beatStyle(label.beat)}
              textAnchor={label.anchor}
              x={label.x}
              y={label.y}
              {...attrs}
            >
              {text}
            </text>
          )
        })}
      </g>
      {/* Phones: the drawing is hidden; one counted line under the orb. */}
      <text
        aria-hidden
        className="lg-m-text lg-m-readout"
        data-env-part="greet-math-text"
        textAnchor="middle"
        x={500}
        y={232}
      >
        {/* SVG collapses spaces, so the gap between values is a dx. */}
        {readout.map(({ attrs, text }, i) => (
          <tspan
            dx={i === 0 ? undefined : "1.2em"}
            key={String(attrs["data-count-template"])}
            {...attrs}
          >
            {text}
          </tspan>
        ))}
      </text>
    </>
  )
}

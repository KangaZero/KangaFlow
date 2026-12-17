// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import { scale, TONIC } from "@/lib/sfx/catalog"
import {
  degreeOf,
  fold,
  karplusStrong,
  type StringModel,
  snapToKey,
} from "@/lib/sfx/instruments"

const SR = 48_000
const LUTE: StringModel = {
  bright: 0.25,
  pick: 0.18,
  seed: 53,
  soft: 0.45,
  t60: 1,
}

/** Pitch by autocorrelation over a search window around the expected period. */
function pitchOf(samples: Float32Array, expected: number): number {
  const from = Math.floor((SR / expected) * 0.8)
  const to = Math.ceil((SR / expected) * 1.25)
  const start = 2000
  const span = 4096
  let bestLag = from
  let best = Number.NEGATIVE_INFINITY
  for (let lag = from; lag <= to; lag++) {
    let sum = 0
    for (let i = start; i < start + span; i++)
      sum += (samples[i] ?? 0) * (samples[i + lag] ?? 0)
    if (sum > best) {
      best = sum
      bestLag = lag
    }
  }
  // Parabolic interpolation around the best integer lag.
  const at = (lag: number) => {
    let sum = 0
    for (let i = start; i < start + span; i++)
      sum += (samples[i] ?? 0) * (samples[i + lag] ?? 0)
    return sum
  }
  const [a, b, c] = [at(bestLag - 1), best, at(bestLag + 1)]
  const shift = (a - c) / (2 * (a - 2 * b + c))
  return SR / (bestLag + shift)
}

const rms = (x: Float32Array, from: number, to: number): number => {
  let sum = 0
  for (let i = from; i < to; i++) sum += (x[i] ?? 0) ** 2
  return Math.sqrt(sum / (to - from))
}

describe("karplusStrong", () => {
  it("is finite, normalised and repeatable for a seed", () => {
    const a = karplusStrong(SR, 440, LUTE, 0.5)
    expect(a.length).toBe(SR * 0.5)
    expect(a.every(Number.isFinite)).toBe(true)
    expect(Math.max(...a.map(Math.abs))).toBeCloseTo(1)
    expect(karplusStrong(SR, 440, LUTE, 0.5)).toEqual(a)
  })

  it("decays by about its T60", () => {
    const x = karplusStrong(SR, 330, LUTE, 1.2)
    const early = rms(x, 0, SR * 0.05)
    const late = rms(x, SR * 0.95, SR * 1.05)
    const db = 20 * Math.log10(late / early)
    expect(db).toBeLessThan(-40)
    expect(db).toBeGreaterThan(-80)
  })

  it("is in tune to within 5 cents (fractional delay)", () => {
    for (const f of [scale(-7), scale(0), scale(4), scale(9)]) {
      const x = karplusStrong(SR, f, LUTE, 0.4)
      const cents = 1200 * Math.log2(pitchOf(x, f) / f)
      expect(Math.abs(cents)).toBeLessThan(5)
    }
  })
})

describe("pitch helpers", () => {
  it("fold moves by octaves into the range", () => {
    expect(fold(100, 200, 400)).toBe(200)
    expect(fold(1000, 200, 400)).toBe(250)
    expect(fold(300, 200, 400)).toBe(300)
  })

  it("snapToKey lands on E♭ major", () => {
    expect(snapToKey(TONIC * 1.01)).toBeCloseTo(TONIC)
    // A natural (lydian's 4th) is not in E♭ major: it snaps to A♭ or B♭.
    const a = snapToKey(TONIC * 2 ** (6 / 12))
    expect([scale(3), scale(4)].some((f) => Math.abs(f - a) < 0.01)).toBe(true)
    // Timpani tuning: tonic and dominant only.
    expect(snapToKey(TONIC * 2 ** (3 / 12), [0, 7])).toBeCloseTo(TONIC)
  })

  it("degreeOf inverts scale", () => {
    for (const i of [-10, -3, 0, 5, 14]) expect(degreeOf(scale(i))).toBe(i)
  })
})

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Loudness read from the title music's AnalyserNode, one level per frequency
// band. Pure, so the deck's meter and the scene's swell share one tested
// reading of the spectrum (hooks/use-intro-levels.ts runs it per frame).

/** A frequency band in Hz: [low, high). */
export type Band = readonly [low: number, high: number]

/** The FFT bins [from, to) that cover a band. */
export type BinRange = readonly [from: number, to: number]

/** The bins covering `band` when each bin is `binHz` wide; at least one. */
export function bandBins([low, high]: Band, binHz: number): BinRange {
  const from = Math.floor(low / binHz)
  return [from, Math.max(from + 1, Math.ceil(high / binHz))]
}

/**
 * Mean magnitude of the bins in `range` (byte data, 0–255) as 0–1, times
 * `gain`, capped at 1. Bins past the end of `data` count as silence.
 */
export function bandLevel(
  data: Uint8Array,
  [from, to]: BinRange,
  gain: number
): number {
  let sum = 0
  for (let bin = from; bin < to; bin++) sum += data[bin] ?? 0
  return Math.min(1, (sum / ((to - from) * 255)) * gain)
}

/** Maps a 0–1 level onto [rest, 1], so silence still shows `rest`. */
export function liftLevel(level: number, rest: number): number {
  return rest + (1 - rest) * level
}

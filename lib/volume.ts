// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// One 0–100 volume scale for every slider on the site (master, piano, media
// player) and the pure maths around it. Kept free of React and Web Audio so
// the audio graph, the sliders and the speaker icons all read the same rules.

export const VOLUME_MIN = 0
export const VOLUME_MAX = 100

declare const volumeBrand: unique symbol
/**
 * A level on the 0–100 scale, made only by clampVolume (and the helpers built
 * on it). Branded so a number in some other unit cannot pass for one: a
 * preset index, a 0–1 gain, a raw slider value. `usePianoVoices("grand", 2)`
 * compiled against `number` and played the strip at 2/100; now it fails.
 */
export type Volume = number & { readonly [volumeBrand]: true }

/** One arrow-key press, and one ←/→ step on a settings row. */
export const VOLUME_STEP = 5
/** From here up the speaker icon shows both waves (the media player's rule). */
export const VOLUME_LOUD = 70

export const DEFAULT_MASTER_VOLUME = clampVolume(VOLUME_MAX)
// 85² ≈ 0.72: the same loudness as the piano's old default step (2 → gain 0.7).
export const DEFAULT_PIANO_VOLUME = clampVolume(85)

export const VOLUME_ICONS = ["off", "low", "high"] as const
export type VolumeIcon = (typeof VOLUME_ICONS)[number]

/** A whole number in 0–100; anything non-finite counts as silence. */
export function clampVolume(value: number): Volume {
  const whole = Number.isFinite(value) ? Math.round(value) : VOLUME_MIN
  // The one place a number becomes a Volume: it is a whole 0–100 here.
  return Math.min(VOLUME_MAX, Math.max(VOLUME_MIN, whole)) as Volume
}

/** `value` moved one step down (-1) or up (1), kept in range. */
export function stepVolume(
  value: number,
  direction: -1 | 1,
  step: number = VOLUME_STEP
): Volume {
  return clampVolume(value + direction * step)
}

/**
 * Linear gain for a volume. Squared, because loudness is heard roughly
 * logarithmically: on a straight line, 50% would sound barely quieter than
 * 100%, while (50/100)² = 0.25 is a clear step down (about −12 dB).
 */
export function volumeGain(volume: Volume): number {
  const fraction = volume / VOLUME_MAX
  return fraction * fraction
}

/** What a level sounds like after another level scales it (master × piano). */
export function combinedVolume(outer: Volume, inner: Volume): Volume {
  return clampVolume((outer * inner) / VOLUME_MAX)
}

/** Which speaker icon a level shows: crossed out, one wave or two. */
export function volumeIcon(volume: number, muted = false): VolumeIcon {
  if (muted || volume <= VOLUME_MIN) return "off"
  return volume < VOLUME_LOUD ? "low" : "high"
}

/** A volume read back from storage, or `fallback` when it is missing or junk. */
export function parseVolume(raw: string | null, fallback: Volume): Volume {
  if (raw === null || raw.trim() === "") return fallback
  const value = Number(raw)
  return Number.isFinite(value) ? clampVolume(value) : fallback
}

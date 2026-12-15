"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Per-frame band levels of the title music, for visuals that follow it (the
// deck's meter, the scene's swell). The levels come from the AnalyserNode on
// the music's audio graph, so no note data ships with the page.
//
// It runs only while the caller allows it (motion on, not paused) AND the
// music is audibly playing; otherwise `onRest` puts the visual back at rest.
// The callbacks are Effect Events, so they always see fresh props without
// restarting the loop.

import { useEffect, useEffectEvent } from "react"

import type { IntroMusic } from "@/hooks/use-intro-music"
import { type Band, bandBins, bandLevel } from "@/lib/intro/levels"

export type IntroLevelsOptions = {
  /** The bands to read, low to high. Keep the array stable (module scope). */
  readonly bands: readonly Band[]
  /** The caller's own gate: motion allowed and not paused. */
  readonly enabled: boolean
  /** Multiplies each band's mean before it is capped at 1. */
  readonly gain: number
  /** Called once per frame with one 0–1 level per band. */
  readonly onLevels: (levels: readonly number[]) => void
  /** Called whenever the loop stops, to put the visual back at rest. */
  readonly onRest: () => void
}

export function useIntroLevels(
  music: IntroMusic,
  { bands, enabled, gain, onLevels, onRest }: IntroLevelsOptions
): void {
  const { analyser, muted, playing } = music
  const active = enabled && playing && !muted
  const draw = useEffectEvent(onLevels)
  const rest = useEffectEvent(onRest)

  useEffect(() => {
    const node = analyser.current
    if (!(active && node)) {
      rest()
      return
    }
    const data = new Uint8Array(node.frequencyBinCount)
    const binHz = node.context.sampleRate / node.fftSize
    const ranges = bands.map((band) => bandBins(band, binHz))
    const levels = ranges.map(() => 0)
    let frame = 0
    const tick = (): void => {
      frame = requestAnimationFrame(tick)
      node.getByteFrequencyData(data)
      for (const [index, range] of ranges.entries())
        levels[index] = bandLevel(data, range, gain)
      draw(levels)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      rest()
    }
  }, [active, analyser, bands, gain])
}

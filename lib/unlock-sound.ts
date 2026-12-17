// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Synthesised achievement-unlock sound (no audio files): a plan of timed
// events per rarity (pure, tested) and a scheduler that turns the plan into
// Web Audio nodes. Gentle levels; layers grow with rarity:
//   riser during the capsule rattle → crack + pop at the open → chime
//   arpeggio at the impact, + low boom from rare, + high shimmer from legendary.
// playUnlockSound keeps only the capsule layers (riser/crack/pop), played on
// the Baroque ensemble (harpsichord run + timpani roll, a timpani-and-chord
// crack, a lute pop), and voices the reward with the `unlock-<rarity>` recipe
// from lib/sfx.

import { rarityLevel, unlockTimeline } from "@/lib/achievement-unlock"
import type { Rarity } from "@/lib/achievements"
import { SFX_RECIPES, scale, TONIC } from "@/lib/sfx/catalog"
import { SFX_MASTER_GAIN } from "@/lib/sfx/context"
import {
  degreeOf,
  harpsichord,
  lute,
  noiseHit,
  snapToKey,
  timpani,
  timpaniRoll,
} from "@/lib/sfx/instruments"
import { sfxMaster } from "@/lib/sfx/play"
import { renderPlan, reverbBus } from "@/lib/sfx/synth"

export type SoundEvent =
  | {
      kind: "riser"
      at: number
      duration: number
      from: number
      to: number
      gain: number
    }
  | { kind: "crack"; at: number; gain: number }
  | { kind: "pop"; at: number; gain: number }
  | {
      kind: "tone"
      at: number
      duration: number
      frequency: number
      wave: "triangle" | "sine"
      gain: number
    }
  | { kind: "boom"; at: number; gain: number }

// C major arpeggio (C5 E5 G5 C6 E6 G6): more notes for rarer unlocks.
const ARPEGGIO = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98] as const
const SHIMMER = [2093, 2637, 3136] as const
const MASTER = 0.6 // overall gentleness

/**
 * Seconds-from-mount schedule for an unlock. `reduced` (no capsule animation)
 * keeps only the reward chime at the start, so sound never runs ahead of
 * visuals that are not there.
 */
export function unlockSoundPlan(
  rarity: Rarity,
  reduced: boolean
): SoundEvent[] {
  const level = rarityLevel(rarity)
  const t = unlockTimeline(rarity)
  const impact = reduced ? 0 : t.impactAt / 1000
  const events: SoundEvent[] = []
  if (!reduced) {
    events.push({
      at: t.rattleStart / 1000,
      duration: t.rattle / 1000,
      from: 110,
      gain: 0.03 * MASTER,
      kind: "riser",
      to: 440 + level * 120,
    })
    events.push({
      at: t.openAt / 1000,
      gain: (0.25 + level * 0.03) * MASTER,
      kind: "crack",
    })
    if (level >= 3)
      events.push({
        at: t.openAt / 1000 + 0.06,
        gain: 0.2 * MASTER,
        kind: "crack",
      })
    events.push({ at: t.openAt / 1000, gain: 0.18 * MASTER, kind: "pop" })
  }
  ARPEGGIO.slice(0, 2 + level).forEach((frequency, i) => {
    events.push({
      at: impact + i * 0.065,
      duration: 0.5 + level * 0.1,
      frequency,
      gain: (0.08 + level * 0.012) * MASTER,
      kind: "tone",
      wave: "triangle",
    })
  })
  if (level >= 2) events.push({ at: impact, gain: 0.22 * MASTER, kind: "boom" })
  if (level >= 3) {
    SHIMMER.forEach((frequency, i) => {
      events.push({
        at: impact + 0.25 + i * 0.05,
        duration: 0.9,
        frequency,
        gain: 0.025 * MASTER,
        kind: "tone",
        wave: "sine",
      })
    })
  }
  return events
}

export type CapsuleEvent = Extract<
  SoundEvent,
  { kind: "riser" | "crack" | "pop" }
>

const isCapsuleEvent = (event: SoundEvent): event is CapsuleEvent =>
  event.kind === "riser" || event.kind === "crack" || event.kind === "pop"

// Level trims matching the earlier oscillator layers (offline-render calibrated).
const CAPSULE_TRIM = {
  crack: 0.1075,
  pop: 1.6965,
  riser: 1.0366,
} as const satisfies Record<CapsuleEvent["kind"], number>
// The capsule sits in the room with the reward, with a little hall.
const CAPSULE_HALL = 0.2

/**
 * Build the capsule layers into `master` (the effects bus), offset from
 * `startAt`. Plan gains were set for the app master directly, so they are
 * divided by the effects bus's own gain.
 */
export function renderCapsule(
  ctx: BaseAudioContext,
  master: AudioNode,
  events: readonly CapsuleEvent[],
  startAt: number
): void {
  const bus = reverbBus(ctx, master)
  const out = ctx.createGain()
  out.connect(bus.dry)
  const send = ctx.createGain()
  send.gain.value = CAPSULE_HALL
  out.connect(send).connect(bus.wet)
  for (const event of events) {
    const t = startAt + event.at
    const gain = (event.gain / SFX_MASTER_GAIN) * CAPSULE_TRIM[event.kind]
    switch (event.kind) {
      case "riser": {
        // A harpsichord run up the scale under a crescendo timpani roll.
        const from = degreeOf(event.from)
        const notes = Math.max(4, degreeOf(event.to) - from + 1)
        for (let k = 0; k < notes; k++) {
          const p = k / (notes - 1)
          const at = t + event.duration * p ** 0.7 * 0.95
          harpsichord(
            ctx,
            out,
            at,
            scale(from + k),
            0.12,
            gain * (0.3 + 0.7 * p)
          )
        }
        timpaniRoll(ctx, out, t, event.duration, gain * 0.6, snapToKey(98, [7]))
        break
      }
      case "crack":
        // The drum on the low tonic and a spread chord: the capsule splits.
        timpani(ctx, out, t, TONIC / 4, gain)
        for (const [k, degree] of [-7, -5, -3, 0].entries())
          harpsichord(ctx, out, t + k * 0.006, scale(degree), 0.5, gain * 0.6)
        break
      case "pop":
        lute(ctx, out, t, scale(7), 0.3, gain)
        noiseHit(ctx, out, t, 0.02, gain * 0.4, "bandpass", 900, 2)
        break
      default:
        event satisfies never
    }
  }
}

/**
 * The capsule part of an unlock (riser during the rattle, crack + pop at the
 * open), synced to the capsule visuals. The reward itself is the
 * unlock recipe from lib/sfx (played at the impact beat by playUnlockSound).
 */
export function unlockCapsulePlan(
  rarity: Rarity,
  reduced: boolean
): CapsuleEvent[] {
  return unlockSoundPlan(rarity, reduced).filter(isCapsuleEvent)
}

/**
 * Play only when the user opted in. The context comes from `getAudio`, which is
 * NOT called at all when sound is off, so nothing is created in that case.
 * Capsule events stay timed to the animation; the reward recipe
 * plays at the impact beat (at once under reduced motion: no capsule).
 * Returns whether anything was scheduled.
 */
export function playUnlockSound({
  enabled,
  rarity,
  reduced,
  getAudio,
}: {
  enabled: boolean
  rarity: Rarity
  reduced: boolean
  getAudio: () => AudioContext | null
}): boolean {
  if (!enabled) return false
  const audio = getAudio()
  if (!audio) return false
  renderCapsule(
    audio,
    sfxMaster(audio),
    unlockCapsulePlan(rarity, reduced),
    audio.currentTime
  )
  const impact = reduced ? 0 : unlockTimeline(rarity).impactAt / 1000
  renderPlan(
    audio,
    sfxMaster(audio),
    SFX_RECIPES[`unlock-${rarity}`]({}),
    audio.currentTime + 0.02 + impact
  )
  return true
}

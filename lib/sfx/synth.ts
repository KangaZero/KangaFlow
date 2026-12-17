// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Renders an SfxPlan into Web Audio nodes: each event kind is a role played
// on a Baroque instrument (lib/sfx/instruments.ts), level-matched by a
// calibrated trim, into a shared convolution-reverb bus (synthetic impulse
// responses: a bright hall, and a darker short room for negatives).
// Browser-only; plans and the string model are tested instead.

import { type SfxEvent, type SfxPlan, scale } from "@/lib/sfx/catalog"
import {
  buffStop,
  glissando,
  harpsichord,
  krummhorn,
  lute,
  organ,
  organPedal,
  snapToKey,
  timpani,
} from "@/lib/sfx/instruments"

export type ReverbBus = {
  dry: GainNode
  wet: ConvolverNode
  dark: ConvolverNode
}
const buses = new WeakMap<AudioNode, ReverbBus>()

/** Exponentially decaying stereo noise; `dark` smooths it (duller tail). */
export function makeImpulse(
  ctx: BaseAudioContext,
  seconds: number,
  dark: boolean
): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let previous = 0
    for (let i = 0; i < length; i++) {
      let x = Math.random() * 2 - 1
      if (dark) {
        previous = previous * 0.88 + x * 0.12
        x = previous * 2.6
      }
      data[i] = x * (1 - i / length) ** (dark ? 3.4 : 2.6)
    }
  }
  return buffer
}

/** The reverb bus feeding `master`, created once per master node. */
export function reverbBus(ctx: BaseAudioContext, master: AudioNode): ReverbBus {
  const cached = buses.get(master)
  if (cached) return cached
  const dry = ctx.createGain()
  dry.connect(master)
  const wet = ctx.createConvolver()
  wet.buffer = makeImpulse(ctx, 2.2, false)
  const wetGain = ctx.createGain()
  wetGain.gain.value = 0.55
  wet.connect(wetGain).connect(master)
  const dark = ctx.createConvolver()
  dark.buffer = makeImpulse(ctx, 1.4, true)
  const darkGain = ctx.createGain()
  darkGain.gain.value = 0.45
  dark.connect(darkGain).connect(master)
  const created = { dark, dry, wet }
  buses.set(master, created)
  return created
}

/**
 * Per-role level trims: the Baroque voices are energy-matched to the earlier
 * oscillator voices, so every recipe's gains keep meaning what they meant.
 * Measured by an offline render of every event of each role (in E♭).
 * "drop" is `tone` with a pitch drop (the mythic sub), voiced by the pedal.
 */
const TRIM = {
  bloop: 1.4441,
  celesta: 3.0031,
  choir: 0.5545,
  clicks: 1.6283,
  crystal: 5.9293,
  drop: 0.2973,
  meow: 0.2106,
  plink: 2.1217,
  pluck: 2.4026,
  sparkle: 3.5607,
  swoosh: 0.4083,
  thud: 0.4511,
  tone: 1.1158,
} as const satisfies Record<SfxEvent["kind"] | "drop", number>

// The cat's meow as a four-note harpsichord motif (pitches of the old glide).
const MEOW = [
  [0, 520],
  [0.06, 700],
  [0.12, 780],
  [0.26, 590],
] as const

function renderEvent(
  ctx: BaseAudioContext,
  out: AudioNode,
  t0: number,
  event: SfxEvent
): void {
  const t = t0 + event.at
  switch (event.kind) {
    case "celesta": {
      const gain = event.gain * TRIM.celesta
      harpsichord(ctx, out, t, event.f, event.dur, gain, "coupled")
      return
    }
    case "crystal": {
      const gain = event.gain * TRIM.crystal
      harpsichord(ctx, out, t, event.f, event.dur, gain, "4′")
      return
    }
    case "pluck":
      lute(ctx, out, t, event.f, event.dur, event.gain * TRIM.pluck)
      return
    case "bloop": {
      const dur = Math.min(event.dur * 2, 0.3)
      lute(ctx, out, t, event.f, dur, event.gain * TRIM.bloop)
      return
    }
    case "plink":
      buffStop(ctx, out, t, event.f, event.gain * TRIM.plink)
      return
    case "choir": {
      const gain = event.gain * TRIM.choir
      organ(ctx, out, t, event.freqs, event.attack, event.dur, gain)
      return
    }
    case "sparkle":
      // High 4′ notes scattered over the spread, randomised per play.
      for (let i = 0; i < event.count; i++) {
        const f = scale(14 + Math.floor(Math.random() * 7))
        const gain = event.gain * TRIM.sparkle * (0.5 + Math.random() * 0.5)
        harpsichord(
          ctx,
          out,
          t + Math.random() * event.spread,
          f,
          0.12,
          gain,
          "4′"
        )
      }
      return
    case "thud":
      timpani(ctx, out, t, event.f, event.gain * TRIM.thud)
      return
    case "swoosh":
      glissando(ctx, out, t, { ...event, gain: event.gain * TRIM.swoosh })
      return
    case "meow":
      for (const [at, f] of MEOW)
        harpsichord(
          ctx,
          out,
          t + at,
          snapToKey(f),
          0.35,
          event.gain * TRIM.meow
        )
      return
    case "tone":
      if (event.to === undefined)
        krummhorn(ctx, out, t, event.f, event.dur, event.gain * TRIM.tone)
      else organPedal(ctx, out, t, event.dur, event.gain * TRIM.drop)
      return
    case "clicks":
      // Damped buff-stop ticks at random pitches: quills on felt.
      for (let i = 0; i < event.count; i++)
        buffStop(
          ctx,
          out,
          t + i * event.spacing,
          600 + Math.random() * 800,
          event.gain * TRIM.clicks
        )
      return
    default:
      event satisfies never
  }
}

/** Duration (s) until the plan's last event has decayed (for voice tracking). */
export function planDuration(plan: SfxPlan): number {
  return (
    Math.max(
      ...plan.events.map(
        (event) =>
          event.at +
          ("dur" in event ? event.dur : 0.4) +
          ("attack" in event ? event.attack : 0)
      )
    ) + 0.3
  )
}

export function renderPlan(
  ctx: BaseAudioContext,
  master: AudioNode,
  plan: SfxPlan,
  startAt: number
): void {
  const b = reverbBus(ctx, master)
  const out = ctx.createGain()
  out.connect(b.dry)
  if (plan.wet > 0) {
    const send = ctx.createGain()
    send.gain.value = plan.wet
    out.connect(send).connect(plan.dark ? b.dark : b.wet)
  }
  for (const event of plan.events) renderEvent(ctx, out, startAt, event)
}

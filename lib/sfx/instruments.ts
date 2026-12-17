// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The Baroque ensemble every app sound plays on: harpsichord, lute, buff stop,
// chamber organ, krummhorn, organ pedal and timpani. The plucked strings are
// Karplus–Strong: a pure sample generator (unit-tested, no Web Audio) whose
// output is cached per context and pitch as an AudioBuffer. The winds are
// PeriodicWave oscillators. Pitches fold into each instrument's range; the
// timpani and the cat motif snap to E♭ major.

import { SCALE_STEPS, scale, TONIC } from "@/lib/sfx/catalog"

export const clamp = (x: number, lo: number, hi: number): number =>
  Math.min(hi, Math.max(lo, x))

/* ── Pitch helpers (pure) ───────────────────────────────────────────── */

/** Move `f` by whole octaves into [lo, hi). */
export function fold(f: number, lo: number, hi: number): number {
  let x = f
  while (x >= hi) x /= 2
  while (x < lo) x *= 2
  return x
}

/** Nearest pitch whose semitone offset from the tonic is in `classes`. */
export function snapToKey(
  f: number,
  classes: readonly number[] = SCALE_STEPS
): number {
  const semis = 12 * Math.log2(f / TONIC)
  const base = Math.floor(semis / 12) * 12
  let best = f
  let bestDistance = Number.POSITIVE_INFINITY
  for (const octave of [base - 12, base, base + 12])
    for (const step of classes) {
      const distance = Math.abs(octave + step - semis)
      if (distance < bestDistance) {
        bestDistance = distance
        best = TONIC * 2 ** ((octave + step) / 12)
      }
    }
  return best
}

/** Scale index whose pitch is nearest `f` (the inverse of `scale`). */
export function degreeOf(f: number): number {
  let best = 0
  let bestDistance = Number.POSITIVE_INFINITY
  for (let i = -42; i <= 42; i++) {
    const distance = Math.abs(Math.log2(scale(i) / f))
    if (distance < bestDistance) {
      bestDistance = distance
      best = i
    }
  }
  return best
}

/* ── Karplus–Strong string (pure) ───────────────────────────────────── */

/** Small seeded PRNG, so a string's excitation (and its test) is repeatable. */
function mulberry32(seed: number): () => number {
  let a = seed | 0
  return () => {
    a = (a + 0x6d_2b_79_f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

export type StringModel = {
  /** Seconds to decay by 60 dB. */
  t60: number
  /** 0 = darkest loop filter, 1 = brightest. */
  bright: number
  /** Pluck position along the string (0–0.5): a comb notch in the tone. */
  pick: number
  /** Lowpass on the excitation noise (0 = hard plectrum, 1 = soft finger). */
  soft: number
  seed: number
}

/**
 * Samples of one plucked string at `f` Hz, normalised to a peak of 1.
 * Delay line of the period, a two-tap averaging lowpass in the loop, a
 * first-order allpass for the fractional part of the period (so the pitch is
 * exact), and a per-period loop gain chosen for the requested T60.
 */
export function karplusStrong(
  sampleRate: number,
  f: number,
  model: StringModel,
  seconds: number
): Float32Array<ArrayBuffer> {
  const n = Math.ceil(sampleRate * seconds)
  const y = new Float32Array(n)
  const weight = 0.5 - 0.45 * model.bright // 0.5 = darkest
  const total = sampleRate / f
  const period = Math.max(2, Math.floor(total - weight - 0.1))
  const fraction = total - weight - period
  const allpass = (1 - fraction) / (1 + fraction)
  const loopGain = 0.001 ** (1 / (f * model.t60))
  const random = mulberry32(model.seed)

  const excitation = new Float32Array(period)
  let smoothed = 0
  for (let i = 0; i < period; i++) {
    smoothed += (random() * 2 - 1 - smoothed) * (1 - model.soft)
    excitation[i] = smoothed
  }
  const notch = Math.round(model.pick * period)
  if (notch > 0)
    for (let i = period - 1; i >= notch; i--)
      excitation[i] = (excitation[i] ?? 0) - (excitation[i - notch] ?? 0)
  let mean = 0
  for (const v of excitation) mean += v
  mean /= period

  let x1 = 0
  let y1 = 0
  let peak = 0
  for (let i = 0; i < n; i++) {
    const a = i >= period ? (y[i - period] ?? 0) : 0
    const b = i > period ? (y[i - period - 1] ?? 0) : 0
    const lowpassed = (1 - weight) * a + weight * b
    const shifted = allpass * lowpassed + x1 - allpass * y1
    x1 = lowpassed
    y1 = shifted
    const input = i < period ? (excitation[i] ?? 0) - mean : 0
    const v = input + loopGain * shifted
    y[i] = v
    peak = Math.max(peak, Math.abs(v))
  }
  if (peak > 0) for (let i = 0; i < n; i++) y[i] = (y[i] ?? 0) / peak
  return y
}

/* ── Web Audio building blocks ──────────────────────────────────────── */

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>()

/** Two seconds of white noise, created once per context. */
export function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const cached = noiseBuffers.get(ctx)
  if (cached) return cached
  const buffer = ctx.createBuffer(
    1,
    Math.floor(ctx.sampleRate * 2),
    ctx.sampleRate
  )
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  noiseBuffers.set(ctx, buffer)
  return buffer
}

function envelope(
  ctx: BaseAudioContext,
  t: number,
  attack: number,
  peak: number,
  decay: number,
  hold = 0
): GainNode {
  const gain = ctx.createGain()
  const top = Math.max(peak, 0.0002)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.linearRampToValueAtTime(top, t + attack)
  if (hold > 0) gain.gain.setValueAtTime(top, t + attack + hold)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + decay)
  return gain
}

/** [type, frequency, Q, gain dB] */
type Filter = readonly [BiquadFilterType, number, number, number]

/**
 * A biquad chain ending in `out`; returns its INPUT. Connect a source to the
 * result and the result's tail is already wired: never write
 * `src.connect(chain(…)).connect(x)`, since connect() returns its argument
 * (the chain's head) and that would bypass every filter after it.
 */
function chain(
  ctx: BaseAudioContext,
  out: AudioNode,
  filters: readonly Filter[]
): AudioNode {
  let node = out
  for (const [type, frequency, q, gainDb] of [...filters].reverse()) {
    const biquad = ctx.createBiquadFilter()
    biquad.type = type
    biquad.frequency.value = frequency
    biquad.Q.value = q
    biquad.gain.value = gainDb
    biquad.connect(node)
    node = biquad
  }
  return node
}

/** One decaying sine partial; `glideFrom` bends into the pitch (drum heads). */
function partial(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  f: number,
  amp: number,
  decay: number,
  glideFrom?: number
): void {
  if (f >= 0.45 * ctx.sampleRate || amp <= 0) return
  const osc = ctx.createOscillator()
  osc.frequency.setValueAtTime(glideFrom ?? f, t)
  if (glideFrom !== undefined)
    osc.frequency.exponentialRampToValueAtTime(f, t + 0.07)
  const amplitude = envelope(ctx, t, 0.002, amp, decay)
  amplitude.connect(out)
  osc.connect(amplitude)
  osc.start(t)
  osc.stop(t + 0.002 + decay + 0.05)
}

/** A filtered noise burst (jack thumps, chiff, drum skin). */
export function noiseHit(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  dur: number,
  amp: number,
  type: BiquadFilterType,
  frequency: number,
  q = 1
): void {
  const source = ctx.createBufferSource()
  source.buffer = noiseBuffer(ctx)
  const amplitude = envelope(ctx, t, 0.001, amp, dur)
  amplitude.connect(out)
  source.connect(
    chain(ctx, amplitude, [
      [type, Math.min(frequency, 0.45 * ctx.sampleRate), q, 0],
    ])
  )
  source.start(t, Math.random())
  source.stop(t + 0.001 + dur + 0.05)
}

type WaveName = "krummhorn" | "principal"
// Sine-series harmonic amplitudes: odd-heavy reed, and an organ principal.
const WAVE_HARMONICS = {
  krummhorn: [0, 1, 0, 0.85, 0, 0.66, 0, 0.5, 0, 0.36, 0, 0.26, 0, 0.18],
  principal: [0, 1, 0.5, 0.26, 0.18, 0.08, 0.05, 0.03],
} as const satisfies Record<WaveName, readonly number[]>
const waves = new WeakMap<BaseAudioContext, Map<WaveName, PeriodicWave>>()

function periodicWave(ctx: BaseAudioContext, name: WaveName): PeriodicWave {
  let perContext = waves.get(ctx)
  if (!perContext) {
    perContext = new Map()
    waves.set(ctx, perContext)
  }
  const cached = perContext.get(name)
  if (cached) return cached
  const harmonics = WAVE_HARMONICS[name]
  const wave = ctx.createPeriodicWave(
    new Float32Array(harmonics.length),
    Float32Array.from(harmonics)
  )
  perContext.set(name, wave)
  return wave
}

/* ── Plucked strings: cached buffers ────────────────────────────────── */

type StringVoice = StringModel & {
  id: "harpsichord" | "lute" | "buff"
  /** Soundboard / body resonances after the string. */
  body: readonly Filter[]
}

// About 0.3 MB per cached pitch; a recent-use cap keeps memory bounded.
const STRING_CACHE_LIMIT = 96
const stringBuffers = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>()

function stringBuffer(
  ctx: BaseAudioContext,
  f: number,
  voice: StringVoice
): AudioBuffer {
  let perContext = stringBuffers.get(ctx)
  if (!perContext) {
    perContext = new Map()
    stringBuffers.set(ctx, perContext)
  }
  const key = `${voice.id}|${voice.seed}|${f.toFixed(2)}|${voice.t60.toFixed(2)}`
  const cached = perContext.get(key)
  if (cached) {
    // Re-insert: Map keeps insertion order, so the oldest key is first.
    perContext.delete(key)
    perContext.set(key, cached)
    return cached
  }
  const data = karplusStrong(
    ctx.sampleRate,
    f,
    voice,
    Math.min(voice.t60 * 1.15, 3.2)
  )
  const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate)
  buffer.copyToChannel(data, 0)
  perContext.set(key, buffer)
  if (perContext.size > STRING_CACHE_LIMIT) {
    const oldest = perContext.keys().next()
    if (!oldest.done) perContext.delete(oldest.value)
  }
  return buffer
}

/** Play a plucked string; `damp` is when the damper lands (key-up), 0 = ring. */
function pluckString(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  f: number,
  gain: number,
  voice: StringVoice,
  damp = 0
): void {
  const source = ctx.createBufferSource()
  source.buffer = stringBuffer(ctx, f, voice)
  const level = ctx.createGain()
  level.gain.setValueAtTime(gain, t)
  let end = t + source.buffer.duration
  if (damp > 0 && t + damp < end) {
    level.gain.setValueAtTime(gain, t + damp)
    level.gain.exponentialRampToValueAtTime(0.0001, t + damp + 0.07)
    end = t + damp + 0.08
  }
  level.connect(out)
  source.connect(chain(ctx, level, voice.body))
  source.start(t)
  source.stop(end)
}

/* ── The instruments ────────────────────────────────────────────────── */

/** 8′ = one string, 4′ = an octave up (bright), coupled = 8′ + 4′ together. */
export type HarpsichordRegister = "8′" | "4′" | "coupled"

export function harpsichord(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  f: number,
  dur: number,
  gain: number,
  register: HarpsichordRegister = "8′"
): void {
  const pitch = register === "4′" ? fold(f, 349, 2794) : fold(f, 87, 1397)
  const voice: StringVoice = {
    body: [
      ["highpass", 90, 0.7, 0],
      ["peaking", 1800, 1.2, 3],
    ],
    bright: 0.75,
    id: "harpsichord",
    pick: 0.12,
    seed: 37,
    soft: 0,
    t60: clamp(dur * 1.8, 0.4, 3),
  }
  const keyUp = Math.max(dur, 0.15)
  pluckString(ctx, out, t, pitch, gain, voice, keyUp)
  if (register === "coupled" && pitch * 2 < 4186)
    pluckString(
      ctx,
      out,
      t,
      pitch * 2,
      gain * 0.45,
      { ...voice, seed: 41 },
      keyUp
    )
  // The jack falling back onto the string at key-up.
  noiseHit(ctx, out, t + keyUp, 0.012, gain * 0.06, "bandpass", 1200, 1.5)
}

export function lute(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  f: number,
  dur: number,
  gain: number
): void {
  pluckString(ctx, out, t, fold(f, 98, 1047), gain, {
    body: [
      ["peaking", 120, 1, 4],
      ["peaking", 400, 1.5, 3],
      ["highshelf", 3500, 0.7, -6],
    ],
    bright: 0.25,
    id: "lute",
    pick: 0.18,
    seed: 53,
    soft: 0.45,
    t60: clamp(dur * 1.4, 0.3, 2),
  })
}

/** The harpsichord's buff (lute) stop: felt on the strings, a short pluck. */
export function buffStop(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  f: number,
  gain: number
): void {
  pluckString(ctx, out, t, fold(f, 262, 1047), gain, {
    body: [["highpass", 120, 0.7, 0]],
    bright: 0.3,
    id: "buff",
    pick: 0.15,
    seed: 59,
    soft: 0.3,
    t60: 0.09,
  })
}

/** Chamber organ: 8′ principal + 4′ flute, with a breathy chiff per pipe. */
export function organ(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  freqs: readonly number[],
  attack: number,
  dur: number,
  gain: number
): void {
  const rise = Math.max(attack, 0.04)
  const hold = dur * 0.55
  const release = Math.max(dur * 0.45, 0.12)
  const amplitude = envelope(ctx, t, rise, gain, release, hold)
  amplitude.connect(out)
  const end = t + rise + hold + release + 0.05
  for (const f0 of freqs) {
    const f = fold(f0, 98, 1047)
    const principal = ctx.createOscillator()
    principal.setPeriodicWave(periodicWave(ctx, "principal"))
    principal.frequency.value = f
    principal.connect(amplitude)
    const flute = ctx.createOscillator()
    flute.frequency.value = f * 2
    const fluteLevel = ctx.createGain()
    fluteLevel.gain.value = 0.35
    flute.connect(fluteLevel).connect(amplitude)
    principal.start(t)
    flute.start(t)
    principal.stop(end)
    flute.stop(end)
    noiseHit(ctx, out, t, 0.05, gain * 0.25, "bandpass", f * 3, 5)
  }
}

export function krummhorn(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  f: number,
  dur: number,
  gain: number
): void {
  const osc = ctx.createOscillator()
  osc.setPeriodicWave(periodicWave(ctx, "krummhorn"))
  osc.frequency.value = fold(f, 98, 523)
  const amplitude = envelope(ctx, t, 0.015, gain, dur)
  amplitude.connect(out)
  osc.connect(chain(ctx, amplitude, [["lowpass", 2200, 0.6, 0]]))
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

/** A held low tonic on the pedal board (the sub drops). */
export function organPedal(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  dur: number,
  gain: number
): void {
  const f = fold(TONIC, 40, 80)
  const amplitude = envelope(ctx, t, 0.08, gain, dur * 0.4, dur * 0.6)
  amplitude.connect(out)
  for (const [multiple, level] of [
    [1, 1],
    [2, 0.5],
    [3, 0.15],
  ] as const) {
    const osc = ctx.createOscillator()
    osc.frequency.value = f * multiple
    const partialLevel = ctx.createGain()
    partialLevel.gain.value = level
    osc.connect(partialLevel).connect(amplitude)
    osc.start(t)
    osc.stop(t + dur + 0.2)
  }
}

// Kettle-drum modes (ratio, amplitude, relative decay) after the head's
// 1 : 1.5 : 2 tuning; the low thump is the stick on the skin.
const TIMPANI_MODES = [
  [1, 1, 1],
  [1.504, 0.5, 0.7],
  [1.742, 0.25, 0.5],
  [1.99, 0.3, 0.45],
  [2.44, 0.16, 0.35],
  [2.9, 0.09, 0.25],
] as const

/** Tuned to tonic or dominant; lower drums ring longer unless `ring` is set. */
export function timpani(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  f: number,
  gain: number,
  ring?: number
): void {
  const pitch = snapToKey(fold(f, 87, 262), [0, 7])
  const decay = ring ?? 0.25 + 0.6 * clamp((262 - pitch) / 170, 0, 1)
  for (const [ratio, amp, relative] of TIMPANI_MODES)
    partial(
      ctx,
      out,
      t,
      pitch * ratio,
      gain * amp,
      decay * relative,
      pitch * ratio * 1.02
    )
  partial(ctx, out, t, pitch * 0.6, gain * 0.6, 0.07)
  noiseHit(ctx, out, t, 0.025, gain * 0.5, "lowpass", 900, 0.7)
}

/** A crescendo roll over `duration` seconds, strokes accelerating slightly. */
export function timpaniRoll(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  duration: number,
  gain: number,
  f: number
): void {
  const strokes = Math.max(4, Math.floor(duration * 17))
  for (let k = 0; k < strokes; k++) {
    const p = k / (strokes - 1)
    const level =
      gain * (0.15 + 0.85 * p ** 1.5) * (0.92 + Math.random() * 0.16)
    timpani(ctx, out, t + duration * (p - 0.18 * p * (1 - p)), f, level, 0.45)
  }
}

/** A harpsichord glissando through the scale from `from` to `to` Hz. */
export function glissando(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  sweep: { dur: number; from: number; to: number; gain: number }
): void {
  const start = degreeOf(sweep.from)
  const end = degreeOf(sweep.to)
  const notes = Math.max(
    3,
    Math.min(Math.abs(end - start) + 1, Math.round(sweep.dur * 45) + 1)
  )
  for (let k = 0; k < notes; k++) {
    const p = k / (notes - 1)
    // Swell to 35 % of the way, then fade, like a brushed run.
    const shape =
      p < 0.35 ? 0.4 + (0.6 * p) / 0.35 : 1 - (0.6 * (p - 0.35)) / 0.65
    harpsichord(
      ctx,
      out,
      t + sweep.dur * p * 0.9,
      scale(Math.round(start + (end - start) * p)),
      0.3,
      sweep.gain * shape
    )
  }
}

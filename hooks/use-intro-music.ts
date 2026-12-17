"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The title screen's music: one offline-rendered recording, STREAMED by an
// <audio> element into the shared AudioContext (lib/sfx/context). Streaming,
// not a decoded AudioBuffer: four minutes decoded to PCM is ~85 MB of RAM and
// ~2 s of decoding before the first note.
//
//   <audio> → MediaElementSource → pass gain → master gain → speakers
//                                       └─────→ analyser (the deck's meter)
//
// "pass" drops to INTRO_REPEAT_GAIN on looped passes; "master" is the deck's
// volume and mute. It uses the shared context directly (not playSfx's gate,
// which waits for a gesture and rate-limits), but its mute IS the Sound effects
// setting (on by default): the title screen's ♪ keycap and Settings → Sound
// effects are one switch, and flipping either fades a playing waltz live.

import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react"

import { withBasePath } from "@/lib/base-path"
import {
  INTRO_AUDIO_SRC,
  INTRO_DEFAULT_VOLUME,
  INTRO_LENGTH,
  INTRO_LOOP_AT,
  INTRO_REPEAT_GAIN,
  resumePoint,
} from "@/lib/intro/music"
import { appMaster, getSharedAudio } from "@/lib/sfx/context"
import { useGlobalStates } from "@/providers/global-state-provider"

/** How long a context that will not start may hold up the screen before we give up and stay silent. */
const START_TIMEOUT_MS = 600
const PAUSE_FADE_S = 0.15
const MUTE_FADE_S = 0.15
const CLOSE_FADE_S = 1
/** setTargetAtTime reaches ~98% of its target after 4 time constants. */
const TIME_CONSTANTS_PER_FADE = 4

// Kept for the session, so a replayed title screen keeps the visitor's volume.
let sessionVolume = INTRO_DEFAULT_VOLUME

type Graph = {
  ctx: AudioContext
  element: HTMLAudioElement
  pass: GainNode
  master: GainNode
  analyser: AnalyserNode
}

export type IntroMusic = {
  playing: boolean
  /** Seconds into the piece, 0 to INTRO_LENGTH. */
  position: number
  /**
   * The element's exact time in seconds, for visuals that read it every frame
   * (position only updates on timeupdate, ~4 Hz); position until the first play.
   */
  currentTime: () => number
  /** Percent, 0 to 100. */
  volume: number
  /** Sound effects off (the site setting); setMuted writes that setting. */
  muted: boolean
  loop: boolean
  /** Null until the first play builds the audio graph. */
  analyser: RefObject<AnalyserNode | null>
  /** Resolves false when no sound is possible (no device, blocked, decode error). */
  play: (from?: number) => Promise<boolean>
  pause: () => void
  seek: (seconds: number) => void
  setVolume: (percent: number) => void
  setMuted: (muted: boolean) => void
  toggleLoop: () => void
  /** Fade out and stop: the screen is closing. */
  fadeOut: () => void
}

/** Ramp `param` to `value` over roughly `seconds`. */
function rampTo(
  param: AudioParam,
  value: number,
  ctx: AudioContext,
  seconds: number
): void {
  param.cancelScheduledValues(ctx.currentTime)
  param.setTargetAtTime(
    value,
    ctx.currentTime,
    Math.max(0.001, seconds / TIME_CONSTANTS_PER_FADE)
  )
}

/** Resume the context, or give up after START_TIMEOUT_MS (a refusal must not hang the screen). */
function startContext(ctx: AudioContext): Promise<boolean> {
  if (ctx.state === "running") return Promise.resolve(true)
  const timeout = new Promise<boolean>((resolve) => {
    window.setTimeout(() => resolve(false), START_TIMEOUT_MS)
  })
  const resumed = ctx.resume().then(
    () => ctx.state === "running",
    () => false
  )
  return Promise.race([resumed, timeout])
}

export function useIntroMusic(): IntroMusic {
  const [playing, setPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const [volume, setVolumeState] = useState(sessionVolume)
  const { soundEffects, setSoundEffects } = useGlobalStates()
  const muted = !soundEffects
  const [loop, setLoop] = useState(true)

  const graph = useRef<Graph | null>(null)
  const analyser = useRef<AnalyserNode | null>(null)
  // Mirrors for the media-element listeners, which outlive any one render.
  const loopRef = useRef(loop)
  const positionRef = useRef(0)
  // play() awaits the context first, so it reads the mute at fade-in time.
  const mutedRef = useRef(muted)
  // Bumped by every play/pause, so a pause scheduled after a fade only lands if
  // nothing restarted the element meanwhile (a seek is pause + play).
  const generation = useRef(0)

  const targetGain = (percent: number, isMuted: boolean): number =>
    isMuted ? 0 : percent / 100

  function updatePosition(seconds: number): void {
    const clamped = Math.min(Math.max(0, seconds), INTRO_LENGTH)
    positionRef.current = clamped
    setPosition(clamped)
  }

  function ensureGraph(): Graph | null {
    if (graph.current) return graph.current
    const ctx = getSharedAudio()
    if (!ctx) return null
    const element = new Audio(withBasePath(INTRO_AUDIO_SRC))
    element.preload = "auto"
    const pass = ctx.createGain()
    const master = ctx.createGain()
    master.gain.value = 0
    const meter = ctx.createAnalyser()
    meter.fftSize = 512
    meter.smoothingTimeConstant = 0.75
    ctx.createMediaElementSource(element).connect(pass)
    pass.connect(master).connect(appMaster(ctx))
    pass.connect(meter)

    // timeupdate (~4 Hz) is plenty: the loop point sits 3 s inside the tail.
    element.addEventListener("timeupdate", () => {
      if (element.currentTime >= INTRO_LOOP_AT && loopRef.current) {
        rampTo(pass.gain, INTRO_REPEAT_GAIN, ctx, 0.05)
        element.currentTime = 0
      }
      updatePosition(element.currentTime)
    })
    // Loop off: the tail rings out to the end of the file, then it rests at the end.
    element.addEventListener("ended", () => {
      setPlaying(false)
      updatePosition(INTRO_LENGTH)
    })

    graph.current = { analyser: meter, ctx, element, master, pass }
    analyser.current = meter
    return graph.current
  }

  async function play(from: number = positionRef.current): Promise<boolean> {
    const g = ensureGraph()
    if (!g) return false
    const turn = ++generation.current
    if (!(await startContext(g.ctx))) return false
    if (turn !== generation.current) return false
    const start = resumePoint(from)
    g.pass.gain.value = 1
    g.element.currentTime = start
    updatePosition(start)
    rampTo(
      g.master.gain,
      targetGain(sessionVolume, mutedRef.current),
      g.ctx,
      0.05
    )
    try {
      await g.element.play()
    } catch {
      return false
    }
    setPlaying(true)
    return true
  }

  function stop(fadeSeconds: number): void {
    const g = graph.current
    setPlaying(false)
    if (!g) return
    const turn = ++generation.current
    rampTo(g.master.gain, 0, g.ctx, fadeSeconds)
    window.setTimeout(
      () => {
        if (turn === generation.current) g.element.pause()
      },
      fadeSeconds * 1000 + 50
    )
  }

  function seek(seconds: number): void {
    updatePosition(seconds)
    const g = graph.current
    if (g) g.element.currentTime = positionRef.current
  }

  function setVolume(percent: number): void {
    sessionVolume = Math.min(100, Math.max(0, percent))
    setVolumeState(sessionVolume)
    const g = graph.current
    if (g)
      rampTo(
        g.master.gain,
        targetGain(sessionVolume, mutedRef.current),
        g.ctx,
        0.05
      )
  }

  function setMuted(next: boolean): void {
    setSoundEffects(!next)
  }

  // Follow the setting wherever it changes (the ♪ keycap, the deck's ▶,
  // Settings): fade a playing waltz to the new level. An Effect Event, so it
  // reads `playing` fresh without re-running on every play/pause; stop() clears
  // `playing` at once, so a closing fade is never raised again.
  const applyMute = useEffectEvent((isMuted: boolean) => {
    mutedRef.current = isMuted
    const g = graph.current
    if (g && playing)
      rampTo(
        g.master.gain,
        targetGain(sessionVolume, isMuted),
        g.ctx,
        MUTE_FADE_S
      )
  })
  useEffect(() => {
    applyMute(muted)
  }, [muted])

  function toggleLoop(): void {
    loopRef.current = !loopRef.current
    setLoop(loopRef.current)
  }

  // Unmount: finish fading (continuing a fadeOut already under way), then
  // release the element. The shared context stays.
  useEffect(
    () => () => {
      const g = graph.current
      if (!g) return
      generation.current++
      rampTo(g.master.gain, 0, g.ctx, CLOSE_FADE_S)
      window.setTimeout(
        () => {
          g.element.pause()
          g.pass.disconnect()
          g.master.disconnect()
          g.element.removeAttribute("src")
          g.element.load()
        },
        CLOSE_FADE_S * 1000 + 50
      )
      graph.current = null
      analyser.current = null
    },
    []
  )

  return {
    analyser,
    currentTime: () =>
      graph.current?.element.currentTime ?? positionRef.current,
    fadeOut: () => stop(CLOSE_FADE_S),
    loop,
    muted,
    pause: () => stop(PAUSE_FADE_S),
    play,
    playing,
    position,
    seek,
    setMuted,
    setVolume,
    toggleLoop,
    volume,
  }
}

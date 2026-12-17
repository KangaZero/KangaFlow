// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The ONE AudioContext shared by every app sound (SFX, achievement unlock,
// ambience). Created lazily; browsers start it suspended until a user gesture
// (autoplay policy), so resume() is attempted and a refusal ignored — the
// worst case is silence. `null` where Web Audio is unavailable.

let shared: AudioContext | null = null

export function getSharedAudio(): AudioContext | null {
  if (
    typeof window === "undefined" ||
    typeof window.AudioContext !== "function"
  )
    return null
  try {
    shared ??= new window.AudioContext()
  } catch {
    return null
  }
  if (shared.state === "suspended") shared.resume().catch(() => undefined)
  return shared
}

/** Overall loudness cap for SFX (each recipe's gains are relative to this). */
export const SFX_MASTER_GAIN = 0.25

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The app master: the one GainNode every site sound passes through on its way
// to the speakers (effects, ambience, the unlock jingle, the title waltz, the
// piano), so Settings → Master volume and its mute scale them all at once.
// components/sfx-sync pushes the level in. The media player plays through an
// <audio> element and never reaches this node, by design.
let appGain: GainNode | null = null
let appLevel = 1
// Short smoothing so a dragged slider or a mute never clicks.
const APP_MASTER_SMOOTHING_S = 0.015

/** The app master on `ctx`, created once and wired to the speakers. */
export function appMaster(ctx: BaseAudioContext): GainNode {
  if (!appGain || appGain.context !== ctx) {
    appGain = ctx.createGain()
    appGain.gain.value = appLevel
    appGain.connect(ctx.destination)
  }
  return appGain
}

/**
 * Set the app master's linear gain (already shaped: see lib/volume
 * volumeGain). Remembered for a context that does not exist yet.
 */
export function setAppMasterLevel(level: number): void {
  appLevel = level
  if (!appGain) return
  const now = appGain.context.currentTime
  appGain.gain.cancelScheduledValues(now)
  appGain.gain.setTargetAtTime(level, now, APP_MASTER_SMOOTHING_S)
}

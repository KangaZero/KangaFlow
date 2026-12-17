// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Single source of truth for app sounds: the names, per-sound metadata
// (category, motion policy, rate limit) and each sound's RECIPE as a pure,
// testable plan of timed events. Each event kind is a role that
// lib/sfx/synth.ts plays on a Baroque instrument (lib/sfx/instruments.ts):
// celesta → coupled harpsichord, crystal → 4′ harpsichord, pluck → lute,
// plink → buff stop, choir → chamber organ, thud → timpani, and so on,
// all in E♭ major.

export const SFX_NAMES = [
  "toggle-on",
  "toggle-off",
  "toast-in",
  "copy",
  "error-soft",
  "theme-switch",
  "unlock-common",
  "unlock-uncommon",
  "unlock-rare",
  "unlock-legendary",
  "unlock-mythic",
  "bubble-cover",
  "bubble-pop",
  "viewer-open",
  "term-boot",
  "term-error",
  "oneko-summon",
  "oneko-dismiss",
  "win-open",
  "win-close",
  "ws-switch",
  "overview-in",
  "overview-out",
  "notify",
  "alarm",
  "alarm-dismiss",
  "boop",
  // Settings pause menu: cursor tick, tab page, open and close.
  "menu-move",
  "menu-tab",
  "menu-open",
  "menu-close",
  // Project trading cards: booster tear, a card turning over, a card landing
  // face up (the SSR reuses unlock-mythic).
  "pack-tear",
  "card-flip",
  "card-reveal",
  // Login (recipes ready; wired by the login overhaul port).
  "lock-wake",
  "denied",
  "unlock-burn",
  // /environment desktop. Tiling: the pitch carries the direction (right/down
  // a step up, left/up a step down) and tile-send lands on ws-switch's note.
  "tile-focus",
  "tile-bump",
  "tile-move",
  "tile-send",
  "tile-fullscreen",
  "tile-restore",
  "tile-float",
  "tile-tile",
  "tile-resize",
  "tile-center",
  // Panels and system.
  "launcher-open",
  "launcher-close",
  "lock",
  "lang-switch",
  "wallpaper-set",
  // Notification centre.
  "notify-dismiss",
  "notify-clear",
  // Widgets: on-screen key taps (pointer only), keyboard layers, docking, and
  // one pair for adding / removing a note, event or alarm.
  "key-tap",
  "key-layer",
  "dock-snap",
  "item-add",
  "item-remove",
  // Calendar year and browser history share one page turn.
  "page-turn",
  // Browser.
  "bookmark",
  "tab-open",
  "tab-close",
] as const
export type SfxName = (typeof SFX_NAMES)[number]

/** Sounds the login overhaul will call (exported so that port can wire them). */
export const LOGIN_SFX = [
  "lock-wake",
  "denied",
  "unlock-burn",
] as const satisfies readonly SfxName[]

export type SfxCategory =
  | "ui"
  | "achievements"
  | "navigation"
  | "terminal"
  | "environment"
  | "login"
  | "start"

export type SfxMeta = {
  category: SfxCategory
  /**
   * Accompanies motion (a transition/zoom/swarm). Under reduced motion these
   * are dropped; standalone feedback (toggles, errors, notifications) stays.
   */
  motion: boolean
  /** Minimum ms between two plays of this sound (or of its `group`). */
  minIntervalMs: number
  /** Sounds sharing a group rate-limit together (e.g. one arrival chime). */
  group?: string
}

export const SFX_META = {
  alarm: { category: "environment", minIntervalMs: 900, motion: false },
  "alarm-dismiss": {
    category: "environment",
    minIntervalMs: 300,
    motion: false,
  },
  bookmark: { category: "environment", minIntervalMs: 200, motion: false },
  boop: { category: "start", minIntervalMs: 60, motion: false },
  "bubble-cover": { category: "navigation", minIntervalMs: 400, motion: true },
  "bubble-pop": { category: "navigation", minIntervalMs: 400, motion: true },
  "card-flip": { category: "ui", minIntervalMs: 90, motion: false },
  "card-reveal": { category: "ui", minIntervalMs: 120, motion: true },
  copy: { category: "ui", minIntervalMs: 300, motion: false },
  denied: { category: "login", minIntervalMs: 300, motion: false },
  "dock-snap": { category: "environment", minIntervalMs: 200, motion: false },
  "error-soft": { category: "ui", minIntervalMs: 250, motion: false },
  "item-add": { category: "environment", minIntervalMs: 200, motion: false },
  "item-remove": { category: "environment", minIntervalMs: 200, motion: false },
  "key-layer": { category: "environment", minIntervalMs: 60, motion: false },
  "key-tap": { category: "environment", minIntervalMs: 25, motion: false },
  "lang-switch": { category: "environment", minIntervalMs: 200, motion: false },
  "launcher-close": {
    category: "environment",
    minIntervalMs: 150,
    motion: false,
  },
  "launcher-open": {
    category: "environment",
    minIntervalMs: 150,
    motion: false,
  },
  lock: { category: "environment", minIntervalMs: 800, motion: false },
  "lock-wake": { category: "login", minIntervalMs: 800, motion: false },
  "menu-close": { category: "ui", minIntervalMs: 150, motion: false },
  "menu-move": { category: "ui", minIntervalMs: 30, motion: false },
  "menu-open": { category: "ui", minIntervalMs: 300, motion: false },
  "menu-tab": { category: "ui", minIntervalMs: 60, motion: false },
  notify: {
    category: "environment",
    group: "arrival",
    minIntervalMs: 450,
    motion: false,
  },
  "notify-clear": {
    category: "environment",
    minIntervalMs: 400,
    motion: false,
  },
  "notify-dismiss": {
    category: "environment",
    minIntervalMs: 120,
    motion: false,
  },
  "oneko-dismiss": { category: "terminal", minIntervalMs: 300, motion: false },
  "oneko-summon": { category: "terminal", minIntervalMs: 300, motion: false },
  "overview-in": { category: "environment", minIntervalMs: 200, motion: true },
  "overview-out": { category: "environment", minIntervalMs: 200, motion: true },
  "pack-tear": { category: "ui", minIntervalMs: 600, motion: false },
  "page-turn": { category: "environment", minIntervalMs: 120, motion: false },
  "tab-close": { category: "environment", minIntervalMs: 100, motion: false },
  "tab-open": { category: "environment", minIntervalMs: 100, motion: false },
  "term-boot": { category: "terminal", minIntervalMs: 800, motion: false },
  "term-error": { category: "terminal", minIntervalMs: 150, motion: false },
  "theme-switch": { category: "ui", minIntervalMs: 400, motion: false },
  "tile-bump": { category: "environment", minIntervalMs: 120, motion: false },
  "tile-center": { category: "environment", minIntervalMs: 150, motion: false },
  "tile-float": { category: "environment", minIntervalMs: 150, motion: false },
  "tile-focus": { category: "environment", minIntervalMs: 40, motion: false },
  "tile-fullscreen": {
    category: "environment",
    minIntervalMs: 150,
    motion: false,
  },
  "tile-move": { category: "environment", minIntervalMs: 80, motion: false },
  "tile-resize": { category: "environment", minIntervalMs: 60, motion: false },
  "tile-restore": {
    category: "environment",
    minIntervalMs: 150,
    motion: false,
  },
  "tile-send": { category: "environment", minIntervalMs: 200, motion: false },
  "tile-tile": { category: "environment", minIntervalMs: 150, motion: false },
  "toast-in": {
    category: "ui",
    group: "arrival",
    minIntervalMs: 450,
    motion: false,
  },
  "toggle-off": { category: "ui", minIntervalMs: 80, motion: false },
  "toggle-on": { category: "ui", minIntervalMs: 80, motion: false },
  "unlock-burn": { category: "login", minIntervalMs: 800, motion: true },
  "unlock-common": {
    category: "achievements",
    minIntervalMs: 200,
    motion: false,
  },
  "unlock-legendary": {
    category: "achievements",
    minIntervalMs: 200,
    motion: false,
  },
  "unlock-mythic": {
    category: "achievements",
    minIntervalMs: 200,
    motion: false,
  },
  "unlock-rare": {
    category: "achievements",
    minIntervalMs: 200,
    motion: false,
  },
  "unlock-uncommon": {
    category: "achievements",
    minIntervalMs: 200,
    motion: false,
  },
  "viewer-open": { category: "navigation", minIntervalMs: 250, motion: true },
  "wallpaper-set": {
    category: "environment",
    minIntervalMs: 400,
    motion: false,
  },
  "win-close": { category: "environment", minIntervalMs: 100, motion: false },
  "win-open": { category: "environment", minIntervalMs: 100, motion: false },
  "ws-switch": { category: "environment", minIntervalMs: 120, motion: false },
} as const satisfies Record<SfxName, SfxMeta>

/* ---------------------------------------------------------------------- */
/* Recipes                                                                */
/* ---------------------------------------------------------------------- */

/** E♭5, the tonic every sound is pitched from. */
export const TONIC = 622.25
/** Semitones above the tonic of each degree of the major scale. */
export const SCALE_STEPS = [0, 2, 4, 5, 7, 9, 11] as const
/** i-th note of E♭ major from E♭5 (negative = lower). */
export function scale(i: number): number {
  const octave = Math.floor(i / 7)
  const degree = SCALE_STEPS[((i % 7) + 7) % 7] ?? 0
  return TONIC * 2 ** (octave + degree / 12)
}

export type SfxEvent =
  | {
      kind: "celesta" | "crystal" | "pluck" | "bloop" | "plink"
      at: number
      f: number
      dur: number
      gain: number
    }
  | {
      kind: "choir"
      at: number
      freqs: readonly number[]
      dur: number
      gain: number
      attack: number
    }
  | { kind: "sparkle"; at: number; count: number; spread: number; gain: number }
  | { kind: "thud"; at: number; f: number; gain: number }
  | {
      kind: "swoosh"
      at: number
      dur: number
      from: number
      to: number
      gain: number
    }
  | { kind: "meow"; at: number; gain: number }
  | {
      kind: "tone"
      at: number
      f: number
      to?: number
      dur: number
      gain: number
      wave: "sine" | "triangle"
    }
  | { kind: "clicks"; at: number; count: number; spacing: number; gain: number }

export type SfxPlan = {
  /** Reverb send (0 dry … ~0.55 lush). */
  wet: number
  /** Use the darker, shorter room (negatives). */
  dark?: boolean
  events: readonly SfxEvent[]
}

export type SfxOptions = {
  /**
   * Pitch step. Workspace number (ws-switch, tile-send), boop count (boop),
   * direction ±1 (tile-focus, tile-move, lang-switch, page-turn), width step
   * 0–6 (tile-resize), key row 0–3 (key-tap), layer 0–4 (key-layer).
   */
  step?: number
}

const note = (
  kind: "celesta" | "crystal" | "pluck" | "bloop" | "plink",
  at: number,
  i: number,
  dur: number,
  gain: number
): SfxEvent => ({ at, dur, f: scale(i), gain, kind })
const run = (
  kind: "celesta" | "crystal" | "pluck",
  start: number,
  degrees: readonly number[],
  step: number,
  dur: number,
  gain: number
): SfxEvent[] =>
  degrees.map((i, k) => note(kind, start + k * step, i, dur, gain))
const range = (from: number, count: number): number[] =>
  Array.from({ length: count }, (_, k) => from + k)
const swoosh = (
  at: number,
  dur: number,
  from: number,
  to: number,
  gain: number
): SfxEvent => ({ at, dur, from, gain, kind: "swoosh", to })
const clampStep = (step: number, lo: number, hi: number): number =>
  Math.min(Math.max(step, lo), hi)
/** +1 for right / down / forward, −1 for left / up / back. */
const direction = (step: number): 1 | -1 => (step < 0 ? -1 : 1)

export const SFX_RECIPES: Record<SfxName, (options: SfxOptions) => SfxPlan> = {
  alarm: () => ({
    events: [0, 1].flatMap((r) =>
      run("celesta", r * 1.0, [11, 13, 15, 13], 0.18, 0.5, 0.1)
    ),
    wet: 0.35,
  }),
  "alarm-dismiss": () => ({
    events: [
      {
        at: 0,
        attack: 0.05,
        dur: 0.25,
        freqs: [scale(4), scale(0)],
        gain: 0.01,
        kind: "choir",
      },
      note("celesta", 0.12, 7, 0.6, 0.08),
    ],
    wet: 0.35,
  }),
  bookmark: () => ({
    events: [
      note("crystal", 0, 14, 0.6, 0.045),
      { at: 0.03, count: 3, gain: 0.025, kind: "sparkle", spread: 0.2 },
    ],
    wet: 0.35,
  }),
  boop: ({ step = 0 }) => {
    const k = Math.min(Math.max(step - 1, 0), 10)
    return {
      events: [
        note("bloop", 0, 4 + k, 0.09, 0.09),
        { at: 0.06, count: 1, gain: 0.02, kind: "sparkle", spread: 0.02 },
      ],
      wet: 0.25,
    }
  },
  "bubble-cover": () => ({
    events: range(0, 9).map((i) => ({
      at: i * 0.045,
      dur: 0.09,
      f: scale(i) * 0.55,
      gain: 0.06,
      kind: "bloop" as const,
    })),
    wet: 0.3,
  }),
  "bubble-pop": () => ({
    events: range(0, 11).map((i) =>
      note("plink", (i * 0.041) % 0.45, 10 + ((i * 3) % 7), 0.07, 0.045)
    ),
    wet: 0.25,
  }),
  // Card turning over: an airy flick and one bright pluck.
  "card-flip": () => ({
    events: [
      { at: 0, dur: 0.1, from: 1800, gain: 0.022, kind: "swoosh", to: 4200 },
      note("pluck", 0.03, 11, 0.25, 0.04),
    ],
    wet: 0.2,
  }),
  // A card landing face up in the reveal sequence: celesta pair + sparkle.
  "card-reveal": () => ({
    events: [
      ...run("celesta", 0, [9, 13], 0.06, 0.45, 0.05),
      { at: 0.05, count: 4, gain: 0.025, kind: "sparkle", spread: 0.2 },
    ],
    wet: 0.35,
  }),
  copy: () => ({
    events: [
      note("crystal", 0, 14, 0.7, 0.05),
      { at: 0.02, count: 5, gain: 0.03, kind: "sparkle", spread: 0.25 },
    ],
    wet: 0.35,
  }),
  denied: () => ({
    dark: true,
    events: [
      { at: 0, f: 110, gain: 0.14, kind: "thud" },
      ...[1, 1.06, 1.12].map((r) => ({
        at: 0.03,
        dur: 0.35,
        f: 196 * r,
        gain: 0.025,
        kind: "tone" as const,
        wave: "triangle" as const,
      })),
    ],
    wet: 0.15,
  }),
  "dock-snap": () => ({
    events: [
      { at: 0, f: 200, gain: 0.06, kind: "thud" },
      note("pluck", 0.02, 0, 0.4, 0.04),
      note("pluck", 0.02, 4, 0.4, 0.035),
    ],
    wet: 0.15,
  }),
  "error-soft": () => ({
    dark: true,
    events: [
      { at: 0, f: 130, gain: 0.12, kind: "thud" },
      {
        at: 0.02,
        dur: 0.25,
        f: scale(-1),
        gain: 0.03,
        kind: "tone",
        wave: "triangle",
      },
      {
        at: 0.02,
        dur: 0.25,
        f: scale(0),
        gain: 0.03,
        kind: "tone",
        wave: "triangle",
      },
    ],
    wet: 0.1,
  }),
  "item-add": () => ({
    events: [
      ...run("pluck", 0, [7, 11], 0.05, 0.4, 0.045),
      { at: 0.08, count: 1, gain: 0.02, kind: "sparkle", spread: 0.05 },
    ],
    wet: 0.25,
  }),
  "item-remove": () => ({
    dark: true,
    events: [
      { at: 0, count: 4, gain: 0.045, kind: "clicks", spacing: 0.03 },
      swoosh(0.02, 0.14, 2200, 700, 0.055),
    ],
    wet: 0.1,
  }),
  "key-layer": ({ step = 0 }) => ({
    events: [note("crystal", 0, 7 + 2 * clampStep(step, 0, 4), 0.3, 0.027)],
    wet: 0.15,
  }),
  // Pitched by key row so a burst of taps is not a machine gun.
  "key-tap": ({ step = 0 }) => ({
    events: [note("plink", 0, 2 + 2 * clampStep(step, 0, 3), 0.03, 0.018)],
    wet: 0.03,
  }),
  // Up to JA (step +1), down to EN (step −1).
  "lang-switch": ({ step = 1 }) => ({
    events: run(
      "celesta",
      0,
      direction(step) > 0 ? [4, 8] : [8, 4],
      0.08,
      0.4,
      0.07
    ),
    wet: 0.25,
  }),
  "launcher-close": () => ({
    events: [
      swoosh(0, 0.09, 2600, 700, 0.02),
      ...run("crystal", 0.02, [14, 11], 0.035, 0.25, 0.03),
    ],
    wet: 0.25,
  }),
  // Lighter than menu-open: the launcher opens all the time.
  "launcher-open": () => ({
    events: [
      swoosh(0, 0.1, 700, 2600, 0.022),
      ...run("crystal", 0.03, [11, 14], 0.04, 0.35, 0.035),
    ],
    wet: 0.3,
  }),
  // lock-wake in reverse: the chord falls, then a soft latch.
  lock: () => ({
    events: [
      {
        at: 0,
        attack: 0.06,
        dur: 0.6,
        freqs: [scale(4) / 2, scale(0) / 2, scale(-3) / 2],
        gain: 0.012,
        kind: "choir",
      },
      { at: 0.35, f: 120, gain: 0.08, kind: "thud" },
    ],
    wet: 0.45,
  }),
  "lock-wake": () => ({
    events: [
      {
        at: 0,
        attack: 0.35,
        dur: 0.5,
        freqs: [scale(0) / 2, scale(4) / 2, scale(9) / 2],
        gain: 0.012,
        kind: "choir",
      },
    ],
    wet: 0.5,
  }),
  // Resume: the same run falling, with a soft landing thud.
  "menu-close": () => ({
    events: [
      { at: 0, dur: 0.14, from: 3000, gain: 0.025, kind: "swoosh", to: 600 },
      ...run("crystal", 0, [18, 14, 11], 0.035, 0.3, 0.03),
      { at: 0.1, f: 200, gain: 0.05, kind: "thud" },
    ],
    wet: 0.3,
  }),
  // A dry plink per cursor step: short and quiet, so holding j stays pleasant.
  "menu-move": () => ({
    events: [note("plink", 0, 9, 0.05, 0.035)],
    wet: 0.08,
  }),
  // Pause in: a rising sweep and a four-note crystal run.
  "menu-open": () => ({
    events: [
      { at: 0, dur: 0.2, from: 400, gain: 0.03, kind: "swoosh", to: 3200 },
      ...run("crystal", 0.04, [7, 11, 14, 18], 0.04, 0.4, 0.035),
    ],
    wet: 0.35,
  }),
  // Tab page: a quick upward swish plus one bright note.
  "menu-tab": () => ({
    events: [
      { at: 0, dur: 0.08, from: 1200, gain: 0.02, kind: "swoosh", to: 2800 },
      note("celesta", 0.02, 11, 0.25, 0.06),
    ],
    wet: 0.2,
  }),
  notify: () => ({
    events: [
      note("crystal", 0, 9, 0.8, 0.06),
      note("crystal", 0.13, 13, 0.9, 0.055),
    ],
    wet: 0.4,
  }),
  "notify-clear": () => ({
    events: [
      swoosh(0, 0.18, 2400, 600, 0.025),
      ...run("pluck", 0.02, [11, 9, 7, 4], 0.04, 0.3, 0.04),
    ],
    wet: 0.2,
  }),
  "notify-dismiss": () => ({
    events: [
      swoosh(0, 0.08, 2000, 900, 0.03),
      note("plink", 0.02, 9, 0.06, 0.07),
    ],
    wet: 0.12,
  }),
  "oneko-dismiss": () => ({
    dark: true,
    events: [
      {
        at: 0,
        attack: 0.05,
        dur: 0.35,
        freqs: [scale(4), scale(2) * 0.944],
        gain: 0.013,
        kind: "choir",
      },
      { at: 0.35, f: 100, gain: 0.12, kind: "thud" },
    ],
    wet: 0.3,
  }),
  "oneko-summon": () => ({
    events: [
      { at: 0, gain: 0.12, kind: "meow" },
      { at: 0.32, count: 3, gain: 0.02, kind: "sparkle", spread: 0.15 },
    ],
    wet: 0.25,
  }),
  "overview-in": () => ({
    events: [
      {
        at: 0,
        attack: 0.3,
        dur: 0.25,
        freqs: [scale(0) / 2, scale(4) / 2, scale(6) / 2],
        gain: 0.012,
        kind: "choir",
      },
      { at: 0, dur: 0.35, from: 500, gain: 0.03, kind: "swoosh", to: 3200 },
      { at: 0.32, count: 4, gain: 0.025, kind: "sparkle", spread: 0.2 },
    ],
    wet: 0.45,
  }),
  "overview-out": () => ({
    events: [
      { at: 0, dur: 0.3, from: 3200, gain: 0.035, kind: "swoosh", to: 500 },
      note("celesta", 0.25, 0, 0.8, 0.08),
    ],
    wet: 0.4,
  }),
  // Booster pack ripping open: paper clicks, a falling swoosh, a soft thud.
  "pack-tear": () => ({
    dark: true,
    events: [
      { at: 0, count: 7, gain: 0.03, kind: "clicks", spacing: 0.022 },
      { at: 0.02, dur: 0.3, from: 3800, gain: 0.05, kind: "swoosh", to: 900 },
      { at: 0.24, f: 160, gain: 0.06, kind: "thud" },
    ],
    wet: 0.15,
  }),
  "page-turn": ({ step = 1 }) => ({
    events: [
      direction(step) > 0
        ? swoosh(0, 0.1, 1400, 3000, 0.025)
        : swoosh(0, 0.1, 3000, 1400, 0.025),
      note("pluck", 0.05, direction(step) > 0 ? 9 : 7, 0.2, 0.045),
    ],
    wet: 0.15,
  }),
  "tab-close": () => ({
    events: run("pluck", 0, [9, 7], 0.04, 0.2, 0.035),
    wet: 0.1,
  }),
  "tab-open": () => ({
    events: run("pluck", 0, [7, 9], 0.04, 0.22, 0.04),
    wet: 0.12,
  }),
  "term-boot": () => ({
    events: [
      ...run("crystal", 0, [7, 9, 11, 14], 0.09, 0.6, 0.04),
      {
        at: 0.1,
        attack: 0.25,
        dur: 0.5,
        freqs: [scale(0) / 2, scale(4) / 2],
        gain: 0.012,
        kind: "choir",
      },
    ],
    wet: 0.4,
  }),
  "term-error": () => ({
    dark: true,
    events: [
      { at: 0, f: 120, gain: 0.12, kind: "thud" },
      {
        at: 0.05,
        dur: 0.2,
        f: scale(-3),
        gain: 0.04,
        kind: "tone",
        wave: "triangle",
      },
    ],
    wet: 0.08,
  }),
  "theme-switch": () => ({
    events: [
      ...run("pluck", 0, range(0, 9), 0.035, 0.9, 0.06),
      { at: 0.32, count: 5, gain: 0.025, kind: "sparkle", spread: 0.3 },
    ],
    wet: 0.45,
  }),
  // Focus or move into the edge: a muffled timpani "no".
  "tile-bump": () => ({
    dark: true,
    events: [{ at: 0, f: 240, gain: 0.065, kind: "thud" }],
    wet: 0.05,
  }),
  "tile-center": () => ({
    events: [
      note("celesta", 0, 7, 0.35, 0.06),
      note("celesta", 0, 11, 0.35, 0.05),
    ],
    wet: 0.2,
  }),
  "tile-float": () => ({
    events: [
      note("bloop", 0, 4, 0.1, 0.06),
      note("crystal", 0.05, 11, 0.4, 0.035),
    ],
    wet: 0.25,
  }),
  // ── /environment ──────────────────────────────────────────────────────
  "tile-focus": ({ step = 1 }) => ({
    events: [note("plink", 0, 7 + direction(step), 0.04, 0.03)],
    wet: 0.06,
  }),
  "tile-fullscreen": () => ({
    events: run("crystal", 0, [7, 11, 14], 0.035, 0.35, 0.035),
    wet: 0.25,
  }),
  "tile-move": ({ step = 1 }) => ({
    events: [
      direction(step) > 0
        ? swoosh(0, 0.09, 900, 1800, 0.02)
        : swoosh(0, 0.09, 1800, 900, 0.02),
      note("pluck", 0.04, 9 + direction(step), 0.22, 0.045),
    ],
    wet: 0.15,
  }),
  // The wider the column, the higher the note.
  "tile-resize": ({ step = 1 }) => ({
    events: [note("pluck", 0, 4 + clampStep(step, 0, 6), 0.2, 0.045)],
    wet: 0.1,
  }),
  "tile-restore": () => ({
    events: run("crystal", 0, [14, 11, 7], 0.035, 0.3, 0.03),
    wet: 0.2,
  }),
  // Lands on the same note ws-switch plays for that workspace.
  "tile-send": ({ step = 1 }) => ({
    events: [
      swoosh(0, 0.16, 600, 3000, 0.025),
      note("celesta", 0.12, 2 + clampStep(step, 1, 9) * 2, 0.45, 0.07),
    ],
    wet: 0.3,
  }),
  "tile-tile": () => ({
    events: [
      note("pluck", 0, 4, 0.2, 0.05),
      { at: 0.03, f: 220, gain: 0.04, kind: "thud" },
    ],
    wet: 0.1,
  }),
  "toast-in": () => ({
    events: [
      note("celesta", 0, 4, 0.5, 0.09),
      note("celesta", 0.09, 8, 0.6, 0.09),
    ],
    wet: 0.3,
  }),
  "toggle-off": () => ({
    events: [
      { at: 0, f: 260, gain: 0.06, kind: "thud" },
      note("pluck", 0, 2, 0.18, 0.05),
    ],
    wet: 0.08,
  }),
  "toggle-on": () => ({
    events: [
      note("celesta", 0, 9, 0.25, 0.08),
      note("celesta", 0.06, 12, 0.3, 0.08),
    ],
    wet: 0.12,
  }),
  "unlock-burn": () => ({
    events: [
      { at: 0, count: 8, gain: 0.03, kind: "clicks", spacing: 0.045 },
      {
        at: 0.1,
        attack: 0.35,
        dur: 0.7,
        freqs: [scale(0) / 2, scale(4) / 2, scale(7) / 2],
        gain: 0.012,
        kind: "choir",
      },
      ...run("pluck", 0.45, [7, 9, 11, 13, 14], 0.05, 0.9, 0.05),
      { at: 0.6, count: 8, gain: 0.025, kind: "sparkle", spread: 0.6 },
    ],
    wet: 0.5,
  }),
  "unlock-common": () => ({
    events: [
      ...run("celesta", 0, [7, 9, 11], 0.08, 0.6, 0.09),
      { at: 0.2, count: 3, gain: 0.025, kind: "sparkle", spread: 0.2 },
    ],
    wet: 0.35,
  }),
  "unlock-legendary": () => ({
    events: [
      ...run("pluck", 0, range(2, 11), 0.038, 0.9, 0.065),
      {
        at: 0.25,
        attack: 0.35,
        dur: 0.8,
        freqs: [scale(0), scale(2), scale(4)],
        gain: 0.012,
        kind: "choir",
      },
      { at: 0.42, dur: 1.2, f: scale(0) / 2, gain: 0.08, kind: "celesta" },
      { at: 0.4, count: 9, gain: 0.03, kind: "sparkle", spread: 0.6 },
    ],
    wet: 0.5,
  }),
  "unlock-mythic": () => ({
    events: [
      ...run("pluck", 0, range(0, 15), 0.034, 0.9, 0.06),
      {
        at: 0.3,
        attack: 0.45,
        dur: 1.4,
        freqs: [scale(0) / 2, scale(0), scale(4), scale(6)],
        gain: 0.011,
        kind: "choir",
      },
      {
        at: 0.5,
        dur: 1.2,
        f: 65.4,
        gain: 0.12,
        kind: "tone",
        to: 49,
        wave: "sine",
      },
      { at: 0.52, dur: 1.5, f: scale(0) / 2, gain: 0.08, kind: "celesta" },
      { at: 0.5, count: 14, gain: 0.03, kind: "sparkle", spread: 1.0 },
    ],
    wet: 0.55,
  }),
  "unlock-rare": () => ({
    events: [
      ...run("pluck", 0, range(4, 8), 0.04, 0.9, 0.07),
      { at: 0.3, dur: 1.0, f: scale(0) / 2, gain: 0.08, kind: "celesta" },
      { at: 0.3, count: 6, gain: 0.03, kind: "sparkle", spread: 0.4 },
    ],
    wet: 0.45,
  }),
  "unlock-uncommon": () => ({
    events: [
      ...run("celesta", 0, [7, 9, 11, 14], 0.075, 0.6, 0.085),
      note("crystal", 0.32, 16, 0.8, 0.04),
      { at: 0.25, count: 4, gain: 0.025, kind: "sparkle", spread: 0.3 },
    ],
    wet: 0.4,
  }),
  "viewer-open": () => ({
    events: [
      { at: 0, dur: 0.25, from: 400, gain: 0.05, kind: "swoosh", to: 4000 },
      note("crystal", 0.18, 11, 0.7, 0.05),
    ],
    wet: 0.4,
  }),
  "wallpaper-set": () => ({
    events: [
      ...run("pluck", 0, range(0, 5), 0.045, 0.8, 0.042),
      { at: 0.22, count: 3, gain: 0.018, kind: "sparkle", spread: 0.25 },
    ],
    wet: 0.4,
  }),
  "win-close": () => ({
    events: [
      { at: 0, dur: 0.13, from: 3000, gain: 0.025, kind: "swoosh", to: 700 },
      ...run("crystal", 0, [16, 14, 11], 0.035, 0.3, 0.03),
    ],
    wet: 0.3,
  }),
  "win-open": () => ({
    events: [
      { at: 0, dur: 0.15, from: 800, gain: 0.03, kind: "swoosh", to: 3000 },
      ...run("crystal", 0, [11, 14, 16], 0.04, 0.4, 0.035),
    ],
    wet: 0.35,
  }),
  "ws-switch": ({ step = 1 }) => ({
    events: [note("celesta", 0, 2 + clampStep(step, 1, 9) * 2, 0.6, 0.09)],
    wet: 0.35,
  }),
}

/** Loudest single event gain in a plan (tests keep every plan gentle). */
export function peakEventGain(plan: SfxPlan): number {
  return Math.max(...plan.events.map((event) => event.gain))
}

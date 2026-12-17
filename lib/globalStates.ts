import type { Dispatch, SetStateAction } from "react"
import type { EnvSettings } from "@/components/niri/settings"
import type { SettingsTab } from "@/lib/menu-navigation"
import type { PageHref } from "@/lib/pages"
import type { Shortcut } from "@/lib/shortcuts"
import type { MatrixOptions } from "@/lib/terminal/cmatrix"
import type { Theme } from "@/lib/themes"
import type { Volume } from "@/lib/volume"

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Achievements collection layout — lifted to global state so the "cycle
// layout" shortcut and the page's layout button share it, and the choice
// persists (localStorage). Order = cycle order.
export const ACHIEVEMENT_LAYOUTS = ["binder", "table", "codex"] as const
export type AchievementLayout = (typeof ACHIEVEMENT_LAYOUTS)[number]

export function isAchievementLayout(
  value: unknown
): value is AchievementLayout {
  return ACHIEVEMENT_LAYOUTS.some((layout) => layout === value)
}

/** The layout after `current` in cycle order (wraps). */
export function nextAchievementLayout(
  current: AchievementLayout
): AchievementLayout {
  const index = ACHIEVEMENT_LAYOUTS.indexOf(current)
  return (
    ACHIEVEMENT_LAYOUTS[(index + 1) % ACHIEVEMENT_LAYOUTS.length] ?? current
  )
}

// Derived from PAGE (lib/pages), never re-listed: this union used to spell the
// routes a second time, so adding a page meant remembering to widen a type in
// an unrelated file — and forgetting it made every new `<Link href>` a cast.
export type AppPath = PageHref

export type GlobalStatesContextValue = {
  isCommandPaletteOpen: boolean
  setIsCommandPaletteOpen: (state: boolean) => void
  // [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
  // Whether the home title screen is done (Enter / Esc). Ephemeral: every fresh
  // load of home opens it; other pages start done. Settings → Display → Title
  // screen sets it back to false to replay it over whatever page is open.
  isIntroComplete: boolean
  setIsIntroComplete: (state: boolean) => void
  isJavascriptFlipTechIconFlipped: boolean
  setIsJavascriptFlipTechIconFlipped: (state: boolean) => void
  // Settings dialog open state (ephemeral — not persisted).
  isSettingsOpen: boolean
  setIsSettingsOpen: (state: boolean) => void
  // [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
  // The settings tab (ephemeral), lifted out of the dialog so another surface
  // can open the menu on a given tab (the volume slab's Settings → Audio).
  settingsTab: SettingsTab
  setSettingsTab: (tab: SettingsTab) => void
  // Media-player floating panel open state (ephemeral — not persisted).
  isMediaPlayerOpen: boolean
  setIsMediaPlayerOpen: (state: boolean) => void
  // Media-player playback state — lifted so the bar mini-pill can read/control
  // without prop-drilling. Setters support functional-update form.
  isMediaPlayerPlaying: boolean
  setIsMediaPlayerPlaying: Dispatch<SetStateAction<boolean>>
  // null = no track selected yet (the pill reads "Nothing playing").
  mediaCurrentIndex: number | null
  setMediaCurrentIndex: Dispatch<SetStateAction<number | null>>
  isTrackListOpen: boolean
  setIsTrackListOpen: Dispatch<SetStateAction<boolean>>
  // Widget floating panels — notes, alarm, calendar (ephemeral).
  isNotesOpen: boolean
  setIsNotesOpen: (state: boolean) => void
  isAlarmOpen: boolean
  setIsAlarmOpen: (state: boolean) => void
  isCalendarOpen: boolean
  setIsCalendarOpen: (state: boolean) => void
  // On-screen Corne keyboard widget (ephemeral).
  isKeyboardOpen: boolean
  setIsKeyboardOpen: (state: boolean) => void
  // Terminal dialog open state + the file to open in `nvim` (null = plain shell).
  // Ephemeral; only reachable under the terminal theme.
  isTerminalOpen: boolean
  setIsTerminalOpen: (state: boolean) => void
  terminalFile: string | null
  setTerminalFile: (file: string | null) => void
  // Global desktop cmatrix rain (`cmatrix -g`). Options are non-null exactly
  // while the rain runs over the whole environment; `globalMatrixRunning` is
  // the derived boolean so the compositor's key handler checks it directly.
  globalMatrixOptions: MatrixOptions | null
  setGlobalMatrixOptions: (state: MatrixOptions | null) => void
  globalMatrixRunning: boolean
  // Persisted settings (localStorage).
  shortcuts: Shortcut[]
  setShortcuts: (shortcuts: Shortcut[]) => void
  achievementLayout: AchievementLayout
  setAchievementLayout: (layout: AchievementLayout) => void
  // Whether the site header/footer stay visible on the /environment page.
  // Persisted; defaults to false (chrome hidden for the immersive desktop).
  showChromeInEnvironment: boolean
  setShowChromeInEnvironment: (show: boolean) => void
  // Animation preference (persisted). "system" follows prefers-reduced-motion
  // (the default), "on" forces animations, "off" disables them.
  animationPref: AnimationPref
  setAnimationPref: (pref: AnimationPref) => void
  // [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
  // Cursor (persisted): "custom" draws the theme-coloured orb (lib/cursor),
  // "system" keeps the OS cursors. Defaults to custom.
  cursorPref: CursorPref
  setCursorPref: (pref: CursorPref) => void
  // Whether native inputs get modal vim keybindings (persisted; default off).
  // Read by <VimInput>/useVimInput to arm modal editing on text fields.
  vimMode: boolean
  setVimMode: (on: boolean) => void
  // Synthesised sound effects (achievement unlocks). Persisted; default off.
  soundEffects: boolean
  setSoundEffects: (on: boolean) => void
  /** Opt-in background ambience (dark theme: deep sea). Off by default. */
  ambience: boolean
  setAmbience: (on: boolean) => void
  // [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
  // Master volume (persisted, 0–100) and its mute: scale every site sound
  // except the media player, through lib/sfx/context's app master. Setters
  // clamp to lib/volume's range.
  masterVolume: Volume
  setMasterVolume: (volume: number) => void
  masterMuted: boolean
  setMasterMuted: (muted: boolean) => void
  // The piano's own level (persisted, 0–100), under the master volume.
  pianoVolume: Volume
  setPianoVolume: (volume: number) => void
  // Note-editor line-number gutter (persisted): off, absolute, or vim-style
  // relative (distance from the caret line).
  noteLineNumbers: NoteLineNumbers
  setNoteLineNumbers: (mode: NoteLineNumbers) => void
  //Used to set the mode for Activity
  isLoggedIn: "visible" | "hidden"
  setIsLoggedIn: (state: "visible" | "hidden") => void
  // Niri environment desktop settings (wallpaper, accent, transparency, bar,
  // font, UI scale). Persisted so the whole site — including the media player's
  // glass surface — can share the chosen look.
  envSettings: EnvSettings
  setEnvSettings: Dispatch<SetStateAction<EnvSettings>>
  // Active site theme (resolved from next-themes) and the animated toggle
  // function. Centralised here so any consumer avoids duplicating the
  // useTheme + useThemeTransition pairing.
  theme: Theme
  toggleTheme: (theme: Theme, duration?: number) => Promise<void>
  // oneko-sama (the pixel cat on /environment). Persisted; only configurable
  // through the terminal's `oneko` command. Defaults come from
  // DEFAULT_ONEKO_OPTIONS (isToggledOn / followMouse) so they live in one place.
  onekoEnabled: boolean
  setOnekoEnabled: (on: boolean) => void
  onekoFollowCursor: boolean
  setOnekoFollowCursor: (on: boolean) => void
  /** The settings-title easter egg summons an inverted (white) neko. */
  onekoInverted: boolean
  setOnekoInverted: (on: boolean) => void
}

export const ANIMATION_PREFS = ["system", "on", "off"] as const
export type AnimationPref = (typeof ANIMATION_PREFS)[number]

export const CURSOR_PREFS = ["custom", "system"] as const
export type CursorPref = (typeof CURSOR_PREFS)[number]
export const DEFAULT_CURSOR_PREF: CursorPref = "custom"

export function isCursorPref(value: unknown): value is CursorPref {
  return CURSOR_PREFS.some((pref) => pref === value)
}

// Vim-style line-number gutter modes for the note editor. "absolute" = 1..N,
// "relative" = distance from the caret line (like :set relativenumber).
export const NOTE_LINE_NUMBER_MODES = ["off", "absolute", "relative"] as const
export type NoteLineNumbers = (typeof NOTE_LINE_NUMBER_MODES)[number]

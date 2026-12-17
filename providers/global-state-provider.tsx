"use client"

import { MotionConfig } from "motion/react"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"
import {
  ACCENTS,
  BAR_OPACITIES,
  BAR_POSITIONS,
  BORDER_RADIUS_MAX,
  BORDER_RADIUS_MIN,
  DEFAULT_ENV_SETTINGS,
  ENV_FONTS,
  ENV_SKINS,
  type EnvSettings,
  GLASS_LEVELS,
  TOAST_DURATIONS,
  TOAST_MAX_STACKS,
  TOAST_POSITIONS,
  UI_SCALES,
  WALLPAPERS,
  WIDGET_ANCHORS,
  WIDGET_IDS,
  type WidgetId,
} from "@/components/niri/settings"
import { isTrackSrc, PLAYLIST } from "@/components/widgets/tracks"
import { ANIMATION_STORAGE_KEY } from "@/lib/animations-boot"
import {
  type AchievementLayout,
  ANIMATION_PREFS,
  type AnimationPref,
  type AppPath,
  type CursorPref,
  DEFAULT_CURSOR_PREF,
  type GlobalStatesContextValue,
  isAchievementLayout,
  isCursorPref,
  NOTE_LINE_NUMBER_MODES,
  type NoteLineNumbers,
} from "@/lib/globalStates"
import { animationsAttribute } from "@/lib/isReducedMotion"
import { parseKeyboardOptions } from "@/lib/keyboard-prefs"
import type { SettingsTab } from "@/lib/menu-navigation"
import { DEFAULT_ONEKO_OPTIONS } from "@/lib/oneko"
import { pageFromPathname } from "@/lib/pages"
import { safeLocalStorage } from "@/lib/safe-storage"
import {
  DEFAULT_SHORTCUTS,
  loadShortcuts,
  type Shortcut,
  saveShortcuts,
} from "@/lib/shortcuts"
import type { MatrixOptions } from "@/lib/terminal/cmatrix"
import { useThemeTransition } from "@/lib/theme-transition"
import { DEFAULT_THEME, isTheme } from "@/lib/themes"
import {
  clampVolume,
  DEFAULT_MASTER_VOLUME,
  DEFAULT_PIANO_VOLUME,
  parseVolume,
} from "@/lib/volume"

const DEFAULT_ACHIEVEMENT_LAYOUT: AchievementLayout = "binder"
const ACHIEVEMENT_LAYOUT_STORAGE_KEY = "kangaflow:achievementLayout"
const ENV_CHROME_STORAGE_KEY = "kangaflow:envChrome"

function loadEnvChrome(): boolean {
  return safeLocalStorage.getItem(ENV_CHROME_STORAGE_KEY) === "true"
}

const VIM_MODE_STORAGE_KEY = "kangaflow:vimMode"

function loadVimMode(): boolean {
  return safeLocalStorage.getItem(VIM_MODE_STORAGE_KEY) === "true"
}

const SOUND_EFFECTS_STORAGE_KEY = "kangaflow:soundEffects"
// On by default: the setting is also the title screen's music switch (♪), so a
// new visitor hears the waltz; a stored choice always wins.
const DEFAULT_SOUND_EFFECTS = true

function loadSoundEffects(): boolean {
  return loadBoolean(SOUND_EFFECTS_STORAGE_KEY, DEFAULT_SOUND_EFFECTS)
}

const AMBIENCE_STORAGE_KEY = "kangaflow:ambience"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
const MASTER_VOLUME_STORAGE_KEY = "kangaflow:masterVolume"
const MASTER_MUTED_STORAGE_KEY = "kangaflow:masterMuted"
const PIANO_VOLUME_STORAGE_KEY = "kangaflow:pianoVolume"
const CURSOR_STORAGE_KEY = "kangaflow:cursor"

function loadCursorPref(): CursorPref {
  const raw = safeLocalStorage.getItem(CURSOR_STORAGE_KEY)
  return isCursorPref(raw) ? raw : DEFAULT_CURSOR_PREF
}

function loadAmbience(): boolean {
  return safeLocalStorage.getItem(AMBIENCE_STORAGE_KEY) === "true"
}

// Booleans whose default is not `false` need a tri-state read: only an explicit
// "true"/"false" overrides the fallback (missing/garbage → fallback).
function loadBoolean(key: string, fallback: boolean): boolean {
  const raw = safeLocalStorage.getItem(key)
  if (raw === "true") return true
  if (raw === "false") return false
  return fallback
}

const ONEKO_ENABLED_STORAGE_KEY = "kangaflow:onekoEnabled"
const ONEKO_FOLLOW_CURSOR_STORAGE_KEY = "kangaflow:onekoFollowCursor"
const ONEKO_INVERTED_STORAGE_KEY = "kangaflow:onekoInverted"
const DEFAULT_ONEKO_ENABLED = DEFAULT_ONEKO_OPTIONS.isToggledOn
const DEFAULT_ONEKO_FOLLOW_CURSOR = DEFAULT_ONEKO_OPTIONS.followMouse

const NOTE_LINE_NUMBERS_STORAGE_KEY = "kangaflow:noteLineNumbers"

function loadNoteLineNumbers(): NoteLineNumbers {
  const raw = safeLocalStorage.getItem(NOTE_LINE_NUMBERS_STORAGE_KEY)
  return (NOTE_LINE_NUMBER_MODES as readonly string[]).includes(raw ?? "")
    ? (raw as NoteLineNumbers)
    : "off"
}

function isAnimationPref(value: string | null): value is AnimationPref {
  return value != null && (ANIMATION_PREFS as readonly string[]).includes(value)
}

function loadAnimationPref(): AnimationPref {
  const raw = safeLocalStorage.getItem(ANIMATION_STORAGE_KEY)
  return isAnimationPref(raw) ? raw : "system"
}

// Motion's reducedMotion mode from the preference: "user" follows the OS,
// "never" forces animation on, "always" reduces. Also drives useReducedMotion().
function reducedMotionMode(pref: AnimationPref): "user" | "always" | "never" {
  if (pref === "on") return "never"
  if (pref === "off") return "always"
  return "user"
}

const ENV_SETTINGS_STORAGE_KEY = "kangaflow:envSettings"

// Keep a stored literal only if it's still a valid option, else fall back — so
// old/garbage values can never break a control or the glass surface.
function pickLiteral<T>(value: unknown, allowed: readonly T[], fallback: T): T {
  return (allowed as readonly unknown[]).includes(value)
    ? (value as T)
    : fallback
}

function clampRadius(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n)
    ? Math.min(BORDER_RADIUS_MAX, Math.max(BORDER_RADIUS_MIN, Math.round(n)))
    : fallback
}

function isOffset(value: unknown): value is { x: number; y: number } {
  if (value == null || typeof value !== "object") return false
  const o = value as Record<string, unknown>
  return typeof o.x === "number" && typeof o.y === "number"
}

// Validate the per-widget startup map, falling back field-by-field so a partial
// or garbage stored object can never break a widget's anchor/visibility.
function pickWidgetDefaults(value: unknown): EnvSettings["widgetDefaults"] {
  const src = (value && typeof value === "object" ? value : {}) as Record<
    string,
    unknown
  >

  function pickBase(id: WidgetId) {
    const def = DEFAULT_ENV_SETTINGS.widgetDefaults[id]
    const w = (src[id] && typeof src[id] === "object" ? src[id] : {}) as Record<
      string,
      unknown
    >
    return {
      anchor: pickLiteral(w.anchor, WIDGET_ANCHORS, def.anchor),
      offset: isOffset(w.offset) ? w.offset : def.offset,
      show: typeof w.show === "boolean" ? w.show : def.show,
    }
  }

  const mediaDef = DEFAULT_ENV_SETTINGS.widgetDefaults.media
  const mw = (
    src.media && typeof src.media === "object" ? src.media : {}
  ) as Record<string, unknown>
  const opts = (
    mw.options && typeof mw.options === "object" ? mw.options : {}
  ) as Record<string, unknown>
  const rawTrack = opts.currentTrack
  const track = isTrackSrc(rawTrack) ? rawTrack : mediaDef.options.currentTrack

  return {
    alarm: pickBase("alarm"),
    calendar: pickBase("calendar"),
    keyboard: {
      ...pickBase("keyboard"),
      options: parseKeyboardOptions(
        src.keyboard && typeof src.keyboard === "object"
          ? (src.keyboard as Record<string, unknown>).options
          : undefined
      ),
    },
    media: {
      ...pickBase("media"),
      options: {
        currentDuration:
          typeof opts.currentDuration === "number"
            ? opts.currentDuration
            : mediaDef.options.currentDuration,
        currentTrack: track,
        currentVolume:
          typeof opts.currentVolume === "number"
            ? opts.currentVolume
            : mediaDef.options.currentVolume,
        isLooping:
          typeof opts.isLooping === "boolean"
            ? opts.isLooping
            : mediaDef.options.isLooping,
      },
    },
    notes: pickBase("notes"),
  }
}

function loadEnvSettings(): EnvSettings {
  try {
    const raw: unknown = JSON.parse(
      safeLocalStorage.getItem(ENV_SETTINGS_STORAGE_KEY) ?? "{}"
    )
    const o = (raw && typeof raw === "object" ? raw : {}) as Record<
      string,
      unknown
    >

    return {
      accent: pickLiteral(o.accent, ACCENTS, DEFAULT_ENV_SETTINGS.accent),
      autoHideBar:
        typeof o.autoHideBar === "boolean"
          ? o.autoHideBar
          : DEFAULT_ENV_SETTINGS.autoHideBar,
      barOpacity: pickLiteral(
        o.barOpacity,
        BAR_OPACITIES,
        DEFAULT_ENV_SETTINGS.barOpacity
      ),
      barPosition: pickLiteral(
        o.barPosition,
        BAR_POSITIONS,
        DEFAULT_ENV_SETTINGS.barPosition
      ),
      barRadius: clampRadius(o.barRadius, DEFAULT_ENV_SETTINGS.barRadius),
      font: pickLiteral(o.font, ENV_FONTS, DEFAULT_ENV_SETTINGS.font),
      glass: pickLiteral(o.glass, GLASS_LEVELS, DEFAULT_ENV_SETTINGS.glass),
      launcherRadius: clampRadius(
        o.launcherRadius,
        DEFAULT_ENV_SETTINGS.launcherRadius
      ),
      loginSettings:
        o.loginSettings && typeof o.loginSettings === "object"
          ? (o.loginSettings as EnvSettings["loginSettings"])
          : DEFAULT_ENV_SETTINGS.loginSettings,
      showStartingHint:
        typeof o.showStartingHint === "boolean"
          ? o.showStartingHint
          : DEFAULT_ENV_SETTINGS.showStartingHint,
      showSystemMonitor:
        typeof o.showSystemMonitor === "boolean"
          ? o.showSystemMonitor
          : DEFAULT_ENV_SETTINGS.showSystemMonitor,
      skin: pickLiteral(o.skin, ENV_SKINS, DEFAULT_ENV_SETTINGS.skin),
      toastDuration: pickLiteral(
        o.toastDuration,
        TOAST_DURATIONS,
        DEFAULT_ENV_SETTINGS.toastDuration
      ),
      toastMaxStack: pickLiteral(
        o.toastMaxStack,
        TOAST_MAX_STACKS,
        DEFAULT_ENV_SETTINGS.toastMaxStack
      ),
      toastPosition: pickLiteral(
        o.toastPosition,
        TOAST_POSITIONS,
        DEFAULT_ENV_SETTINGS.toastPosition
      ),
      uiScale: pickLiteral(o.uiScale, UI_SCALES, DEFAULT_ENV_SETTINGS.uiScale),
      wallpaper: pickLiteral(
        o.wallpaper,
        WALLPAPERS,
        DEFAULT_ENV_SETTINGS.wallpaper
      ),
      widgetDefaults: pickWidgetDefaults(o.widgetDefaults),
      windowRadius: clampRadius(
        o.windowRadius,
        DEFAULT_ENV_SETTINGS.windowRadius
      ),
    }
  } catch {
    return DEFAULT_ENV_SETTINGS
  }
}

const DEFAULT_GLOBAL_STATES: GlobalStatesContextValue = {
  achievementLayout: DEFAULT_ACHIEVEMENT_LAYOUT,
  ambience: false,
  animationPref: "system",
  cursorPref: DEFAULT_CURSOR_PREF,
  envSettings: DEFAULT_ENV_SETTINGS,
  globalMatrixOptions: null,
  globalMatrixRunning: false,
  isAlarmOpen: false,
  isCalendarOpen: false,
  isCommandPaletteOpen: false,
  isIntroComplete: false,
  isJavascriptFlipTechIconFlipped: false,
  isKeyboardOpen: false,
  isLoggedIn: "hidden",
  isMediaPlayerOpen: false,
  isMediaPlayerPlaying: false,
  isNotesOpen: false,
  isSettingsOpen: false,
  isTerminalOpen: false,
  isTrackListOpen: false,
  masterMuted: false,
  masterVolume: DEFAULT_MASTER_VOLUME,
  mediaCurrentIndex: null,
  noteLineNumbers: "off",
  onekoEnabled: DEFAULT_ONEKO_ENABLED,
  onekoFollowCursor: DEFAULT_ONEKO_FOLLOW_CURSOR,
  onekoInverted: false,
  pianoVolume: DEFAULT_PIANO_VOLUME,
  setAchievementLayout: () => {},
  setAmbience: () => {},
  setAnimationPref: () => {},
  setCursorPref: () => {},
  setEnvSettings: () => {},
  setGlobalMatrixOptions: () => {},
  setIsAlarmOpen: () => {},
  setIsCalendarOpen: () => {},
  setIsCommandPaletteOpen: () => {},
  setIsIntroComplete: () => {},
  setIsJavascriptFlipTechIconFlipped: () => {},
  setIsKeyboardOpen: () => {},
  setIsLoggedIn: () => {},
  setIsMediaPlayerOpen: () => {},
  setIsMediaPlayerPlaying: () => {},
  setIsNotesOpen: () => {},
  setIsSettingsOpen: () => {},
  setIsTerminalOpen: () => {},
  setIsTrackListOpen: () => {},
  setMasterMuted: () => {},
  setMasterVolume: () => {},
  setMediaCurrentIndex: () => {},
  setNoteLineNumbers: () => {},
  setOnekoEnabled: () => {},
  setOnekoFollowCursor: () => {},
  setOnekoInverted: () => {},
  setPianoVolume: () => {},
  setSettingsTab: () => {},
  setShortcuts: () => {},
  setShowChromeInEnvironment: () => {},
  setSoundEffects: () => {},
  setTerminalFile: () => {},
  settingsTab: "controls",
  setVimMode: () => {},
  shortcuts: [...DEFAULT_SHORTCUTS],
  showChromeInEnvironment: false,
  soundEffects: DEFAULT_SOUND_EFFECTS,
  terminalFile: null,
  theme: DEFAULT_THEME,
  toggleTheme: async () => {},
  vimMode: false,
}

const GlobalStatesContext = createContext<GlobalStatesContextValue>(
  DEFAULT_GLOBAL_STATES
)

function loadAchievementLayout(): AchievementLayout {
  const raw = safeLocalStorage.getItem(ACHIEVEMENT_LAYOUT_STORAGE_KEY)
  return isAchievementLayout(raw) ? raw : DEFAULT_ACHIEVEMENT_LAYOUT
}

function GlobalStatesProvider({ children }: { children: ReactNode }) {
  const { resolvedTheme, setTheme } = useTheme()
  const theme = isTheme(resolvedTheme) ? resolvedTheme : DEFAULT_THEME
  const toggleTheme = useThemeTransition(setTheme)

  const currentPath = usePathname() as AppPath
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false)
  // [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
  // Lazy, from the route: the prerendered home page already contains the title
  // screen, and no other page flashes it for a frame before an effect runs.
  const [isIntroComplete, setIsIntroComplete] = useState(
    () => pageFromPathname(currentPath) !== "home"
  )
  const [isJavascriptFlipTechIconFlipped, setIsJavascriptFlipTechIconFlipped] =
    useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("controls")
  const [isMediaPlayerOpen, setIsMediaPlayerOpen] = useState(false)
  const [isMediaPlayerPlaying, setIsMediaPlayerPlaying] = useState(false)
  const [mediaCurrentIndex, setMediaCurrentIndex] = useState<number | null>(
    null
  )
  const [isTrackListOpen, setIsTrackListOpen] = useState(false)
  const [isNotesOpen, setIsNotesOpen] = useState(false)
  const [isAlarmOpen, setIsAlarmOpen] = useState(false)
  const [isCalendarOpen, setIsCalendarOpen] = useState(false)
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false)
  const [isTerminalOpen, setIsTerminalOpen] = useState(false)
  const [terminalFile, setTerminalFile] = useState<string | null>(null)
  const [globalMatrixOptions, setGlobalMatrixOptions] =
    useState<MatrixOptions | null>(null)

  // [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
  // Leaving home closes the title screen (it never reopens on its own when you
  // come back: only a fresh load or Settings → Title screen replays it).
  useEffect(() => {
    if (pageFromPathname(currentPath) !== "home") setIsIntroComplete(true)
  }, [currentPath])
  // Persisted settings start at their SSR-safe defaults, then hydrate from
  // localStorage after mount (reading storage during render would mismatch the
  // server-rendered HTML). `hydrated` gates the persist effects so the initial
  // default doesn't clobber stored values before hydration runs. It is STATE,
  // not a ref: a ref flipped inside the load effect is already true for the
  // persist effects later in the same commit, which then wrote the defaults
  // back over storage (and Strict Mode's dev re-run reloaded those defaults).
  // As state, persist effects only see `true` on the render that also carries
  // the loaded values.
  const [hydrated, setHydrated] = useState(false)
  const [shortcuts, setShortcuts] = useState<Shortcut[]>(() => [
    ...DEFAULT_SHORTCUTS,
  ])
  const [achievementLayout, setAchievementLayout] = useState<AchievementLayout>(
    DEFAULT_ACHIEVEMENT_LAYOUT
  )
  const [showChromeInEnvironment, setShowChromeInEnvironment] = useState(false)
  const [animationPref, setAnimationPref] = useState<AnimationPref>("system")
  const [cursorPref, setCursorPref] = useState<CursorPref>(DEFAULT_CURSOR_PREF)
  const [vimMode, setVimMode] = useState(false)
  const [soundEffects, setSoundEffects] = useState(DEFAULT_SOUND_EFFECTS)
  const [ambience, setAmbience] = useState(false)
  const [masterVolume, setMasterVolumeState] = useState(DEFAULT_MASTER_VOLUME)
  const [masterMuted, setMasterMuted] = useState(false)
  const [pianoVolume, setPianoVolumeState] = useState(DEFAULT_PIANO_VOLUME)
  // Clamped here, once, so no caller can store a level outside 0–100.
  const setMasterVolume = useCallback(
    (volume: number) => setMasterVolumeState(clampVolume(volume)),
    []
  )
  const setPianoVolume = useCallback(
    (volume: number) => setPianoVolumeState(clampVolume(volume)),
    []
  )
  const [onekoEnabled, setOnekoEnabled] = useState(DEFAULT_ONEKO_ENABLED)
  const [onekoFollowCursor, setOnekoFollowCursor] = useState(
    DEFAULT_ONEKO_FOLLOW_CURSOR
  )
  const [onekoInverted, setOnekoInverted] = useState(false)
  const [noteLineNumbers, setNoteLineNumbers] = useState<NoteLineNumbers>("off")
  const [isLoggedIn, setIsLoggedIn] = useState<"hidden" | "visible">("hidden")
  const [envSettings, setEnvSettings] =
    useState<EnvSettings>(DEFAULT_ENV_SETTINGS)

  useEffect(() => {
    setShortcuts(loadShortcuts())
    setAchievementLayout(loadAchievementLayout())
    setShowChromeInEnvironment(loadEnvChrome())
    setAnimationPref(loadAnimationPref())
    setCursorPref(loadCursorPref())
    setVimMode(loadVimMode())
    setSoundEffects(loadSoundEffects())
    setAmbience(loadAmbience())
    setMasterVolumeState(
      parseVolume(
        safeLocalStorage.getItem(MASTER_VOLUME_STORAGE_KEY),
        DEFAULT_MASTER_VOLUME
      )
    )
    setMasterMuted(loadBoolean(MASTER_MUTED_STORAGE_KEY, false))
    setPianoVolumeState(
      parseVolume(
        safeLocalStorage.getItem(PIANO_VOLUME_STORAGE_KEY),
        DEFAULT_PIANO_VOLUME
      )
    )
    setOnekoEnabled(
      loadBoolean(ONEKO_ENABLED_STORAGE_KEY, DEFAULT_ONEKO_ENABLED)
    )
    setOnekoFollowCursor(
      loadBoolean(ONEKO_FOLLOW_CURSOR_STORAGE_KEY, DEFAULT_ONEKO_FOLLOW_CURSOR)
    )
    setOnekoInverted(loadBoolean(ONEKO_INVERTED_STORAGE_KEY, false))
    setNoteLineNumbers(loadNoteLineNumbers())
    const loaded = loadEnvSettings()
    setEnvSettings(loaded)
    // Resume from the last-played track (index derived from stored TrackSrc).
    const storedSrc = loaded.widgetDefaults.media.options.currentTrack
    const resumeIdx = PLAYLIST.findIndex((t) => t.src === storedSrc)
    if (resumeIdx >= 0) setMediaCurrentIndex(resumeIdx)
    // Auto-open widgets flagged "show on startup" (single, hydration-time place).
    const openers: Record<WidgetId, (open: boolean) => void> = {
      alarm: setIsAlarmOpen,
      calendar: setIsCalendarOpen,
      keyboard: setIsKeyboardOpen,
      media: setIsMediaPlayerOpen,
      notes: setIsNotesOpen,
    }
    for (const id of WIDGET_IDS) {
      if (loaded.widgetDefaults[id].show) openers[id](true)
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setJson(ENV_SETTINGS_STORAGE_KEY, envSettings)
    }
  }, [hydrated, envSettings])

  useEffect(() => {
    if (hydrated) saveShortcuts(shortcuts)
  }, [hydrated, shortcuts])

  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setItem(
        ACHIEVEMENT_LAYOUT_STORAGE_KEY,
        achievementLayout
      )
    }
  }, [hydrated, achievementLayout])

  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setItem(
        ENV_CHROME_STORAGE_KEY,
        String(showChromeInEnvironment)
      )
    }
  }, [hydrated, showChromeInEnvironment])

  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setItem(VIM_MODE_STORAGE_KEY, String(vimMode))
    }
  }, [hydrated, vimMode])

  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setItem(SOUND_EFFECTS_STORAGE_KEY, String(soundEffects))
    }
  }, [hydrated, soundEffects])

  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setItem(AMBIENCE_STORAGE_KEY, String(ambience))
    }
  }, [hydrated, ambience])

  useEffect(() => {
    if (hydrated) safeLocalStorage.setItem(CURSOR_STORAGE_KEY, cursorPref)
  }, [hydrated, cursorPref])

  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setItem(MASTER_VOLUME_STORAGE_KEY, String(masterVolume))
    }
  }, [hydrated, masterVolume])

  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setItem(MASTER_MUTED_STORAGE_KEY, String(masterMuted))
    }
  }, [hydrated, masterMuted])

  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setItem(PIANO_VOLUME_STORAGE_KEY, String(pianoVolume))
    }
  }, [hydrated, pianoVolume])

  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setItem(ONEKO_ENABLED_STORAGE_KEY, String(onekoEnabled))
    }
  }, [hydrated, onekoEnabled])

  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setItem(
        ONEKO_FOLLOW_CURSOR_STORAGE_KEY,
        String(onekoFollowCursor)
      )
    }
  }, [hydrated, onekoFollowCursor])

  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setItem(
        ONEKO_INVERTED_STORAGE_KEY,
        String(onekoInverted)
      )
    }
  }, [hydrated, onekoInverted])

  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setItem(NOTE_LINE_NUMBERS_STORAGE_KEY, noteLineNumbers)
    }
  }, [hydrated, noteLineNumbers])

  // Persist the animation preference and mirror the *resolved* state onto
  // <html data-animations>: "off" feeds the CSS kill-switch (globals.css) so
  // CSS motion stops too, not just motion/react; "on" lets an explicit "On"
  // beat the OS reduce setting there.
  useEffect(() => {
    if (hydrated) {
      safeLocalStorage.setItem(ANIMATION_STORAGE_KEY, animationPref)
    }
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const apply = () => {
      const value = animationsAttribute(animationPref, media.matches)
      if (value === null) delete document.documentElement.dataset.animations
      else document.documentElement.dataset.animations = value
    }
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [hydrated, animationPref])

  const value = useMemo<GlobalStatesContextValue>(
    () => ({
      achievementLayout,
      ambience,
      animationPref,
      cursorPref,
      envSettings,
      globalMatrixOptions,
      globalMatrixRunning: globalMatrixOptions !== null,
      isAlarmOpen,
      isCalendarOpen,
      isCommandPaletteOpen,
      isIntroComplete,
      isJavascriptFlipTechIconFlipped,
      isKeyboardOpen,
      isLoggedIn,
      isMediaPlayerOpen,
      isMediaPlayerPlaying,
      isNotesOpen,
      isSettingsOpen,
      isTerminalOpen,
      isTrackListOpen,
      masterMuted,
      masterVolume,
      mediaCurrentIndex,
      noteLineNumbers,
      onekoEnabled,
      onekoFollowCursor,
      onekoInverted,
      pianoVolume,
      setAchievementLayout,
      setAmbience,
      setAnimationPref,
      setCursorPref,
      setEnvSettings,
      setGlobalMatrixOptions,
      setIsAlarmOpen,
      setIsCalendarOpen,
      setIsCommandPaletteOpen,
      setIsIntroComplete,
      setIsJavascriptFlipTechIconFlipped,
      setIsKeyboardOpen,
      setIsLoggedIn,
      setIsMediaPlayerOpen,
      setIsMediaPlayerPlaying,
      setIsNotesOpen,
      setIsSettingsOpen,
      setIsTerminalOpen,
      setIsTrackListOpen,
      setMasterMuted,
      setMasterVolume,
      setMediaCurrentIndex,
      setNoteLineNumbers,
      setOnekoEnabled,
      setOnekoFollowCursor,
      setOnekoInverted,
      setPianoVolume,
      setSettingsTab,
      setShortcuts,
      setShowChromeInEnvironment,
      setSoundEffects,
      setTerminalFile,
      settingsTab,
      setVimMode,
      shortcuts,
      showChromeInEnvironment,
      soundEffects,
      terminalFile,
      theme,
      toggleTheme,
      vimMode,
    }),
    [
      animationPref,
      achievementLayout,
      cursorPref,
      envSettings,
      noteLineNumbers,
      onekoEnabled,
      onekoFollowCursor,
      onekoInverted,
      showChromeInEnvironment,
      soundEffects,
      ambience,
      masterVolume,
      masterMuted,
      pianoVolume,
      setMasterVolume,
      setPianoVolume,
      settingsTab,
      vimMode,
      isAlarmOpen,
      isCalendarOpen,
      isCommandPaletteOpen,
      isIntroComplete,
      isJavascriptFlipTechIconFlipped,
      isKeyboardOpen,
      isLoggedIn,
      isMediaPlayerOpen,
      isMediaPlayerPlaying,
      isNotesOpen,
      isSettingsOpen,
      isTerminalOpen,
      isTrackListOpen,
      mediaCurrentIndex,
      globalMatrixOptions,
      shortcuts,
      terminalFile,
      theme,
      toggleTheme,
    ]
  )

  return (
    <GlobalStatesContext.Provider value={value}>
      <MotionConfig reducedMotion={reducedMotionMode(animationPref)}>
        {children}
      </MotionConfig>
    </GlobalStatesContext.Provider>
  )
}

function useGlobalStates(): GlobalStatesContextValue {
  const ctx = useContext(GlobalStatesContext)
  if (ctx == null) {
    throw new Error(
      "useGlobalStates must be used within a <GlobalStatesProvider>"
    )
  }
  return ctx
}

export { GlobalStatesProvider, useGlobalStates }

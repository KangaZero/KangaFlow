"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The home title screen (html-ui-plan round 15, "M · Straight to the menu").
// A fresh load of home opens straight on the menu: no gate, no "press any
// key". Enter or Esc leaves for the site; Settings → Display → Title screen
// brings it back over whatever page is open.
//
// It is a <dialog> rendered `open` on the server, so the static HTML paints the
// intro and nothing else (the site sits behind IntroCurtain, hidden and inert,
// and Z_LAYERS.intro covers what is portalled to <body>). Once script runs it
// is upgraded to a modal (modern-web-guidance: dialog): the browser then makes
// the rest of the page inert and puts it in the top layer, so there is no
// hand-rolled focus trap. Esc is caught on keydown only to leave in the same
// frame (see leave()); other close requests still go through `close`.
//
// Leaving (html-ui-plan "A · Title becomes the logo"): the music fades over
// ~1 s at once. Lifting the curtain and unmounting this screen happen in ONE
// commit, inside startTransition typed INTRO_EXIT_TRANSITION, so React runs it
// as a View Transition: the screen lifts off, the wordmark flies into the hero
// logo (IntroWordmark, shared with about-section's logo) and the site chrome
// slams in last (intro-transition.css). Motion off: no type, so the page swaps
// at once. The site never unmounts, so the logo has a real place to land.
//
// Sound needs a user gesture. If the page has had one (Replay is a click), the
// music starts at once; otherwise the deck waits paused at 0:00 and the first
// press inside the screen starts it. Presses that act on their own (Enter, the
// deck, the keycaps, activation keys) do not count.

import "@/components/ui/slab-motion.css"
import "@/components/ui/slab-button.css"
import "@/components/intro/title-intro.css"
import "@/components/intro/intro-transition.css"

import { useTheme } from "next-themes"
import {
  addTransitionType,
  type KeyboardEvent,
  type MouseEvent,
  startTransition,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
} from "react"
import { IntroDeck } from "@/components/intro/intro-deck"
import { IntroScene } from "@/components/intro/intro-scene"
import {
  IntroScreen,
  IntroWordmark,
} from "@/components/intro/intro-view-transitions"
import { THEME_ICON } from "@/components/theme-toggle"
import { useIntroMusic } from "@/hooks/use-intro-music"
import { useOsReducedMotion } from "@/lib/hooks/use-os-reduced-motion"
import { INTRO_EXIT_TRANSITION } from "@/lib/intro/transition"
import { isReducedMotion } from "@/lib/isReducedMotion"
import { playSfx } from "@/lib/sfx/play"
import { useThemeTransition } from "@/lib/theme-transition"
import { DEFAULT_THEME, isTheme, nextTheme, THEMES } from "@/lib/themes"
import { Z_LAYERS } from "@/lib/z-order"
import { useGlobalStates } from "@/providers/global-state-provider"
import { useLocale } from "@/providers/locale-provider"

/**
 * Keys that act on their own (activate, leave, move focus) or are only
 * modifiers, so they do not also start the music.
 */
const SELF_ACTING_KEYS: ReadonlySet<string> = new Set([
  "Enter",
  " ",
  "Escape",
  "Tab",
  "Shift",
  "Control",
  "Alt",
  "AltGraph",
  "Meta",
  "CapsLock",
])
/** Click targets that act on their own (leave, language switch, deck controls, keycaps, theme switch). */
const SELF_ACTING = ".enter, .language, .deck, .keys, .theme-switch, [popover]"
/** Key targets whose keys act on their own (sliders, toolbar, keycaps, theme switch). */
const SELF_ACTING_KEY_TARGETS = ".deck, .keys, .theme-switch, [popover]"

// Three stops: Enter, the language switch and the deck's ▶. → goes to the
// language switch, ↓ to the deck, ↑/← come back to Enter.
const NAV_KEYS = {
  ArrowDown: "deck",
  ArrowLeft: "enter",
  ArrowRight: "language",
  ArrowUp: "enter",
} as const satisfies Record<string, "deck" | "enter" | "language">

function isNavKey(key: string): key is keyof typeof NAV_KEYS {
  return Object.hasOwn(NAV_KEYS, key)
}

function hasBeenActivated(): boolean {
  return "userActivation" in navigator && navigator.userActivation.hasBeenActive
}

/**
 * Puts focus on the page the screen uncovered. Removing the modal does not
 * restore focus (only close() would, to whatever opened it), so without this
 * it falls to <body> (modern-web-guidance: same-document-transitions). <main>,
 * not the home <h1>: focusing the h1's wrapper starts its name morph.
 *
 * A page still transitioning in refuses focus: under the global
 * animations-off override (globals.css) even `visibility` gets a ~0 s
 * transition, so <main> stays hidden for a frame after the curtain lifts.
 * getAnimations() flushes style, so that transition already exists here.
 */
function focusPage(): void {
  const main = document.querySelector("main")
  if (!main) return
  if (!main.hasAttribute("tabindex")) main.tabIndex = -1
  const settling = main
    .getAnimations()
    .filter((animation) => animation instanceof CSSTransition)
    .map((transition) => transition.finished)
  void Promise.allSettled(settling).then(() =>
    main.focus({ preventScroll: true })
  )
}

/**
 * The title screen exists exactly while the intro is open, so it unmounts in
 * the same commit that reveals the site: the View Transition sees both sides.
 * Whatever closed it (Enter, Esc, a route change), focus moves to the page.
 */
export function TitleIntro() {
  const { isIntroComplete } = useGlobalStates()
  const wasOpen = useRef(false)

  useEffect(() => {
    if (!isIntroComplete) {
      wasOpen.current = true
      return
    }
    if (!wasOpen.current) return
    wasOpen.current = false
    focusPage()
  }, [isIntroComplete])

  return isIntroComplete ? null : (
    <IntroScreen>
      <TitleScreen />
    </IntroScreen>
  )
}

function TitleScreen() {
  const { locale, otherLocale, setLocale, translate } = useLocale()
  const { animationPref, setIsIntroComplete } = useGlobalStates()
  const motionAllowed = !isReducedMotion(animationPref, useOsReducedMotion())
  const music = useIntroMusic()
  const { theme, setTheme } = useTheme()
  const themeTransition = useThemeTransition(setTheme)
  const [motionPaused, setMotionPaused] = useState(false)
  // While motion runs, the meter follows the music and the score scrolls;
  // otherwise the meter rests and the score turns pages.
  const followMusic = motionAllowed && !motionPaused

  const dialogRef = useRef<HTMLDialogElement>(null)
  const enterRef = useRef<HTMLButtonElement>(null)
  const languageRef = useRef<HTMLButtonElement>(null)
  const playRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  // One-shot: the first qualifying press starts the music. Spent by any start.
  const armed = useRef(true)
  // leave() runs once; a second Enter while the close is pending is ignored.
  const leaving = useRef(false)

  useEffect(() => {
    if (music.playing) armed.current = false
  }, [music.playing])

  const onOpen = useEffectEvent(() => {
    if (hasBeenActivated()) void music.play(0)
  })

  useEffect(() => {
    const dialog = dialogRef.current
    // Upgrade the server-rendered (non-modal) dialog. Removing `open` closes
    // it without a `close` event; both steps run before the next paint.
    if (dialog && !dialog.matches(":modal")) {
      dialog.removeAttribute("open")
      dialog.showModal()
    }
    enterRef.current?.focus()
    onOpen()
  }, [])

  // A start the browser refuses (no user activation yet) re-arms, so the
  // next press can try again.
  function startOnFirstPress(): void {
    if (!armed.current || music.muted) return
    armed.current = false
    void music.play().then((started) => {
      if (!started) armed.current = true
    })
  }

  // click, not pointerdown: a touch pointerdown is not an activation-triggering
  // event (HTML: only a mouse pointerdown is), so audio could not start there.
  function handleClickCapture(event: MouseEvent<HTMLDialogElement>): void {
    if (event.target instanceof Element && event.target.closest(SELF_ACTING))
      return
    startOnFirstPress()
  }

  function handleKeyDownCapture(event: KeyboardEvent<HTMLDialogElement>): void {
    if (
      SELF_ACTING_KEYS.has(event.key) ||
      isNavKey(event.key) ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    )
      return
    if (
      event.target instanceof Element &&
      event.target.closest(SELF_ACTING_KEY_TARGETS)
    )
      return
    startOnFirstPress()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>): void {
    // Esc leaves, unless an open popover should take it (its own close request).
    // Cancelling the keydown stops the dialog's native close request.
    if (
      event.key === "Escape" &&
      !event.currentTarget.querySelector(":popover-open")
    ) {
      event.preventDefault()
      leave()
      return
    }
    const target = event.target
    if (!(target instanceof Element) || target.closest("[popover]")) return
    if (target.closest(".deck")) {
      // Sliders and the toolbar keep their own arrows; ↑ from the toolbar
      // returns to Enter.
      if (event.key === "ArrowUp" && target.closest('[role="toolbar"]')) {
        event.preventDefault()
        enterRef.current?.focus()
        playSfx("menu-move")
      }
      return
    }
    if (!isNavKey(event.key)) return
    event.preventDefault()
    const stop =
      NAV_KEYS[event.key] === "deck"
        ? playRef
        : NAV_KEYS[event.key] === "language"
          ? languageRef
          : enterRef
    // The pause menu's cursor sound, only when focus really moves.
    if (stop.current && stop.current !== document.activeElement) {
      stop.current.focus()
      playSfx("menu-move")
    }
  }

  // ♪: the Sound effects setting. The sound waits a frame so it is gated on
  // the NEW state (SfxSync updates the gate in an effect): switching on is
  // heard, switching off is silent, like the music it also controls.
  function toggleSound(): void {
    const turningOn = music.muted
    music.setMuted(!music.muted)
    requestAnimationFrame(() => playSfx(turningOn ? "toggle-on" : "toggle-off"))
  }

  // The theme switch: the site's wipe (lib/theme-transition), or an instant
  // swap with motion off. No sound here (SfxSync plays theme-switch on every
  // theme change), and no Eos: the achievements provider only counts theme
  // changes once the intro is complete.
  function switchTheme(): void {
    const next = nextTheme(isTheme(theme) ? theme : DEFAULT_THEME)
    if (motionAllowed) void themeTransition(next)
    else setTheme(next)
  }

  // Enter, Esc and any other close request call this. The music fades at
  // once; revealing the site (every global-state consumer re-renders, the
  // theme scene mounts) is a transition, so the press is not blocked by it.
  // The type turns that commit into the hand-off; with motion off it is left
  // out and the page simply swaps. Something else completing the intro (a
  // route change) unmounts the screen with no type, and useIntroMusic's
  // unmount still fades the music.
  function leave(): void {
    if (leaving.current) return
    leaving.current = true
    playSfx("menu-close")
    music.fadeOut()
    startTransition(() => {
      if (motionAllowed) addTransitionType(INTRO_EXIT_TRANSITION)
      setIsIntroComplete(true)
    })
  }

  const brand = translate("intro.brand")

  return (
    <dialog
      aria-labelledby={titleId}
      className="title-intro"
      data-motion-paused={motionPaused ? "" : undefined}
      lang={locale}
      onClickCapture={handleClickCapture}
      // Any other close request (e.g. a system back gesture).
      onClose={leave}
      onKeyDown={handleKeyDown}
      onKeyDownCapture={handleKeyDownCapture}
      open
      ref={dialogRef}
      style={{ zIndex: Z_LAYERS.intro }}
    >
      <IntroScene music={music} paged={!followMusic} />
      <div className="type">
        {locale === "ja" ? (
          <div className="title-ja">
            <IntroWordmark>
              <h1 id={titleId}>
                <span className="sr-only">{brand}</span>
                {[...brand].map((char, i) => (
                  <span
                    aria-hidden="true"
                    // biome-ignore lint/suspicious/noArrayIndexKey: a fixed word; the index IS the letter's identity.
                    key={i}
                    style={{ "--g": Math.floor(i / 2) }}
                  >
                    {char}
                  </span>
                ))}
              </h1>
            </IntroWordmark>
            <p className="credit">{translate("intro.credit")}</p>
          </div>
        ) : (
          <div className="title">
            <p className="lead">{translate("intro.welcome")}</p>
            <IntroWordmark>
              <h1 className="name" id={titleId}>
                <span className="sr-only">{brand}</span>
                {[...brand].map((char, i) => (
                  <span
                    aria-hidden="true"
                    // biome-ignore lint/suspicious/noArrayIndexKey: a fixed word; the index IS the letter's identity.
                    key={i}
                    style={{ "--i": i }}
                  >
                    {char}
                  </span>
                ))}
              </h1>
            </IntroWordmark>
            <p className="credit">{translate("intro.credit")}</p>
          </div>
        )}

        <div className="menu">
          <button
            className="menu-button enter"
            onClick={leave}
            ref={enterRef}
            style={{ "--n": 4 }}
            type="button"
          >
            {translate("intro.enter")}
          </button>
          <button
            className="menu-button language"
            onClick={() => {
              setLocale(otherLocale)
              playSfx("menu-tab")
            }}
            ref={languageRef}
            style={{ "--n": locale === "ja" ? 20 : 2 }}
            type="button"
          >
            {translate(`command.locales.${otherLocale}`)}
          </button>
          <IntroDeck meterOn={followMusic} music={music} playRef={playRef} />
        </div>

        <p aria-hidden="true" className="legend">
          <span>
            <kbd>←↑↓→</kbd>
            {translate("settings.legend.move")}
          </span>
          <span>
            <kbd>Enter</kbd>
            {translate("settings.legend.select")}
          </span>
          <span>
            <kbd>{translate("common.escKey")}</kbd>
            {translate("intro.legendSkip")}
          </span>
        </p>

        <div className="keys">
          {/* WCAG 2.2.2 pause control. The label swaps, so no aria-pressed. */}
          <button
            aria-label={translate(
              motionPaused ? "intro.motionPlay" : "intro.motionPause"
            )}
            onClick={() => {
              setMotionPaused(!motionPaused)
              playSfx(motionPaused ? "toggle-on" : "toggle-off")
            }}
            type="button"
          >
            <span aria-hidden="true">{motionPaused ? "▶" : "❚❚"}</span>{" "}
            {translate("intro.motion")}
          </button>
          <button onClick={toggleSound} type="button">
            <span aria-hidden="true">♪</span>{" "}
            <span className="sr-only">{translate("intro.music")} </span>
            {translate(music.muted ? "settings.off" : "settings.on")}
          </button>
        </div>

        {/* Top-right, in the header volume's slab (components/ui/slab-button).
            Shows the CURRENT theme like the header's toggle. The server cannot
            know the theme, so every face renders and CSS shows the one for the
            class next-themes puts on <html> before first paint (no hydration
            mismatch; hidden faces drop out of the accessible name). */}
        <button
          className="slab-button theme-switch"
          onClick={switchTheme}
          type="button"
        >
          {THEMES.map((current) => {
            const Icon = THEME_ICON[current]
            return (
              <span className="theme-face" data-when={current} key={current}>
                <Icon aria-hidden="true" className="size-[18px]" />
                <span className="sr-only">{translate(`theme.${current}`)}</span>
              </span>
            )
          })}
        </button>
      </div>
    </dialog>
  )
}

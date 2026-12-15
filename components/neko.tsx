"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.

import { useReducedMotion } from "motion/react"
import { useEffect } from "react"
import { isReducedMotion } from "@/lib/isReducedMotion"
import { useGlobalStates } from "@/providers/global-state-provider"
import { useLocale } from "@/providers/locale-provider"

// Thin client wrapper: mounts the framework-agnostic Oneko and tears it down on
// unmount. Renders nothing itself — the class appends its own fixed-position
// element to <body>. All configuration comes from persisted global state (set
// via the terminal's `oneko` command), so there are no props: a props object
// would be a fresh identity every render and rebuild the cat each time.
export function Neko() {
  const { translate } = useLocale()
  const {
    animationPref,
    isIntroComplete,
    onekoEnabled,
    onekoFollowCursor,
    onekoInverted,
  } = useGlobalStates()
  // Same resolution the terminal's reduced-motion warning uses: the site's
  // animation preference first, then the OS setting.
  const reduceMotion = isReducedMotion(animationPref, useReducedMotion())
  // Stable per-locale array reference (points into the dictionary), so the
  // effect only re-runs on a language change — not on every render.
  const messages = translate("neko.speech")

  // Every dependency is a primitive or a stable reference, so the cat is
  // rebuilt only when a setting that shapes it actually changes, and it waits
  // until the title screen has gone; the cleanup always destroys the previous
  // instance first (never two cats at once).
  useEffect(() => {
    if (!isIntroComplete || !onekoEnabled || reduceMotion) {
      return
    }
    // The cat's code (lib/oneko) is fetched only once someone enables it;
    // `cancelled` covers the settings changing before the import resolves.
    let cancelled = false
    let destroy: (() => void) | undefined
    void import("@/lib/oneko").then(({ Oneko }) => {
      if (cancelled) return
      const neko = new Oneko({
        followMouse: onekoFollowCursor,
        speechMessages: messages,
      })
      destroy = () => neko.destroy()
    })
    return () => {
      cancelled = true
      destroy?.()
    }
  }, [messages, onekoEnabled, onekoFollowCursor, reduceMotion, isIntroComplete])

  // The settings-title easter egg summons a "negative" neko. Flagged on <html>
  // so a single CSS rule (globals.css) inverts the element Oneko appends to
  // <body>; no prop needs threading into the framework-agnostic class.
  useEffect(() => {
    const inverted = onekoEnabled && onekoInverted
    document.documentElement.toggleAttribute("data-oneko-inverted", inverted)
    return () => document.documentElement.removeAttribute("data-oneko-inverted")
  }, [onekoEnabled, onekoInverted])

  return null
}

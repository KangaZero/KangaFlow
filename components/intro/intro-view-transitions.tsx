"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The React side of the intro exit (html-ui-plan "A · Title becomes the
// logo"); the CSS is components/intro/intro-transition.css. Both boundaries
// animate only under INTRO_EXIT_TRANSITION, so a replay (a plain update) or
// any other transition leaves them alone.
//
// React runs enter/exit only for a <ViewTransition> above every DOM node of
// the subtree that mounts or unmounts (completeWork drops the flag at host
// components); a shared pair is matched at any depth. Hence one exit around
// the whole screen, and a share-only boundary on the wordmark inside it.

import { type ReactNode, ViewTransition } from "react"

import { onIntroExit } from "@/lib/intro/transition"

/**
 * The title screen as one exiting snapshot that lifts off the live site. It
 * is also what makes React start the transition on every page, not only
 * where the wordmark finds the hero logo to pair with.
 */
export function IntroScreen({ children }: { children: ReactNode }) {
  return (
    <ViewTransition default="none" exit={onIntroExit("intro-screen")}>
      {children}
    </ViewTransition>
  )
}

/**
 * The title wordmark and the hero logo are one shared element: when the intro
 * closes over home, the title flies into the logo's ink box. They are never
 * mounted together (the hero logo waits for the close), so the name stays
 * unique. With no logo (a replay over another page) the title is not named
 * and lifts off with the screen.
 */
export function IntroWordmark({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      default="none"
      name="kf-wordmark"
      share={onIntroExit("intro-morph")}
    >
      {children}
    </ViewTransition>
  )
}

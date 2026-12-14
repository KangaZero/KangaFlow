// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The title screen → site hand-off is one View Transition, started by React
// when the intro's close commits inside startTransition with this type.
// components/intro/intro-transition.css keys every rule off it
// (:active-view-transition-type(intro-exit)), so the theme wipe and the
// achievement morphs never pick these animations up.

/** React transition type of the intro exit (`addTransitionType`). */
export const INTRO_EXIT_TRANSITION = "intro-exit"

/**
 * View-transition classes React gives elements during the intro exit: the
 * whole screen, and the wordmark ↔ hero logo pair. The pieces inside the
 * screen are named in CSS, keyed off the type.
 */
export type IntroExitClass = "intro-screen" | "intro-morph"

/**
 * A `<ViewTransition>` class map that animates only during the intro exit:
 * every other transition (and a plain update) resolves to "none".
 */
export function onIntroExit<C extends IntroExitClass>(className: C) {
  return { default: "none", [INTRO_EXIT_TRANSITION]: className } as const
}

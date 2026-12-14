"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The site behind the title screen. While the intro is open the whole site
// stays mounted (so the hand-off has a real hero logo to morph the intro
// wordmark into) but is hidden from paint and from assistive tech / Tab:
// `visibility: hidden` rather than `content-visibility: hidden`, so components
// that measure themselves (header pill, hero logo) still get real layout.
//
// It is server-rendered with the intro open on home, so the first paint of the
// static export is the intro alone: no header or code-button flash.

import type { ReactNode } from "react"

import { cn } from "@/lib/utils"
import { useGlobalStates } from "@/providers/global-state-provider"

export function IntroCurtain({
  className,
  children,
}: {
  className: string
  children: ReactNode
}) {
  const { isIntroComplete } = useGlobalStates()
  return (
    <div
      className={cn(className, !isIntroComplete && "invisible")}
      // Hook for intro-transition.css: the chrome is named for the hand-off
      // only once this is no longer inert (the new side of the transition).
      data-intro-curtain=""
      inert={!isIntroComplete}
    >
      {children}
    </div>
  )
}

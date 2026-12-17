"use client"

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The orb cursor, mounted once in app/[lang]/layout. Two parts:
// 1. The cursor images: an adopted stylesheet redefines every --cursor-*
//    token as an orb in the current theme (lib/cursor builds the text). The
//    browser draws them, so the pointer itself never lags.
// 2. The trail: a decorative halo + dots that chase the pointer and a ripple
//    on press, drawn behind the native cursor. Only with a mouse, the Custom
//    setting and motion allowed; otherwise the plain orb cursor remains.

import "@/components/orb-cursor.css"

import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"

import { ACCENT_COLORS } from "@/components/niri/settings"
import {
  follow,
  mapPalette,
  ORB_TUNING,
  type OrbPalette,
  orbCursorSheet,
  paletteExpressions,
  rateFor,
  TRAIL_CHASE_RATE,
  TUNED_FRAME_MS,
  trailDots,
  trailMetrics,
} from "@/lib/cursor"
import { useMediaQuery } from "@/lib/hooks/use-media-query"
import { useOsReducedMotion } from "@/lib/hooks/use-os-reduced-motion"
import { isReducedMotion } from "@/lib/isReducedMotion"
import { pageFromPathname } from "@/lib/pages"
import { useGlobalStates } from "@/providers/global-state-provider"

const DOTS = trailDots(ORB_TUNING)
const METRICS = trailMetrics(ORB_TUNING)
const RIPPLE_MS = 420
// Below this distance (px) a part counts as settled and the frame loop stops.
const SETTLED_PX = 0.3

export function OrbCursor() {
  const { animationPref, cursorPref, envSettings } = useGlobalStates()
  const pathname = usePathname()
  const reduced = isReducedMotion(animationPref, useOsReducedMotion())
  const finePointer = useMediaQuery("(any-pointer: fine)") === true
  const custom = cursorPref === "custom"
  // The desktop's accent recolours its frames (environment-view sets
  // --qa-hi on its root); the cursor follows it while that page is open.
  const accent =
    pageFromPathname(pathname) === "environment" &&
    envSettings.accent !== "default"
      ? ACCENT_COLORS[envSettings.accent]
      : "var(--qa-hi)"

  useOrbCursorSheet(custom, accent)

  return custom && finePointer && !reduced ? <OrbTrail accent={accent} /> : null
}

/** Adopts the orb stylesheet while `enabled`; repaints on theme changes. */
function useOrbCursorSheet(enabled: boolean, accent: string): void {
  useEffect(() => {
    if (!enabled) return
    const sheet = new CSSStyleSheet()
    let painted = ""
    const paint = () => {
      const palette = resolvePalette(paletteExpressions(accent))
      const key = JSON.stringify(palette)
      if (key === painted) return
      painted = key
      sheet.replaceSync(orbCursorSheet(palette, ORB_TUNING))
    }
    paint()
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
    // The theme lives in <html class>; next-themes changes it in its own
    // effect, which runs after this component's, so watch the attribute
    // rather than the theme state.
    const themeObserver = new MutationObserver(paint)
    themeObserver.observe(document.documentElement, {
      attributeFilter: ["class"],
    })
    return () => {
      themeObserver.disconnect()
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
        (adopted) => adopted !== sheet
      )
    }
  }, [enabled, accent])
}

/** Computes each palette expression against the page's current tokens. */
function resolvePalette(expressions: OrbPalette): OrbPalette {
  const probe = document.createElement("span")
  probe.hidden = true
  document.body.append(probe)
  const style = getComputedStyle(probe)
  const palette = mapPalette(expressions, (css) => {
    // Reset first: an expression the browser rejects would otherwise keep
    // the previous colour instead of falling back to the inherited one.
    probe.style.color = ""
    probe.style.color = css
    return style.color
  })
  probe.remove()
  return palette
}

function OrbTrail({ accent }: { accent: string }) {
  const layerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const layer = layerRef.current
    if (layer === null) return
    return runTrail(layer, ORB_TUNING.lag)
  }, [])

  return (
    // A manual popover, so it sits in the top layer above modal dialogs (the
    // title screen) instead of under them; runTrail re-raises it whenever
    // another dialog or popover opens.
    <div
      aria-hidden="true"
      className="orb-trail"
      popover="manual"
      ref={layerRef}
      style={{
        "--orb-accent": accent,
        "--orb-glow": `${METRICS.glowPercent}%`,
        "--orb-halo": `${METRICS.halo}px`,
        "--orb-ripple": `${METRICS.ripple}px`,
      }}
    >
      <span className="orb-trail-halo" data-orb-part="halo" />
      {DOTS.map((dot) => (
        <span
          className="orb-trail-dot"
          data-orb-part="dot"
          key={dot.id}
          style={{
            "--orb-dot": `${dot.diameter}px`,
            "--orb-dot-opacity": dot.opacity,
          }}
        />
      ))}
      <span data-orb-part="ripples" />
    </div>
  )
}

type Chaser = { readonly element: HTMLElement; x: number; y: number }

/** Drives the trail from document pointer events; returns the cleanup. */
function runTrail(layer: HTMLElement, lag: number): () => void {
  const haloElement = layer.querySelector<HTMLElement>('[data-orb-part="halo"]')
  const ripples = layer.querySelector<HTMLElement>('[data-orb-part="ripples"]')
  if (haloElement === null || ripples === null) return () => undefined
  const halo: Chaser = { element: haloElement, x: 0, y: 0 }
  const dots: Chaser[] = Array.from(
    layer.querySelectorAll<HTMLElement>('[data-orb-part="dot"]'),
    (element) => ({ element, x: 0, y: 0 })
  )
  let targetX = 0
  let targetY = 0
  let frame = 0
  let lastFrameAt = 0

  const place = (part: Chaser) => {
    part.element.style.translate = `${part.x}px ${part.y}px`
  }
  const setVisible = (visible: boolean) => {
    layer.dataset.visible = String(visible)
  }
  const raise = () => {
    if (layer.matches(":popover-open")) layer.hidePopover()
    layer.showPopover()
  }

  // One frame: the halo eases toward the pointer, each dot toward the one
  // ahead of it, by however much time passed. Keeps requesting frames only
  // while something still moves.
  const tick = (now: number) => {
    frame = 0
    // The first frame after a (re)start has no previous one to measure from.
    const elapsed = lastFrameAt === 0 ? TUNED_FRAME_MS : now - lastFrameAt
    lastFrameAt = now
    const haloRate = rateFor(lag, elapsed)
    const chaseRate = rateFor(TRAIL_CHASE_RATE, elapsed)
    halo.x = follow(halo.x, targetX, haloRate)
    halo.y = follow(halo.y, targetY, haloRate)
    place(halo)
    let moving =
      Math.abs(targetX - halo.x) + Math.abs(targetY - halo.y) > SETTLED_PX
    let leadX = targetX
    let leadY = targetY
    for (const dot of dots) {
      dot.x = follow(dot.x, leadX, chaseRate)
      dot.y = follow(dot.y, leadY, chaseRate)
      place(dot)
      moving ||= Math.abs(leadX - dot.x) + Math.abs(leadY - dot.y) > SETTLED_PX
      leadX = dot.x
      leadY = dot.y
    }
    if (moving) frame = requestAnimationFrame(tick)
    else lastFrameAt = 0
  }

  const onMove = (event: PointerEvent) => {
    // Touch has no cursor to decorate.
    if (event.pointerType === "touch") {
      setVisible(false)
      return
    }
    targetX = event.clientX
    targetY = event.clientY
    if (layer.dataset.visible !== "true") {
      // Re-entering: start every part at the pointer, not where it left.
      for (const part of [halo, ...dots]) {
        part.x = targetX
        part.y = targetY
        place(part)
      }
      setVisible(true)
    }
    if (frame === 0) frame = requestAnimationFrame(tick)
  }

  const onDown = (event: PointerEvent) => {
    if (event.pointerType === "touch") return
    onMove(event)
    const ripple = document.createElement("span")
    ripple.className = "orb-trail-ripple"
    ripple.style.translate = `${targetX}px ${targetY}px`
    ripples.append(ripple)
    const animation = ripple.animate(
      [
        { opacity: 0.9, scale: 0.45 },
        { opacity: 0, scale: 1.6 },
      ],
      { duration: RIPPLE_MS, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" }
    )
    const remove = () => ripple.remove()
    animation.addEventListener("finish", remove, { once: true })
    animation.addEventListener("cancel", remove, { once: true })
  }

  // relatedTarget is null when the pointer leaves the window or enters an
  // iframe, where this document stops receiving its moves.
  const onOut = (event: PointerEvent) => {
    if (event.relatedTarget === null) setVisible(false)
  }

  // A dialog or popover opened later stacks above this one; re-raise.
  const onToggle = (event: Event) => {
    if (
      event.target !== layer &&
      event instanceof ToggleEvent &&
      event.newState === "open"
    ) {
      raise()
    }
  }

  raise()
  document.addEventListener("pointermove", onMove, { passive: true })
  document.addEventListener("pointerdown", onDown, { passive: true })
  document.addEventListener("pointerout", onOut, { passive: true })
  document.addEventListener("toggle", onToggle, { capture: true })
  return () => {
    cancelAnimationFrame(frame)
    document.removeEventListener("pointermove", onMove)
    document.removeEventListener("pointerdown", onDown)
    document.removeEventListener("pointerout", onOut)
    document.removeEventListener("toggle", onToggle, { capture: true })
    if (layer.matches(":popover-open")) layer.hidePopover()
  }
}

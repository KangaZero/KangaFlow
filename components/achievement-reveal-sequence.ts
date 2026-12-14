// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The face-down → face-up reveal: charge (a shake that grows) → lift + spin
// (1.5 or 2.5 turns) → canvas impact (rings + sparks, mythic also shakes).
// Plain Web Animations on the card's own layers: each animation is awaited
// (`.finished`), so the stages can never drift apart, and nothing persists
// once they end. The rotation uses the individual `rotate` property, so it
// composes with the spring tilt on `transform` instead of replacing it.

import type { UnlockFx } from "@/components/achievement-unlock-fx"
import { revealPlan } from "@/lib/achievement-reveal"
import { rarityLevel } from "@/lib/achievement-unlock"
import { type Rarity, rarityColorVar } from "@/lib/achievements"
import { playSfx } from "@/lib/sfx/play"

const JITTER_FRAMES = 14

function chargeJitter(peakPx: number): Keyframe[] {
  return Array.from({ length: JITTER_FRAMES }, (_, i) => {
    const k = ((i + 1) / JITTER_FRAMES) * peakPx
    const dx = (Math.random() - 0.5) * 2 * k
    const dy = (Math.random() - 0.5) * 2 * k
    return {
      scale: 1 + 0.04 * (i / JITTER_FRAMES),
      translate: `${dx}px ${dy}px`,
    }
  })
}

export type RevealLayers = {
  /** Gets the shake, lift and landing squash (`translate` / `scale`). */
  lift: HTMLElement
  /** Gets the spin (`rotate: y …`), starting face down at 180°. */
  flip: HTMLElement
  /** The card back, which brightens while charging. */
  back: HTMLElement | null
}

/** Plays the full reveal; resolves when the card has landed face up. */
export async function playRevealSequence(
  { lift, flip, back }: RevealLayers,
  rarity: Rarity,
  fx: UnlockFx
): Promise<void> {
  const plan = revealPlan(rarity)

  // 1 · Charge.
  back?.animate(
    [{ filter: "brightness(1)" }, { filter: "brightness(1.5) saturate(1.3)" }],
    { duration: plan.chargeMs, easing: "ease-in", fill: "forwards" }
  )
  await lift.animate(
    [{ scale: 1, translate: "0 0" }, ...chargeJitter(plan.jitterPx)],
    {
      duration: plan.chargeMs,
      easing: "linear",
    }
  ).finished

  // 2 · Lift + spin, landing with a squash.
  playSfx("card-flip")
  lift.animate(
    [
      { scale: 1.04, translate: "0 0" },
      { offset: 0.45, scale: 1.22, translate: "0 -10%" },
      { offset: 0.85, scale: 0.95, translate: "0 0" },
      { scale: 1, translate: "0 0" },
    ],
    { duration: plan.spinMs, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" }
  )
  await flip.animate(
    [{ rotate: "y 180deg" }, { rotate: `y ${180 + plan.turnDeg}deg` }],
    {
      duration: plan.spinMs,
      easing: "cubic-bezier(0.25, 0.6, 0.2, 1)",
      fill: "forwards",
    }
  ).finished
  for (const animation of back?.getAnimations() ?? []) animation.cancel()

  // 3 · Impact, centred on the landed card.
  const rect = flip.getBoundingClientRect()
  const color = fx.resolveColor(rarityColorVar(rarity))
  fx.impact({
    color,
    confettiColors: [
      color,
      fx.resolveColor(rarityColorVar("legendary")),
      "white",
    ],
    intensity: plan.impact,
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  })
  playSfx(rarity === "mythic" ? "unlock-mythic" : "card-reveal")
}

export type SilhouetteLayers = {
  /** The index tile: gets the closing flash. */
  tile: HTMLElement
  /** The card art: black silhouette, then floods to full colour. */
  art: Element
  /** The light burst behind the art (a conic ray fan). */
  rays: HTMLElement
}

const SILHOUETTE = "brightness(0)"

/**
 * The index tile's reveal, a "who's that…?" beat: a light burst fans open
 * behind the art held as a black silhouette, the silhouette pulses, then
 * floods with light into full colour as sparks fly. Same rules as the card
 * reveal: Web Animations awaited stage by stage, nothing persisting except
 * end states that equal the resting style (brightness(1), scale 1).
 */
export async function playSilhouetteReveal(
  { tile, art, rays }: SilhouetteLayers,
  rarity: Rarity,
  fx: UnlockFx
): Promise<void> {
  const plan = revealPlan(rarity)

  // 1 · Light: rays open and turn behind the silhouette, which rises and
  // pulses once. Charge length tracks rarity like the card's shake.
  const holdMs = plan.chargeMs + 300
  playSfx("card-flip")
  rays.animate(
    [
      { opacity: 0, scale: 0.3 },
      { opacity: 1, scale: 1 },
    ],
    { duration: 320, easing: "ease-out", fill: "forwards" }
  )
  rays.animate([{ rotate: "0deg" }, { rotate: "200deg" }], {
    duration: holdMs + 900,
    easing: "linear",
    fill: "forwards",
  })
  await art.animate(
    [
      { filter: SILHOUETTE, opacity: 0, scale: 0.4 },
      { filter: SILHOUETTE, offset: 0.35, opacity: 1, scale: 1.05 },
      { filter: SILHOUETTE, offset: 0.7, opacity: 1, scale: 0.97 },
      { filter: SILHOUETTE, opacity: 1, scale: 1 },
    ],
    { duration: holdMs, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
  ).finished

  // 2 · Reveal: overexposed white, settling to the real colours.
  const rect = tile.getBoundingClientRect()
  fx.sparks(
    rect.left + rect.width / 2,
    rect.top + rect.height / 2,
    fx.resolveColor(rarityColorVar(rarity)),
    10 + rarityLevel(rarity) * 4
  )
  playSfx(rarity === "mythic" ? "unlock-mythic" : "card-reveal")
  tile.animate([{ filter: "brightness(1.7)" }, { filter: "brightness(1)" }], {
    duration: 500,
    easing: "ease-out",
  })
  await art.animate(
    [
      { filter: SILHOUETTE, scale: 1 },
      { filter: "brightness(4)", offset: 0.25, scale: 1.25 },
      { filter: "brightness(1)", scale: 1 },
    ],
    { duration: 600, easing: "ease-out" }
  ).finished
  await rays.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 260,
    fill: "forwards",
  }).finished
}

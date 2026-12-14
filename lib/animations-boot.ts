// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// <html data-animations> before first paint. The provider mirrors the resolved
// animation preference onto it after hydration, but the prerendered page (the
// title screen above all) starts animating at first paint, so "Animations: Off"
// still played the opening cascade. app/root-document inlines this as a
// blocking <head> script, the way next-themes handles the theme class.

/** Where the "Animations" setting is persisted (read by the provider too). */
export const ANIMATION_STORAGE_KEY = "kangaflow:animations"

/**
 * Same answer as `animationsAttribute` (lib/isReducedMotion) for the stored
 * preference: "off" when motion resolves off, "on" for an explicit On, else no
 * attribute. An unknown stored value counts as "system", as in the provider.
 *
 * Serialised into an inline script, so it must stay self-contained: no
 * imports, no closures, nothing outside its own body.
 */
export function applyAnimationsAttribute(storageKey: string): void {
  try {
    const pref = localStorage.getItem(storageKey)
    const osReduce = matchMedia("(prefers-reduced-motion: reduce)").matches
    const root = document.documentElement
    if (pref === "off" || (pref !== "on" && osReduce)) {
      root.dataset.animations = "off"
    } else if (pref === "on") {
      root.dataset.animations = "on"
    }
  } catch {
    // Storage blocked: the provider still sets it after hydration.
  }
}

export const ANIMATIONS_BOOT_SCRIPT = `(${applyAnimationsAttribute.toString()})(${JSON.stringify(ANIMATION_STORAGE_KEY)})`

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The OS "reduce motion" setting, safe to read in prerendered components.
// Motion's useReducedMotion reads the media query on the very first client
// render, so a component that is server-rendered AND branches on it hydrates
// with different markup under OS reduce (React #418). Here
// `useSyncExternalStore` hydrates with the server snapshot (`null`: unknown,
// same as on the server) and re-renders with the real value straight after.
// Same `boolean | null` contract as Motion's hook; feed it to isReducedMotion.

import { useSyncExternalStore } from "react"

const QUERY = "(prefers-reduced-motion: reduce)"

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(QUERY)
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

const clientSnapshot = (): boolean => window.matchMedia(QUERY).matches
const serverSnapshot = (): null => null

export function useOsReducedMotion(): boolean | null {
  return useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot)
}

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The OS "reduce motion" setting, safe to read in prerendered components.
// Motion's useReducedMotion reads the media query on the very first client
// render, so a component that is server-rendered AND branches on it hydrates
// with different markup under OS reduce (React #418). useMediaQuery hydrates
// with `null` (unknown, same as on the server) and re-renders with the real
// value straight after. Same `boolean | null` contract as Motion's hook; feed
// it to isReducedMotion.

import { useMediaQuery } from "@/lib/hooks/use-media-query"

export function useOsReducedMotion(): boolean | null {
  return useMediaQuery("(prefers-reduced-motion: reduce)")
}

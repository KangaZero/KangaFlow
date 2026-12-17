// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// A media query's live answer, safe in prerendered components: hydration uses
// the server snapshot (`null`, unknown) so the markup matches the static HTML,
// then React re-renders with the real value and on every change after.

import { useCallback, useSyncExternalStore } from "react"

const serverSnapshot = (): null => null

export function useMediaQuery(query: string): boolean | null {
  const subscribe = useCallback(
    (onChange: () => void): (() => void) => {
      const media = window.matchMedia(query)
      media.addEventListener("change", onChange)
      return () => media.removeEventListener("change", onChange)
    },
    [query]
  )
  const clientSnapshot = useCallback(
    (): boolean => window.matchMedia(query).matches,
    [query]
  )
  return useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot)
}

"use client"

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Titlebar button that puts the whole window (titlebar + content), not just
// its app, into browser fullscreen via the Fullscreen API. Hidden where the
// API is unavailable (iPhone Safari) or blocked (an iframe without
// allow="fullscreen"); Esc exits natively, so no key binding is needed.

import { Maximize, Minimize } from "lucide-react"

import { useFullscreenWinId } from "@/lib/hooks/use-fullscreen-win-id"
import { useIsClient } from "@/lib/hooks/use-is-client"
import { useLocale } from "@/providers/locale-provider"

type WindowFullscreenButtonProps = {
  /** `data-win-id` of the window surface this button sits in. */
  winId: string
}

export function WindowFullscreenButton({
  winId,
}: WindowFullscreenButtonProps): React.JSX.Element | null {
  const { translate } = useLocale()
  const isClient = useIsClient()
  const isFullscreen = useFullscreenWinId() === winId

  if (!(isClient && document.fullscreenEnabled)) return null

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Keep the window's own pointer/click handlers (focusAt) out of it.
    event.stopPropagation()
    if (isFullscreen) {
      void document.exitFullscreen()
      return
    }
    const surface = event.currentTarget.closest<HTMLElement>(
      '[data-env-surface="window"]'
    )
    // Rejects when the browser refuses (no user activation, permissions
    // policy); the button state follows fullscreenchange, so nothing to undo.
    void surface?.requestFullscreen().catch(() => undefined)
  }

  const Icon = isFullscreen ? Minimize : Maximize
  return (
    <button
      aria-label={translate(
        isFullscreen
          ? "environment.window.exitFullscreen"
          : "environment.window.enterFullscreen"
      )}
      className="focus-visible:outline-primary grid place-items-center rounded-sm focus-visible:outline-2"
      data-env-part="win-ctrl"
      onClick={toggle}
      type="button"
    >
      <Icon
        aria-hidden="true"
        className="text-muted-foreground size-3.5 hover:scale-110"
      />
    </button>
  )
}

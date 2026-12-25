"use client"
import "@/components/widgets/widgets.css"

import { ExternalLink } from "lucide-react"

import type { Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { useLocale } from "@/providers/locale-provider"

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The one place the KOSU address is spelled: the window's iframe and its
// titlebar "open on the site" link both derive from it.
const KOSU_URL = "https://kangazero.github.io/kosu/"

function kosuHref(locale: Locale): string {
  const url = new URL(KOSU_URL)
  url.searchParams.set("lang", locale)
  return url.href
}

export function KosuWindow(): React.JSX.Element {
  const { locale, translate } = useLocale()

  return (
    <iframe
      className={cn("bg-background absolute inset-0 h-full w-full border-0")}
      key="kosu"
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
      src={kosuHref(locale)}
      title={translate("environment.apps.kosu.name")}
    />
  )
}

/** Titlebar control: opens KOSU on its own site in a new tab. */
export function KosuOpenLink(): React.JSX.Element {
  const { locale, translate } = useLocale()

  return (
    <a
      aria-label={translate("environment.window.openInNewTab")}
      className="focus-visible:outline-primary grid place-items-center rounded-sm focus-visible:outline-2"
      data-env-part="win-ctrl"
      href={kosuHref(locale)}
      rel="noreferrer"
      target="_blank"
    >
      <ExternalLink
        aria-hidden="true"
        className="text-muted-foreground size-3.5 hover:scale-110"
      />
    </a>
  )
}

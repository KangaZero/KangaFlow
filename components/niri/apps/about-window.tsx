"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import "@/components/widgets/widgets.css"

import { User } from "lucide-react"
import { person } from "@/lib/person"
import { useLocale } from "@/providers/locale-provider"

// Compact "about me" card window. Reads plain `person` data (no i18n coupling)
// and scrolls its body so it fits any window size.

export function AboutWindow(): React.JSX.Element {
  const { translate } = useLocale()
  const techNames = person.technologies.map((tech) => tech.name).join(", ")

  return (
    <div className="env-app bg-background text-foreground flex h-full w-full flex-col">
      <div className="border-border bg-card text-card-foreground flex items-center gap-2 border-b px-4 py-3">
        <User aria-hidden className="text-muted-foreground size-5" />
        <span className="font-heading text-sm font-semibold">
          {translate("environment.about.heading")}
        </span>
      </div>
      <div className="flex-1 overflow-auto p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-heading text-foreground text-2xl font-semibold tracking-tight">
              {person.firstName} {person.lastName}
            </h1>
            <p className="text-muted-foreground text-sm">
              {person.role} @ {person.workplace}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            {translate("about.profile.intro").map((line) => (
              <p className="text-foreground text-sm leading-relaxed" key={line}>
                {line}
              </p>
            ))}
          </div>
          <div className="border-border flex flex-col gap-1 border-t pt-4">
            <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              {translate("environment.about.tech")}
            </span>
            <p className="text-foreground text-sm">{techNames}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

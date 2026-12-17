"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.

import {
  GalleryVerticalEnd,
  House,
  Languages,
  Monitor,
  Settings,
  Trophy,
} from "lucide-react"
import { useReducedMotion } from "motion/react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ComponentType, ReactNode } from "react"

import { HeaderDate } from "@/components/header-date"
import { HeaderStatus } from "@/components/header-status"
import { MasterVolume } from "@/components/master-volume"
import { ThemeToggle } from "@/components/theme-toggle"
import { AnimatedTooltip } from "@/components/ui/animated-tooltip"
import { Button } from "@/components/ui/button"
import type { AppPath } from "@/lib/globalStates"
import { isReducedMotion } from "@/lib/isReducedMotion"
import { hrefForRoute, PAGE } from "@/lib/pages"
import { formatShortcut, type ShortcutAction } from "@/lib/shortcuts"
import { cn } from "@/lib/utils"
import { useGlobalStates } from "@/providers/global-state-provider"
import { useLocale } from "@/providers/locale-provider"
import "@/components/site-header.css"

// Thin vertical divider between dock groups.
// The dock's group divider: a short gold rule (site-header.css).
function Divider() {
  return <span aria-hidden className="site-dock-rule" />
}

// Circle-reveal pill hover, adapted from reactbits PillNav (rebuilt in pure CSS
// — no GSAP): on hover a circle grows from the pill's bottom to fill it while
// the icon rolls over — the resting icon slides up and out and an
// inverted-colour copy slides in from below. The parent Button must carry
// `group relative overflow-hidden` so the circle and the sliding icons are
// clipped to the pill.
// Hidden at rest (scale-0); on hover it scales to full from the pill's bottom
// edge (origin-bottom) so it reads as rising up to fill — only `transform`
// transitions, matching reactbits' ~0.3s ease-out.
const CIRCLE_REVEAL =
  "origin-bottom scale-0 transition-transform duration-300 ease-out group-hover:scale-100"

function PillHover({ children }: { children: ReactNode }) {
  return (
    <>
      <span
        aria-hidden
        className={cn(
          "bg-primary pointer-events-none absolute bottom-0 left-1/2 aspect-square w-[140%] -translate-x-1/2 rounded-full",
          CIRCLE_REVEAL
        )}
      />
      {/* Two stacked copies in one grid cell: the resting icon rolls up and out
          while the inverted-colour copy rolls in from below. */}
      <span className="relative z-10 grid place-items-center">
        <span className="col-start-1 row-start-1 transition-transform duration-300 ease-out group-hover:translate-y-[-150%]">
          {children}
        </span>
        <span
          aria-hidden
          className="text-primary-foreground col-start-1 row-start-1 translate-y-[150%] transition-transform duration-300 ease-out group-hover:translate-y-0"
        >
          {children}
        </span>
      </span>
    </>
  )
}

// Theme-toggle variant of PillHover: same circle-reveal + roll animation, but the
// icon that rolls in on hover is the NEXT theme's icon (a preview of what a click
// will switch to), not an inverted copy of the current one.
function ThemePillHover({
  CurrentIcon,
  NextIcon,
}: {
  CurrentIcon: ComponentType
  NextIcon: ComponentType
}) {
  return (
    <>
      <span
        aria-hidden
        className={cn(
          "bg-primary pointer-events-none absolute bottom-0 left-1/2 aspect-square w-[140%] -translate-x-1/2 rounded-full",
          CIRCLE_REVEAL
        )}
      />
      <span className="relative z-10 grid place-items-center">
        <span className="col-start-1 row-start-1 transition-transform duration-300 ease-out group-hover:translate-y-[-150%]">
          <CurrentIcon />
        </span>
        <span
          aria-hidden
          className="text-primary-foreground col-start-1 row-start-1 translate-y-[150%] transition-transform duration-300 ease-out group-hover:translate-y-0"
        >
          <NextIcon />
        </span>
      </span>
    </>
  )
}

export function SiteHeader() {
  const currentPath = usePathname() as AppPath
  const { locale, otherLocale, setLocale, translate } = useLocale()
  const {
    animationPref,
    setIsSettingsOpen,
    shortcuts,
    showChromeInEnvironment,
  } = useGlobalStates()
  const reduced = isReducedMotion(animationPref, useReducedMotion())

  // Current key tokens for an action's tooltip <Kbd> chips (reflects live edits
  // from the Settings dialog); undefined when the action has no binding.
  const shortcutTokens = (action: ShortcutAction) => {
    const bound = shortcuts.find((shortcut) => shortcut.action === action)
    return bound ? formatShortcut(bound) : undefined
  }

  // Compare the path WITHOUT its locale segment: the language toggle swaps the
  // URL via history.replaceState (which usePathname doesn't observe), so a
  // locale-agnostic check keeps the active item correct after switching.
  const rest = currentPath
    .replace(/^\/(?:en|ja)(?=\/|$)/, "")
    .replace(/\/$/, "")
  // Hrefs derive from PAGE_LINKS (lib/pages) — the header no longer spells
  // its own routes, so adding a page cannot leave the nav behind.
  const home = hrefForRoute(locale, PAGE.home.route)
  const isHome = rest === ""
  const isAchievements = rest.startsWith("/achievements")
  const isTimeline = rest.startsWith("/timeline")
  const isEnvironment = rest.startsWith("/environment")

  // The environment page is an immersive desktop; hide the site chrome there
  // unless the user has opted to keep it (persisted setting).
  if (isEnvironment && !showChromeInEnvironment) return null

  return (
    <header className="site-header sticky top-0 z-40 flex items-center px-6 py-4">
      <HeaderDate />

      <HeaderStatus className="ml-auto hidden sm:block" />

      {/* WCAG 1.4.2: the master volume, first thing in the top-right corner
          (after the status text on wide screens; alone on phones). */}
      <MasterVolume className="max-sm:ml-auto sm:ml-5" variant="header" />

      {/* The dock sits in the settings pause menu's slab (site-header.css):
          skewed, accent frame, gold slab shadow and corner brackets. It
          slams in, the brackets snap on, then the buttons drop in. The
          buttons, PillHover and tooltips inside are unchanged. */}
      <nav
        aria-label={translate("nav.footer")}
        className="site-dock fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 p-1 sm:absolute sm:bottom-auto"
        data-reduced={reduced}
      >
        <AnimatedTooltip
          label={translate("nav.home")}
          shortcut={shortcutTokens("goHome")}
          side="responsive"
        >
          <Button
            aria-current={isHome ? "page" : undefined}
            aria-label={translate("nav.home")}
            asChild
            className="group relative overflow-hidden"
            size="icon"
            variant={isHome ? "secondary" : "ghost"}
          >
            <Link href={home}>
              <PillHover>
                <House />
              </PillHover>
            </Link>
          </Button>
        </AnimatedTooltip>

        <AnimatedTooltip
          label={translate("nav.achievements")}
          shortcut={shortcutTokens("goAchievements")}
          side="responsive"
        >
          <Button
            aria-current={isAchievements ? "page" : undefined}
            aria-label={translate("nav.achievements")}
            asChild
            className="group relative overflow-hidden"
            size="icon"
            variant={isAchievements ? "secondary" : "ghost"}
          >
            <Link href={hrefForRoute(locale, PAGE.achievements.route)}>
              <PillHover>
                <Trophy />
              </PillHover>
            </Link>
          </Button>
        </AnimatedTooltip>

        <AnimatedTooltip
          label={translate("nav.timeline")}
          shortcut={shortcutTokens("goTimeline")}
          side="responsive"
        >
          <Button
            aria-current={isTimeline ? "page" : undefined}
            aria-label={translate("nav.timeline")}
            asChild
            className="group relative overflow-hidden"
            size="icon"
            variant={isTimeline ? "secondary" : "ghost"}
          >
            <Link href={hrefForRoute(locale, PAGE.timeline.route)}>
              <PillHover>
                <GalleryVerticalEnd />
              </PillHover>
            </Link>
          </Button>
        </AnimatedTooltip>

        <AnimatedTooltip
          label={translate("nav.environment")}
          shortcut={shortcutTokens("goEnvironment")}
          side="responsive"
        >
          <Button
            aria-current={isEnvironment ? "page" : undefined}
            aria-label={translate("nav.environment")}
            asChild
            className="group relative overflow-hidden"
            size="icon"
            variant={isEnvironment ? "secondary" : "ghost"}
          >
            <Link
              data-nav-link="environment"
              href={hrefForRoute(locale, PAGE.environment.route)}
            >
              <PillHover>
                <Monitor />
              </PillHover>
            </Link>
          </Button>
        </AnimatedTooltip>

        <Divider />

        <AnimatedTooltip
          label={translate("nav.language")}
          shortcut={shortcutTokens("toggleLanguage")}
          side="responsive"
        >
          <Button
            aria-label={translate("nav.language")}
            className="group relative overflow-hidden"
            onClick={() => setLocale(otherLocale)}
            size="icon"
            variant="ghost"
          >
            <PillHover>
              <Languages />
            </PillHover>
            <span className="sr-only">{otherLocale}</span>
          </Button>
        </AnimatedTooltip>

        <AnimatedTooltip
          label={translate("theme.label")}
          shortcut={shortcutTokens("cycleTheme")}
          side="responsive"
        >
          <ThemeToggle>
            {({ CurrentIcon, NextIcon }) => (
              <ThemePillHover CurrentIcon={CurrentIcon} NextIcon={NextIcon} />
            )}
          </ThemeToggle>
        </AnimatedTooltip>

        <AnimatedTooltip
          label={translate("nav.settings")}
          shortcut={shortcutTokens("toggleSettings")}
          side="responsive"
        >
          <Button
            aria-label={translate("nav.settings")}
            className="group relative overflow-hidden"
            onClick={() => setIsSettingsOpen(true)}
            size="icon"
            variant="ghost"
          >
            <PillHover>
              <Settings />
            </PillHover>
          </Button>
        </AnimatedTooltip>
      </nav>
    </header>
  )
}

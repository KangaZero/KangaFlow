// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The <html>/<body> shell shared by both root layouts: app/[lang]/layout (the
// site, so the prerendered <html lang> is the route's locale) and
// app/(redirect)/layout (the bare "/" that bounces to a locale). Fonts and the
// global stylesheet are declared once here.
import {
  DotGothic16,
  Fraunces,
  Geist,
  Noto_Music,
  Shippori_Mincho,
} from "next/font/google"
import localFont from "next/font/local"
import type { ReactNode } from "react"

import "@/app/globals.css"
import { ANIMATIONS_BOOT_SCRIPT } from "@/lib/animations-boot"
import type { Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { ThemeProvider } from "@/providers/theme-provider"

const fontSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
})

// Self-hosted so the build has no runtime dependency on the Google Fonts CDN.
// The variable woff2 (latin, weight axis 100–800) covers every weight we use.
const jetbrainsMono = localFont({
  src: "../assets/fonts/jetbrains-mono-latin.woff2",
  variable: "--font-mono",
  weight: "100 800",
})

// Dot-matrix Japanese heading face (matches the portfolio's --font-heading-ja);
// used by the scrambling header status.
const dotGothic = DotGothic16({
  subsets: ["latin"],
  variable: "--font-heading-ja",
  weight: "400",
})

// Page-header subtitles: a light italic serif against the heavy mono title.
// Fraunces is variable (wght + opsz), so one file covers every size/weight.
const fraunces = Fraunces({
  axes: ["opsz"],
  style: "italic",
  subsets: ["latin"],
  variable: "--font-serif-latin",
})

// Fraunces has no kana/kanji, so the --font-serif stack falls through to this
// mincho for Japanese. Google ships it as unicode-range slices; preload is off
// because next/font has no "japanese" subset to preload.
const shipporiMincho = Shippori_Mincho({
  preload: false,
  variable: "--font-serif-ja",
  weight: "400",
})

// The title screen's live score: clefs, accidentals, dynamics and pedal marks
// (Unicode Musical Symbols). Only that screen draws them, so no preload; the
// unicode-range keeps every other page from fetching it. "block": a moment
// of blank staff beats a row of missing-glyph boxes.
const notoMusic = Noto_Music({
  adjustFontFallback: false,
  display: "block",
  preload: false,
  subsets: ["music"],
  variable: "--font-music",
  weight: "400",
})

export function RootDocument({
  lang,
  children,
}: {
  lang: Locale
  children: ReactNode
}) {
  return (
    <html
      className={cn(
        "antialiased",
        fontSans.variable,
        "font-mono",
        jetbrainsMono.variable,
        dotGothic.variable,
        fraunces.variable,
        shipporiMincho.variable,
        notoMusic.variable
      )}
      lang={lang}
      suppressHydrationWarning
    >
      <head>
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: a build-time constant (lib/animations-boot), no user input; it must be a blocking inline script to run before first paint.
          dangerouslySetInnerHTML={{ __html: ANIMATIONS_BOOT_SCRIPT }}
        />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}

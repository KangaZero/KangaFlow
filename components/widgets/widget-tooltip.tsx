"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Tooltip for environment widgets: the bar's own BarTooltip, so every desktop
// tooltip is one component and follows the skin through one rule
// (skin-kangaflow.css styles [data-env-part="bar-tip"]; the simple skin keeps
// its glass label). The site-wide AnimatedTooltip carries the rebel/ransom
// styling, which the desktop environment deliberately avoids. Same `label` /
// `side` props as before, so widget call sites stay one-line.

import type * as React from "react"

import { BarTooltip } from "@/components/niri/bar-tooltip"
import type { TooltipSide } from "@/lib/niri-bar"

export function WidgetTooltip({
  label,
  side = "top",
  children,
}: {
  label: string
  side?: TooltipSide
  children: React.ReactElement
}): React.JSX.Element {
  return (
    <BarTooltip label={label} side={side}>
      {children}
    </BarTooltip>
  )
}

"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The master volume control. WCAG 1.4.2 (Audio Control): the title waltz
// plays on its own for more than 3 s, so a way to turn every site sound
// down sits first in the corner of every page, independent of the system
// volume. A speaker button (a slab in the site header, an icon in the niri
// bar) opens the volume slab: Mute, a test sound, a jump to Settings → Audio
// and the master slider. It renders only while Sound effects is on (there is
// nothing to adjust otherwise), and its icon pulses each time an effect plays.
// Its tooltip is its neighbours': the dock's AnimatedTooltip in the header
// (end-aligned, the corner leaves no room to centre it), BarTooltip in the bar.
//
// The slab's buttons are the settings menu's LiquidButton option chips (same
// fill-on-hover, press scale and filled pressed state), so the controls feel
// like one family. VolumeSlab and useMasterVolume are shared with the piano.

import "@/components/ui/slab-button.css"
import "@/components/master-volume.css"

import { useReducedMotion } from "motion/react"
import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
} from "react"

import { LiquidButton } from "@/components/animate-ui/components/buttons/liquid"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/animate-ui/components/radix/popover"
import { AudioLinesIcon } from "@/components/animate-ui/icons/audio-lines"
import { SlidersHorizontalIcon } from "@/components/animate-ui/icons/sliders-horizontal"
import { VolumeOffIcon } from "@/components/animate-ui/icons/volume-off"
import { ElasticSlider } from "@/components/ElasticSlider"
import { BAR_ICON_BUTTON } from "@/components/niri/bar-styles"
import { BarTooltip } from "@/components/niri/bar-tooltip"
import { AnimatedTooltip } from "@/components/ui/animated-tooltip"
import { VolumeIcon } from "@/components/volume-icon"
import { WidgetTooltip } from "@/components/widgets/widget-tooltip"
import { isReducedMotion } from "@/lib/isReducedMotion"
import type { TooltipSide } from "@/lib/niri-bar"
import { onSfxPlayed, playSfx } from "@/lib/sfx/play"
import { cn } from "@/lib/utils"
import { useGlobalStates } from "@/providers/global-state-provider"
import { useLocale } from "@/providers/locale-provider"

// How long the test button's bars dance: about the length of the "notify" chime.
const TEST_PLAYING_MS = 650
const PULSE_MS = 450
const OPTION_CHIP = "pm-opt h-7 font-mono text-xs"

/**
 * The master volume and mute, with the one rule every control shares:
 * moving the level up while muted unmutes (like a system mixer).
 */
export function useMasterVolume() {
  const { masterVolume, setMasterVolume, masterMuted, setMasterMuted } =
    useGlobalStates()
  return {
    muted: masterMuted,
    setVolume: (volume: number) => {
      setMasterVolume(volume)
      if (masterMuted && volume > 0) setMasterMuted(false)
    },
    toggleMute: () => setMasterMuted(!masterMuted),
    volume: masterVolume,
  }
}

/** The slab's head (title, Mute, extra actions) above its sliders. */
export function VolumeSlab({
  titleId,
  actions,
  children,
}: {
  titleId: string
  actions?: ReactNode
  children: ReactNode
}) {
  const { translate } = useLocale()
  const { muted, toggleMute } = useMasterVolume()
  return (
    <div className="volume-slab-body">
      <div className="volume-slab-head">
        <p className="volume-slab-title" id={titleId}>
          {translate("mediaPlayer.volume")}
        </p>
        <span className="volume-slab-actions">
          <LiquidButton
            aria-pressed={muted}
            className={cn(OPTION_CHIP, "gap-1.5 px-2.5")}
            defaultPressed={muted}
            onClick={toggleMute}
            size="sm"
            type="button"
          >
            <VolumeOffIcon className="size-3.5" />
            {translate("volume.mute")}
          </LiquidButton>
          {actions}
        </span>
      </div>
      {children}
    </div>
  )
}

/** A captioned slider inside the slab (the caption repeats its name visibly). */
export function VolumeField({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="volume-field">
      <span aria-hidden="true" className="volume-field-label">
        {label}
      </span>
      {children}
    </div>
  )
}

export function MasterVolume({
  variant,
  tooltipSide = "bottom",
  className,
}: {
  variant: "header" | "bar"
  tooltipSide?: TooltipSide
  className?: string
}) {
  const { translate } = useLocale()
  const { soundEffects, animationPref, setSettingsTab, setIsSettingsOpen } =
    useGlobalStates()
  const reduced = isReducedMotion(animationPref, useReducedMotion())
  const { volume, muted, setVolume } = useMasterVolume()
  const [open, setOpen] = useState(false)
  const [testing, setTesting] = useState(false)
  const ring = useRef<HTMLSpanElement>(null)
  const pulse = useRef<Animation | null>(null)
  const titleId = useId()

  // Each scheduled effect sends a ring out of the speaker. Read through an
  // effect event, so changing the motion setting or mute never resubscribes.
  const onPlayed = useEffectEvent(() => {
    if (reduced || muted || !ring.current) return
    pulse.current?.cancel()
    pulse.current = ring.current.animate(
      [
        { opacity: 0.9, scale: 0.6 },
        { opacity: 0, scale: 1.8 },
      ],
      { duration: PULSE_MS, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" }
    )
  })
  useEffect(() => onSfxPlayed(() => onPlayed()), [])

  useEffect(() => {
    if (!testing) return
    const timer = window.setTimeout(() => setTesting(false), TEST_PLAYING_MS)
    return () => window.clearTimeout(timer)
  }, [testing])

  if (!soundEffects) return null

  const label = translate("settings.masterVolume")
  const settingsName = `${translate("settings.menuTitle")} — ${translate("settings.tabs.audio")}`

  const trigger = (
    <PopoverTrigger asChild>
      <button
        aria-label={label}
        className={
          variant === "header" ? "slab-button" : cn(BAR_ICON_BUTTON, className)
        }
        data-env-part={variant === "bar" ? "bar-btn" : undefined}
        type="button"
      >
        <span aria-hidden="true" className="volume-trigger-ring" ref={ring} />
        <span
          className="volume-trigger-icon"
          data-env-part={variant === "bar" ? "bar-icon" : undefined}
        >
          <VolumeIcon
            className={variant === "header" ? "size-[18px]" : "size-3.5"}
            muted={muted}
            volume={volume}
          />
        </span>
      </button>
    </PopoverTrigger>
  )

  return (
    <Popover onOpenChange={setOpen} open={open}>
      {variant === "bar" ? (
        <BarTooltip label={label} side={tooltipSide}>
          {trigger}
        </BarTooltip>
      ) : (
        // `className` places the control in the header, so it goes on the
        // tooltip's wrapper (the header's flex item), not the button.
        <AnimatedTooltip
          align="end"
          className={className}
          disabled={open}
          label={label}
          side="bottom"
        >
          {trigger}
        </AnimatedTooltip>
      )}
      <PopoverContent
        align="end"
        aria-labelledby={titleId}
        className="volume-slab"
        sideOffset={10}
      >
        <VolumeSlab
          actions={
            <>
              <WidgetTooltip label={translate("volume.test")}>
                <LiquidButton
                  aria-label={translate("volume.test")}
                  className={cn(OPTION_CHIP, "w-7 px-0")}
                  onClick={() => {
                    playSfx("notify")
                    setTesting(true)
                  }}
                  size="sm"
                  type="button"
                >
                  <AudioLinesIcon
                    animate={testing}
                    animateOnHover
                    className="size-3.5"
                  />
                </LiquidButton>
              </WidgetTooltip>
              <WidgetTooltip label={settingsName}>
                <LiquidButton
                  aria-label={settingsName}
                  className={cn(OPTION_CHIP, "w-7 px-0")}
                  onClick={() => {
                    setOpen(false)
                    setSettingsTab("audio")
                    setIsSettingsOpen(true)
                  }}
                  size="sm"
                  type="button"
                >
                  <SlidersHorizontalIcon animateOnHover className="size-3.5" />
                </LiquidButton>
              </WidgetTooltip>
            </>
          }
          titleId={titleId}
        >
          <ElasticSlider label={label} setValue={setVolume} value={volume} />
        </VolumeSlab>
      </PopoverContent>
    </Popover>
  )
}

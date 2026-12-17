"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The speaker that shows a level: crossed out, one wave or two (lib/volume
// volumeIcon), swapping with a small scale/fade. animate-ui icons, so each
// one wiggles on hover. Shared by the media player, the bar's mini-pill, the
// master volume and the piano.

import { AnimatePresence, motion } from "motion/react"

import { Volume1Icon } from "@/components/animate-ui/icons/volume-1"
import { Volume2Icon } from "@/components/animate-ui/icons/volume-2"
import { VolumeOffIcon } from "@/components/animate-ui/icons/volume-off"
import { TWEEN_FAST } from "@/lib/motion"
import { type VolumeIcon as VolumeIconKind, volumeIcon } from "@/lib/volume"

const ICONS = {
  high: Volume2Icon,
  low: Volume1Icon,
  off: VolumeOffIcon,
} as const satisfies Record<VolumeIconKind, unknown>

export function VolumeIcon({
  volume,
  muted = false,
  className = "size-4",
}: {
  volume: number
  muted?: boolean
  className?: string
}) {
  const kind = volumeIcon(volume, muted)
  const Icon = ICONS[kind]
  return (
    <AnimatePresence initial={false} mode="wait">
      <motion.span
        animate={{ opacity: 1, scale: 1 }}
        className="flex"
        exit={{ opacity: 0.5, scale: 0.6 }}
        initial={{ opacity: 0.5, scale: 0.6 }}
        key={kind}
        transition={TWEEN_FAST}
      >
        <Icon animateOnHover className={className} />
      </motion.span>
    </AnimatePresence>
  )
}

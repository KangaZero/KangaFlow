"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Inline track list rendered inside the media player's accordion (it used to
// be a separate draggable window).

import { Heart } from "lucide-react"
import { LayoutGroup, motion } from "motion/react"
import type * as React from "react"
import { memo } from "react"
import { formatSecondsToMMSS, PLAYLIST } from "@/components/widgets/tracks"
import { SPRING_PILL, SPRING_REORDER } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { useLocale } from "@/providers/locale-provider"

type TrackListProps = {
  currentIndex: number
  favoritedIndices: readonly number[]
  restIndices: readonly number[]
  onSelect: (index: number) => void
  onToggleFavorite: (index: number) => void
}

type TrackRowProps = {
  index: number
  /** Position in the whole list, for the entrance stagger. */
  row: number
  isActive: boolean
  isFavorite: boolean
  onSelect: (index: number) => void
  onToggleFavorite: (index: number) => void
}

// Rows cascade in when the accordion opens.
const ROW_STAGGER_S = 0.035

const GROUP_LABEL_CLASS =
  "text-muted-foreground px-2.5 py-1 text-[10px] font-medium tracking-wide uppercase"

function TrackRow({
  index,
  row,
  isActive,
  isFavorite,
  onSelect,
  onToggleFavorite,
}: TrackRowProps): React.JSX.Element {
  const { translate } = useLocale()
  const track = PLAYLIST[index] ?? PLAYLIST[0]
  const trackId = `track-${index}`

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "group text-foreground relative flex items-center rounded-lg",
        !isActive && "hover:bg-muted/60"
      )}
      data-active={isActive}
      data-env-part="track-row"
      initial={{ opacity: 0, y: -6 }}
      layout
      layoutId={trackId}
      transition={{
        ...SPRING_REORDER,
        // Stagger only the entrance; reorders stay immediate.
        opacity: { delay: ROW_STAGGER_S * row, duration: 0.2 },
        y: { ...SPRING_REORDER, delay: ROW_STAGGER_S * row },
      }}
    >
      {isActive ? (
        <motion.span
          className="bg-primary/15 ring-primary/30 absolute inset-0 rounded-lg ring-1"
          data-env-part="track-active"
          layoutId="track-list-active"
          transition={SPRING_PILL}
        />
      ) : null}
      {/* min-w-0 + flex-1 down the chain: a flex item's min width defaults
          to its content, so without them the text column shrink-wraps and
          `truncate` never gets a width to cut against. */}
      <button
        className="relative flex min-w-0 flex-1 flex-col px-2.5 py-2 text-left"
        onClick={() => onSelect(index)}
        type="button"
      >
        <span className="flex w-full items-baseline gap-3">
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {track.title}
          </span>
          <span
            className={cn(
              "shrink-0 font-mono text-[10px] tabular-nums",
              isActive ? "text-primary-ink" : "text-muted-foreground"
            )}
          >
            {formatSecondsToMMSS(track.duration)}
          </span>
        </span>
        <span className="text-muted-foreground w-full truncate text-xs">
          {track.composer}
        </span>
        {track.artist === undefined ? null : (
          <span className="text-muted-foreground w-full truncate text-xs">
            {track.artist}
          </span>
        )}
      </button>
      <button
        aria-label={translate(
          isFavorite ? "mediaPlayer.unfavorite" : "mediaPlayer.favorite"
        )}
        aria-pressed={isFavorite}
        className={cn(
          "relative mr-1 flex size-7 shrink-0 items-center justify-center rounded-lg transition-opacity",
          isActive
            ? "text-primary-ink hover:text-foreground"
            : "text-muted-foreground hover:text-foreground",
          !isFavorite &&
            "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        )}
        onClick={(event) => {
          event.stopPropagation()
          onToggleFavorite(index)
        }}
        type="button"
      >
        <Heart className={cn("size-3.5", isFavorite && "fill-current")} />
      </button>
    </motion.div>
  )
}

export const TrackList = memo(function TrackList({
  currentIndex,
  favoritedIndices,
  onSelect,
  onToggleFavorite,
  restIndices,
}: TrackListProps): React.JSX.Element {
  const { translate } = useLocale()
  const hasFavorites = favoritedIndices.length > 0

  const renderRow = (index: number, row: number, isFavorite: boolean) => (
    <TrackRow
      index={index}
      isActive={currentIndex === index}
      isFavorite={isFavorite}
      key={`track-${index}`}
      onSelect={onSelect}
      onToggleFavorite={onToggleFavorite}
      row={row}
    />
  )

  return (
    <div className="no-scrollbar p-1.5">
      <LayoutGroup>
        {hasFavorites ? (
          <div>
            <p className={GROUP_LABEL_CLASS} data-env-part="group">
              {translate("mediaPlayer.favorites")}
            </p>
            {favoritedIndices.map((index, row) => renderRow(index, row, true))}
          </div>
        ) : null}
        {restIndices.length > 0 ? (
          <div
            className={cn(
              hasFavorites && "border-border/40 mt-1 border-t pt-1"
            )}
          >
            {hasFavorites ? (
              <p className={GROUP_LABEL_CLASS} data-env-part="group">
                {translate("mediaPlayer.allTracks")}
              </p>
            ) : null}
            {restIndices.map((index, n) =>
              renderRow(index, favoritedIndices.length + n, false)
            )}
          </div>
        ) : null}
      </LayoutGroup>
    </div>
  )
})

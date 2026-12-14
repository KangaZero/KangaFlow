"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.

import {
  type KeyboardEvent as ReactKeyboardEvent,
  startTransition,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  ViewTransition,
} from "react"

import { AchievementArt } from "@/components/achievement-art"
import { AchievementCollectionCard } from "@/components/achievement-collection-card"
import { useAchievementCollection } from "@/components/achievement-collection-context"
import { AchievementDetails } from "@/components/achievement-details"
import {
  playSilhouetteReveal,
  type SilhouetteLayers,
} from "@/components/achievement-reveal-sequence"
import { getAchievementLabels } from "@/lib/achievement-labels"
import { needsReveal } from "@/lib/achievement-reveal"
import {
  type Achievement,
  type AchievementId,
  rarityColorVar,
  setNumberLabel,
} from "@/lib/achievements"
import { interpolate } from "@/lib/i18n"
import { useLocale } from "@/providers/locale-provider"

type TileState = "locked" | "new" | "revealing" | "owned"

/**
 * One index tile. A fresh unlock reveals right here (not only from the
 * showcase card): a click selects it AND plays the silhouette reveal on the
 * tile, after which the unlock is marked revealed, so the showcase card
 * flips face up with it.
 */
function CodexTile({
  achievement,
  current,
  onSelect,
}: {
  achievement: Achievement
  current: boolean
  onSelect: (id: AchievementId) => void
}) {
  const { translate } = useLocale()
  const { fx, reduced, revealed, markRevealed, visible } =
    useAchievementCollection()
  const tileRef = useRef<HTMLButtonElement>(null)
  const raysRef = useRef<HTMLSpanElement>(null)
  const [revealing, setRevealing] = useState(false)
  const { def, title, hidden, rarityLabel } = getAchievementLabels(
    achievement,
    translate
  )
  const fresh = needsReveal(achievement, revealed)
  const state: TileState = !achievement.isUnlocked
    ? "locked"
    : revealing
      ? "revealing"
      : fresh
        ? "new"
        : "owned"

  // Effect Events read the latest props without re-running the effect, so a
  // parent re-render mid-reveal (selection is a Transition) cannot cancel it.
  const play = useEffectEvent((layers: SilhouetteLayers) =>
    playSilhouetteReveal(layers, def.rarity, fx)
  )
  const commit = useEffectEvent(() => {
    markRevealed(achievement)
    setRevealing(false)
  })

  // Runs once the "revealing" render has put the art and rays in the DOM.
  // Unmounting mid-reveal cancels the animations and still marks it
  // revealed: the visitor did ask for it.
  useEffect(() => {
    if (!revealing) return
    const tile = tileRef.current
    const art = tile?.querySelector(".ach-art")
    const rays = raysRef.current
    let done = false
    const finish = () => {
      if (done) return
      done = true
      commit()
    }
    if (!(tile && art && rays)) {
      finish()
      return
    }
    play({ art, rays, tile })
      .catch(() => undefined) // a cancelled animation rejects `.finished`
      .finally(finish)
    return () => {
      for (const animation of tile.getAnimations({ subtree: true }))
        animation.cancel()
      finish()
    }
  }, [revealing])

  function onClick() {
    onSelect(achievement.id)
    if (state !== "new") return
    if (reduced) markRevealed(achievement)
    else setRevealing(true)
  }

  const name =
    state === "new"
      ? interpolate(translate("achievements.collection.reveal"), {
          rarity: rarityLabel,
        })
      : state === "owned" || !hidden
        ? title
        : translate("achievements.hidden")

  return (
    <ViewTransition>
      <li
        className="acl-deal"
        data-dimmed={visible.has(achievement.id) ? undefined : ""}
      >
        <button
          aria-busy={revealing || undefined}
          aria-current={current || undefined}
          aria-label={`${setNumberLabel(achievement.id)} ${name}`}
          className="acl-tile"
          data-codex-id={achievement.id}
          data-state={state}
          onClick={onClick}
          ref={tileRef}
          style={{ "--rc": rarityColorVar(def.rarity) }}
          tabIndex={current ? 0 : -1}
          type="button"
        >
          {state === "revealing" ? (
            <span aria-hidden className="acl-tile-rays" ref={raysRef} />
          ) : null}
          {state === "owned" || state === "revealing" ? (
            <AchievementArt id={achievement.id} />
          ) : state === "new" ? (
            <span className="acl-tile-new">
              {translate("achievements.slab.new")}
            </span>
          ) : null}
          <span className="acl-tile-no">{setNumberLabel(achievement.id)}</span>
        </button>
      </li>
    </ViewTransition>
  )
}

const STEP: Readonly<Record<string, -1 | 1>> = {
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
}

/**
 * Layout C: a numbered index of mini tiles beside one showcase card and its
 * details. Arrow keys walk the index (roving tabindex); changing selection is
 * a Transition, so the showcase card animates in.
 */
export function AchievementCodex({
  achievements,
}: {
  achievements: readonly Achievement[]
}) {
  const [selectedId, setSelectedId] = useState<AchievementId | null>(null)
  const indexRef = useRef<HTMLOListElement>(null)
  const selected =
    achievements.find((achievement) => achievement.id === selectedId) ??
    achievements[0]
  if (!selected) return null

  function select(id: AchievementId, focus = false) {
    startTransition(() => setSelectedId(id))
    if (focus)
      requestAnimationFrame(() =>
        indexRef.current
          ?.querySelector<HTMLElement>(`[data-codex-id="${id}"]`)
          ?.focus()
      )
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLOListElement>) {
    const step = STEP[event.key]
    if (step === undefined || !selected) return
    event.preventDefault()
    const from = achievements.indexOf(selected)
    const next =
      achievements[(from + step + achievements.length) % achievements.length]
    if (next) select(next.id, true)
  }

  return (
    <div className="acl-codex">
      <ol className="acl-index" onKeyDown={onKeyDown} ref={indexRef}>
        {achievements.map((achievement) => (
          <CodexTile
            achievement={achievement}
            current={achievement.id === selected.id}
            key={achievement.id}
            onSelect={select}
          />
        ))}
      </ol>
      <div className="acl-showcase">
        <ViewTransition
          default="none"
          enter="acl-swap-in"
          exit="acl-swap-out"
          key={selected.id}
        >
          <div className="acl-stage">
            <AchievementCollectionCard achievement={selected} />
          </div>
        </ViewTransition>
        <AchievementDetails achievement={selected} />
      </div>
    </div>
  )
}

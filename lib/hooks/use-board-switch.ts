// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The board the keyboard SHOWS lags the board setting by one exit animation:
// when the setting changes (capsule select or Settings, one path for both),
// the old halves play their exit, then the new board renders and its halves
// land (lib/keyboards/board-switch). Plain awaited Web Animations on the
// existing slabs, which stay keyed by half, so drag offsets and focus survive.
// Web Animations sit above CSS animations, so the skin's mount wipe on
// `.osk-slab` is neither replaced nor replayed.
//
// The latest setting wins: switching on mid-exit keeps the running exit,
// switching back reverses it so the same board slides home.

import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react"
import { flushSync } from "react-dom"

import {
  BOARD_SWITCH,
  boardSwitchStep,
  type SwitchStage,
} from "@/lib/keyboards/board-switch"
import { type BoardId, HALVES } from "@/lib/keyboards/shared"

type Options = {
  /** The setting: the board the user picked. */
  boardId: BoardId
  isOpen: boolean
  reduce: boolean
  /** Contains the halves, each an element with `data-half="L" | "R"`. */
  rootRef: RefObject<HTMLElement | null>
}

/** Returns the board to render (the setting, once its exit has played). */
export function useBoardSwitch({
  boardId,
  isOpen,
  reduce,
  rootRef,
}: Options): BoardId {
  const [shownId, setShownId] = useState(boardId)
  // The old halves' exits, while they run or hold the halves hidden.
  const exits = useRef<Animation[]>([])

  const animateHalves = useEffectEvent((stage: SwitchStage): Animation[] => {
    const root = rootRef.current
    if (root === null) return []
    const enterEasing =
      getComputedStyle(root).getPropertyValue("--ease-slam").trim() ||
      "ease-out"
    return HALVES.flatMap((half) => {
      const slab = root.querySelector<HTMLElement>(`[data-half="${half}"]`)
      if (slab === null) return []
      const { keyframes, options } = boardSwitchStep(stage, half, {
        enterEasing,
        reduced: reduce,
      })
      return [slab.animate(keyframes, options)]
    })
  })

  useEffect(() => {
    if (boardId === shownId) {
      // Switched back mid-exit: the same board slides home.
      const pending = exits.current
      if (pending.length === 0) return
      for (const animation of pending)
        if (animation.playbackRate > 0) animation.reverse()
      let current = true
      void Promise.allSettled(pending.map((a) => a.finished)).then(() => {
        if (!current) return
        for (const animation of pending) animation.cancel()
        exits.current = []
      })
      return () => {
        current = false
      }
    }

    if (!isOpen) {
      // Nothing on screen to move: the reopened keyboard shows the setting.
      for (const animation of exits.current) animation.cancel()
      exits.current = []
      setShownId(boardId)
      return
    }

    if (exits.current.length === 0) exits.current = animateHalves("exit")
    // A reversed exit (switched back, then on again) plays forward again.
    for (const animation of exits.current)
      if (animation.playbackRate < 0) animation.reverse()

    let current = true
    let failsafe = 0
    void Promise.race([
      Promise.allSettled(exits.current.map((a) => a.finished)),
      new Promise((resolve) => {
        failsafe = window.setTimeout(resolve, BOARD_SWITCH.failsafeMs)
      }),
    ]).then(() => {
      if (!current) return
      const pending = exits.current
      // Cleared first: the re-run this commit triggers sees no exit to undo.
      exits.current = []
      // Commit the new board synchronously, then start its landing before
      // the browser paints, so it never flashes in at full opacity.
      flushSync(() => setShownId(boardId))
      animateHalves("enter")
      for (const animation of pending) animation.cancel()
    })
    return () => {
      current = false
      window.clearTimeout(failsafe)
    }
  }, [boardId, shownId, isOpen])

  return shownId
}

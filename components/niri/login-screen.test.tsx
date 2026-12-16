// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.

import { act, type ReactNode, type Ref, useImperativeHandle } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { FlameWrapInstance } from "@/components/canvasui/FlameWrap"
import type { LoginGreetingHandle } from "@/components/niri/login-greeting"
import { LoginScreen } from "@/components/niri/login-screen"
import type { AnimationPref } from "@/lib/globalStates"

;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

// Read at call time: a test picks full ("on") or reduced ("off") motion.
const site = vi.hoisted(() => ({ animationPref: "on" as AnimationPref }))

// The hand-over as it happened, in order: each lock-layer fade and each
// greeting play, tagged with whether a FlameWrap was still in the DOM.
type Step = `${"fade" | "play"}:${"flames" | "clear"}`
const run = vi.hoisted(() => ({
  FLAME: "data-test-flame",
  finish: (): void => {},
  skip: (): void => {},
  steps: [] as Step[],
}))
const sfx = vi.hoisted(() => ({ play: vi.fn() }))

function record(kind: "fade" | "play"): void {
  const lit = document.querySelector(`[${run.FLAME}]`) !== null
  run.steps.push(`${kind}:${lit ? "flames" : "clear"}`)
}

// jsdom has no WebGL to run the real FlameWrap: a marked div stands in.
vi.mock("@/components/canvasui/FlameWrap", () => ({
  FlameWrap: ({
    children,
    ref,
  }: {
    children: ReactNode
    ref?: Ref<FlameWrapInstance>
  }) => {
    useImperativeHandle(ref, () => ({
      destroy: () => {},
      resize: () => {},
      setOptions: () => {},
    }))
    return <div {...{ [run.FLAME]: "" }}>{children}</div>
  },
}))
vi.mock("@/components/niri/login-greeting", () => ({
  LoginGreeting: ({ ref }: { ref?: Ref<LoginGreetingHandle> }) => {
    useImperativeHandle(ref, () => ({
      play: () => {
        record("play")
        return new Promise<void>((resolve) => {
          run.finish = resolve
        })
      },
      skip: () => run.skip(),
    }))
    return null
  },
}))
vi.mock("@/components/niri/wallpaper-background", () => ({
  WallpaperBackground: () => null,
}))
// `animate` is only the lock layer's fade here (jsdom has no WAAPI): logged
// and resolved at once. The rest of motion is real.
vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("motion/react")>()),
  animate: () => {
    record("fade")
    return Promise.resolve()
  },
  useReducedMotion: () => false,
}))
vi.mock("@/providers/global-state-provider", async () => {
  const { DEFAULT_ENV_SETTINGS } = await import("@/components/niri/settings")
  return {
    useGlobalStates: () => ({
      animationPref: site.animationPref,
      envSettings: DEFAULT_ENV_SETTINGS,
    }),
  }
})
vi.mock("@/providers/locale-provider", () => ({
  useLocale: () => ({ locale: "en", translate: (key: string) => key }),
}))
vi.mock("next-themes", () => ({ useTheme: () => ({ resolvedTheme: "dark" }) }))
vi.mock("@/lib/sfx/play", () => ({ playSfx: sfx.play }))

let container: HTMLDivElement
let root: Root
const onBurnComplete = vi.fn()

function render(): void {
  act(() => {
    root.render(<LoginScreen onBurnComplete={onBurnComplete} />)
  })
}

/** Ctrl+Alt+Q: the "force entry" shortcut, straight from the lock screen. */
function forceEntry(): void {
  act(() => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", { altKey: true, ctrlKey: true, key: "q" })
    )
  })
}

/** Advances the burn's rAF clock, then lets the awaited fade settle. */
async function advance(ms: number): Promise<void> {
  act(() => vi.advanceTimersByTime(ms))
  await act(async () => {})
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"],
  })
  site.animationPref = "on"
  run.steps = []
  run.skip = vi.fn()
  sfx.play.mockClear()
  onBurnComplete.mockClear()
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.useRealTimers()
})

describe("LoginScreen hand-over", () => {
  it("fades the lock layer after the whole burn, then greets with no flame left", async () => {
    render()
    forceEntry()
    // Past the old 60% mark (1440ms of BURN_MS 2400): still burning, so
    // nothing may have faded or started over it.
    await advance(1500)
    expect(run.steps).toEqual([])

    await advance(1000)
    expect(run.steps).toEqual(["fade:flames", "play:clear"])
    expect(onBurnComplete).not.toHaveBeenCalled()

    run.finish()
    await advance(0)
    expect(onBurnComplete).toHaveBeenCalledOnce()
  })

  it("fades the lock screen out before the greeting with reduced motion", async () => {
    site.animationPref = "off"
    render()
    forceEntry()
    await advance(0)
    expect(run.steps).toEqual(["fade:flames", "play:clear"])

    run.finish()
    await advance(0)
    expect(onBurnComplete).toHaveBeenCalledOnce()
  })

  it("skips on a key during the greeting and never restarts the burn", async () => {
    render()
    forceEntry()
    await advance(2500)

    forceEntry()
    await advance(2500)
    expect(sfx.play.mock.calls).toEqual([["unlock-burn"]])
    expect(run.skip).toHaveBeenCalledOnce()
    expect(run.steps).toEqual(["fade:flames", "play:clear"])
  })
})

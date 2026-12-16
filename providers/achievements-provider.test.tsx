// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.

import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  type AchievementId,
  applyUnlock,
  createInitialAchievements,
} from "@/lib/achievements"
import {
  AchievementsProvider,
  useAchievements,
} from "@/providers/achievements-provider"

;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

// Read at call time, so a test can end the intro or switch the theme
// between renders. `theme` is undefined until next-themes resolves it.
const site = vi.hoisted(() => ({
  introComplete: false,
  theme: "dark" as string | undefined,
}))
vi.mock("@/providers/global-state-provider", () => ({
  useGlobalStates: () => ({ isIntroComplete: site.introComplete }),
}))
vi.mock("next-themes", () => ({ useTheme: () => ({ theme: site.theme }) }))

// The persisted key is a contract with returning visitors: renaming it loses
// their progress, so the test pins the literal.
const STORAGE_KEY = "kangaflow.achievements"
const AT = "2026-01-01T00:00:00.000Z"

let latest: ReturnType<typeof useAchievements> | null = null
function Probe() {
  latest = useAchievements()
  return null
}

let container: HTMLDivElement
let root: Root

function render(): void {
  act(() => {
    root.render(
      <AchievementsProvider>
        <Probe />
      </AchievementsProvider>
    )
  })
}

const unlocked = (id: AchievementId): boolean =>
  latest?.achievements.some((a) => a.id === id && a.isUnlocked) ?? false

beforeEach(() => {
  localStorage.clear()
  latest = null
  site.introComplete = false
  site.theme = "dark"
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe("AchievementsProvider: New Beginnings", () => {
  it("keeps a returning visitor's progress when the intro is already over", () => {
    // A deep link (any page but home) starts with the intro complete, in the
    // same effect pass that loads storage.
    const stored = applyUnlock(
      applyUnlock(createInitialAchievements(), "new-beginnings", AT),
      "eos",
      AT
    )
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
    site.introComplete = true
    render()

    expect(unlocked("eos")).toBe(true)
    expect(latest?.currentUnlocked).toBeNull()
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")
    expect(saved).toEqual(stored)
  })

  it("waits for the intro to end before unlocking", () => {
    render()
    expect(unlocked("new-beginnings")).toBe(false)

    site.introComplete = true
    render()
    expect(unlocked("new-beginnings")).toBe(true)
    expect(latest?.currentUnlocked?.id).toBe("new-beginnings")
  })
})

describe("AchievementsProvider: Eos", () => {
  it("ignores the theme's first resolve", () => {
    site.introComplete = true
    site.theme = undefined
    render()
    site.theme = "dark"
    render()
    expect(unlocked("eos")).toBe(false)
  })

  it("skips a switch made during the intro, and counts one after it", () => {
    render()
    site.theme = "light"
    render()
    expect(unlocked("eos")).toBe(false)

    // The intro ends: the earlier switch stays skipped...
    site.introComplete = true
    render()
    expect(unlocked("eos")).toBe(false)

    // ...and the next one counts.
    site.theme = "terminal"
    render()
    expect(unlocked("eos")).toBe(true)
  })
})

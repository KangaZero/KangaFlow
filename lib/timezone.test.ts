// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { afterEach, describe, expect, it, vi } from "vitest"

import { getVisitorTimeZone } from "@/lib/timezone"

function stubResolvedZone(timeZone: string): void {
  const real = new Intl.DateTimeFormat().resolvedOptions()
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
    ...real,
    timeZone,
  })
}

describe("timezone", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("reports the visitor's zone as-is", () => {
    stubResolvedZone("Europe/London")
    expect(getVisitorTimeZone()).toBe("Europe/London")
  })

  it("has no default when the engine cannot resolve a zone", () => {
    stubResolvedZone("")
    expect(getVisitorTimeZone()).toBeUndefined()
  })
})

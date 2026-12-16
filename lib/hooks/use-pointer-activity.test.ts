// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
import { describe, expect, it } from "vitest"

import { scrollDirectionOf } from "@/lib/hooks/use-pointer-activity"

describe("scrollDirectionOf", () => {
  it("reads the sign of the vertical delta (positive = down)", () => {
    expect(scrollDirectionOf(0, 120)).toBe("down")
    expect(scrollDirectionOf(0, -3)).toBe("up")
  })

  it("lets the dominant axis win", () => {
    expect(scrollDirectionOf(-40, 6)).toBe("left")
    expect(scrollDirectionOf(40, -6)).toBe("right")
    expect(scrollDirectionOf(6, -40)).toBe("up")
  })

  it("breaks ties (and a zero delta) towards vertical", () => {
    expect(scrollDirectionOf(10, 10)).toBe("down")
    expect(scrollDirectionOf(-10, -10)).toBe("up")
    expect(scrollDirectionOf(0, 0)).toBe("down")
  })
})

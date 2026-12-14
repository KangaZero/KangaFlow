// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The oneko sprite sheet as data: the 8x4 grid of tiles and which cells make up
// each pose. Split from lib/oneko so a cat that only needs poses (the
// environment nudge) does not pull in the roaming Oneko class.
//
// Each cell is a [col, row] pair as NEGATIVE multiples of the tile size,
// matching CSS background-position (which shifts the image up/left to reveal a
// tile). Multi-frame animations cycle through their cell array.
import onekoSrc from "@/assets/oneko/default.png"

/** URL of the sprite sheet (8x4 tiles). */
export const ONEKO_SPRITE_SHEET: string = onekoSrc.src
/** Tiles per row and per column of the sheet. */
export const ONEKO_SHEET_GRID = { columns: 8, rows: 4 } as const

export type Direction = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW"

export type IdleAnimation =
  | "sleeping"
  | "scratchSelf"
  | "scratchWallN"
  | "scratchWallE"
  | "scratchWallS"
  | "scratchWallW"

export type SpriteName = Direction | IdleAnimation | "idle" | "alert" | "tired"

export type SpriteCell = readonly [col: number, row: number]

export const SPRITE_SETS: Record<SpriteName, readonly SpriteCell[]> = {
  alert: [[-7, -3]],
  E: [
    [-3, 0],
    [-3, -1],
  ],
  idle: [[-3, -3]],
  N: [
    [-1, -2],
    [-1, -3],
  ],
  NE: [
    [0, -2],
    [0, -3],
  ],
  NW: [
    [-1, 0],
    [-1, -1],
  ],
  S: [
    [-6, -3],
    [-7, -2],
  ],
  SE: [
    [-5, -1],
    [-5, -2],
  ],
  SW: [
    [-5, -3],
    [-6, -1],
  ],
  scratchSelf: [
    [-5, 0],
    [-6, 0],
    [-7, 0],
  ],
  scratchWallE: [
    [-2, -2],
    [-2, -3],
  ],
  scratchWallN: [
    [0, 0],
    [0, -1],
  ],
  scratchWallS: [
    [-7, -1],
    [-6, -2],
  ],
  scratchWallW: [
    [-4, 0],
    [-4, -1],
  ],
  sleeping: [
    [-2, 0],
    [-2, -1],
  ],
  tired: [[-3, -2]],
  W: [
    [-4, -2],
    [-4, -3],
  ],
}

/** The cell for frame `frame` of a pose; multi-frame poses loop. */
export function spriteCell(name: SpriteName, frame: number): SpriteCell {
  const cells = SPRITE_SETS[name]
  return cells[frame % cells.length] ?? SPRITE_SETS.idle[0] ?? [0, 0]
}

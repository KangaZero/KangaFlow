// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Corne v4 (crkbd) × Colemak Mod-DH: the owner's real Vial keymap (layers,
// tap dances, thumbs, extension keys), the key geometry and the QWERTY
// position map, as one BoardData. Pure data + pure lookups (no React/DOM).
//
// Hand-encoded from the owner's Vial export (`cole.vil`, vial_protocol 6).
// Vial stores `layout[layer]` as 8 rows × 7 cols: rows 0–3 = left half
// (col 0 = outer pinky … col 5 = inner, col 6 = v4 extension key), rows 4–7 =
// right half mirrored (col 0 = outer pinky … col 5 = inner, col 6 = extension).
// Thumb rows 3 / 7 use cols 3–5, col 5 being the inner (big) thumb. The tables
// below are written in SCREEN order instead: left half outer→inner, right half
// inner→outer, so each row reads left-to-right as it appears on the board.
//
// Vial layers 0–3 map to base / lower / raise / adjust. Layer 4 (a QWERTY
// layer with TG(0)) is not reachable from layer 0 in this keymap and layer 5
// is all KC_TRNS, so neither is shown. KC_TRNS cells are written out as the
// key they fall through to (only the held layer thumbs use it).

import {
  type Binding,
  type BoardData,
  type BoardKey,
  HALVES,
  type Half,
  type HoldTap,
  type LayerId,
  type LayerKey,
  NONE,
} from "@/lib/keyboards/shared"

// ── Layers ──────────────────────────────────────────────────────────────────

export const CORNE_LAYERS = ["base", "lower", "raise", "adjust"] as const
type CorneLayer = (typeof CORNE_LAYERS)[number]

function isCorneLayer(layer: LayerId): layer is CorneLayer {
  return (CORNE_LAYERS as readonly LayerId[]).includes(layer)
}

// Vial tri-layer: Lower + Raise (held or locked, in any mix) = Adjust, and
// MO(3) = Adjust directly.
export function resolveCorneLayer(
  held: readonly LayerKey[],
  locked: LayerId | null
): LayerId {
  if (held.includes("adjust") || locked === "adjust") return "adjust"
  const lower = held.includes("lower") || locked === "lower"
  const raise = held.includes("raise") || locked === "raise"
  if (lower && raise) return "adjust"
  if (lower) return "lower"
  if (raise) return "raise"
  return "base"
}

// Every tap dance in the keymap uses a 200 ms term (also QMK setting 7).
// Vial tap_dance entries are [on_tap, on_hold, on_double_tap, on_tap_hold,
// term]. Only tap and hold are modelled: TD0's tap-hold is macro M0
// (Ctrl+Alt+Tab, an OS window switcher) and TD1's tap-hold repeats Space; no
// entry uses double tap except TD3. TD3 is LShift on tap / hold / double tap
// (RGUI on tap-hold), so it is encoded as a plain Shift.
const TD = {
  q: { hold: "Esc", tap: "q" }, // TD(0)
  semicolon: { hold: "Bksp", tap: ";" }, // TD(2)
  slash: { hold: "Enter", tap: "/" }, // TD(4)
  space: { hold: "Ctrl", tap: "Space" }, // TD(1)
} as const satisfies Record<string, HoldTap>

type Row6 = readonly [Binding, Binding, Binding, Binding, Binding, Binding]
type HalfRows = readonly [Row6, Row6, Row6]
type Thumbs = readonly [Binding, Binding, Binding]
// Extension keys, top row first.
type Ext = readonly [Binding, Binding]
type LayerDef = {
  L: HalfRows
  R: HalfRows
  // L outer→inner, R inner→outer (screen order, like the rows).
  thumbs: Record<Half, Thumbs>
  ext: Record<Half, Ext>
}

// All four v4 extension keys are KC_NO on layers 0–3.
const EXT_UNBOUND = {
  L: [NONE, NONE],
  R: [NONE, NONE],
} as const satisfies Record<Half, Ext>

const LAYERS = {
  // Vial layer 3 — mouse keys, media, arrows, browser navigation.
  adjust: {
    ext: EXT_UNBOUND,
    L: [
      [NONE, "RgbTog", "MsUp", "Mute", "VolDown", "VolUp"],
      ["Gui", "MsLeft", "MsDown", "MsRight", "WhLeft", "WhRight"],
      [NONE, "PrtSc", "WBack", "WFwd", "WhUp", "WhDown"],
    ],
    R: [
      ["Enter", "Btn1", "Up", "Btn2", "Bksp", NONE],
      ["Btn3", "Left", "Down", "Right", "Gui", NONE],
      ["Prev", "Stop", "Play", "Next", NONE, NONE],
    ],
    thumbs: {
      L: ["Alt", "Lower", TD.space],
      R: ["Adjust", "Raise", "Shift"],
    },
  },
  // Vial layer 0 — Colemak Mod-DH.
  base: {
    ext: EXT_UNBOUND,
    L: [
      ["Esc", TD.q, "w", "f", "p", "b"],
      ["Gui", "a", "r", "s", "t", "g"],
      ["Ctrl", "z", "x", "c", "d", "v"],
    ],
    R: [
      ["j", "l", "u", "y", TD.semicolon, NONE],
      ["m", "n", "e", "i", "o", NONE],
      ["k", "h", ",", ".", TD.slash, NONE],
    ],
    thumbs: {
      L: ["Alt", "Lower", TD.space],
      R: ["Adjust", "Raise", "Shift"],
    },
  },
  // Vial layer 1 — numbers and function keys.
  lower: {
    ext: EXT_UNBOUND,
    L: [
      ["Esc", "1", "2", "3", "4", "5"],
      ["Gui", "6", "7", "8", "9", "0"],
      [NONE, "F1", "F2", "F3", "F4", "F5"],
    ],
    R: [
      ["6", "7", "8", "9", "0", NONE],
      ["F11", "F12", NONE, "PgUp", "PgDn", NONE],
      ["F6", "F7", "F8", "F9", "F10", NONE],
    ],
    thumbs: {
      L: ["Alt", "Lower", TD.space],
      R: ["Adjust", "Raise", "Shift"],
    },
  },
  // Vial layer 2 — symbols.
  raise: {
    ext: EXT_UNBOUND,
    L: [
      ["Esc", "!", "@", "#", "$", "%"],
      ["Gui", "Tab", NONE, NONE, "'", "`"],
      [NONE, "Caps", NONE, NONE, '"', "~"],
    ],
    R: [
      ["^", "&", "*", "(", ")", NONE],
      ["-", "=", "[", "]", "\\", NONE],
      ["_", "+", "{", "}", "|", NONE],
    ],
    thumbs: {
      L: ["Alt", "Lower", "Space"],
      R: ["Adjust", "Raise", "Shift"],
    },
  },
} as const satisfies Record<CorneLayer, LayerDef>

// ── Geometry (key units, u) ─────────────────────────────────────────────────

const MATRIX_ROWS = [0, 1, 2] as const
const MATRIX_COLS = [0, 1, 2, 3, 4, 5] as const
const THUMB_INDICES = [0, 1, 2] as const
const EXT_INDICES = [0, 1] as const

type MatrixRow = (typeof MATRIX_ROWS)[number]
type MatrixCol = (typeof MATRIX_COLS)[number]
type ThumbIndex = (typeof THUMB_INDICES)[number]
type ExtIndex = (typeof EXT_INDICES)[number]

export type CorneKeyId =
  | `${Half}-${MatrixRow}-${MatrixCol}`
  | `${Half}T-${ThumbIndex}`
  | `${Half}X-${ExtIndex}`

// Where a key sits in the keymap tables (BoardKey holds the geometry).
type CorneSlot =
  | { kind: "matrix"; half: Half; row: MatrixRow; col: MatrixCol }
  | { kind: "thumb"; half: Half; index: ThumbIndex }
  | { kind: "ext"; half: Half; index: ExtIndex }

// A half is 6u wide; thumbs hang below the 3 matrix rows.
const HALF_WIDTH_U = 6

// Column stagger (left half, outer → inner): pinky lowest, middle highest.
const STAGGER_L = [0.5, 0.5, 0.22, 0, 0.12, 0.25] as const
const STAGGER_R = STAGGER_L.toReversed()

// Fanned thumbs (left half, outer → inner); the right half mirrors them.
const THUMB_FAN_L = [
  { h: 1, rotate: 4, x: 2.85, y: 3.42 },
  { h: 1, rotate: 11, x: 3.92, y: 3.52 },
  { h: 1.5, rotate: 24, x: 5, y: 3.6 },
] as const
const THUMB_FAN_R = THUMB_FAN_L.map((t) => ({
  h: t.h,
  rotate: -t.rotate,
  x: HALF_WIDTH_U - t.x - 1,
  y: t.y,
})).reverse()

// v4 extension keys: matrix col 6, rows 0–1 of each half (from the keymap),
// i.e. the innermost column, top two rows. The exact physical offset is an
// approximation.
const EXT_SPOTS = {
  L: [
    { x: 6.12, y: 0.35 },
    { x: 6.12, y: 1.35 },
  ],
  R: [
    { x: -1.12, y: 0.35 },
    { x: -1.12, y: 1.35 },
  ],
} as const satisfies Record<Half, readonly { x: number; y: number }[]>

// Corne turns every key about its centre.
const CENTRE = { originX: 0.5, originY: 0.5 } as const

function buildKeys(): {
  keys: readonly BoardKey<CorneKeyId>[]
  slots: ReadonlyMap<CorneKeyId, CorneSlot>
} {
  const keys: BoardKey<CorneKeyId>[] = []
  const slots = new Map<CorneKeyId, CorneSlot>()
  for (const half of HALVES) {
    const stagger = half === "L" ? STAGGER_L : STAGGER_R
    for (const row of MATRIX_ROWS) {
      for (const col of MATRIX_COLS) {
        const id: CorneKeyId = `${half}-${row}-${col}`
        keys.push({
          ...CENTRE,
          ext: false,
          h: 1,
          half,
          id,
          rotate: 0,
          x: col,
          y: row + (stagger[col] ?? 0),
        })
        slots.set(id, { col, half, kind: "matrix", row })
      }
    }
    const fan = half === "L" ? THUMB_FAN_L : THUMB_FAN_R
    for (const index of THUMB_INDICES) {
      const spot = fan[index]
      if (spot === undefined) continue
      const id: CorneKeyId = `${half}T-${index}`
      keys.push({ ...CENTRE, ext: false, half, id, ...spot })
      slots.set(id, { half, index, kind: "thumb" })
    }
    for (const index of EXT_INDICES) {
      const id: CorneKeyId = `${half}X-${index}`
      keys.push({
        ...CENTRE,
        ext: true,
        h: 1,
        half,
        id,
        rotate: 0,
        ...EXT_SPOTS[half][index],
      })
      slots.set(id, { half, index, kind: "ext" })
    }
  }
  return { keys, slots }
}

const { keys: CORNE_KEYS, slots: SLOTS } = buildKeys()

function bindingAt(layer: LayerId, id: CorneKeyId): Binding {
  const def = LAYERS[isCorneLayer(layer) ? layer : "base"]
  const slot = SLOTS.get(id)
  switch (slot?.kind) {
    case undefined:
      return NONE
    case "ext":
      return def.ext[slot.half][slot.index]
    case "thumb":
      return def.thumbs[slot.half][slot.index]
    case "matrix":
      return def[slot.half][slot.row][slot.col]
  }
}

// ── Physical QWERTY position → the Corne key in the same spot ──────────────

const QWERTY_POSITIONS = {
  AltLeft: "LT-1",
  AltRight: "RT-1",
  Backspace: "R-0-5",
  BracketLeft: "R-0-5",
  CapsLock: "L-1-0",
  Comma: "R-2-2",
  ControlLeft: "L-1-0",
  ControlRight: "RT-2",
  Enter: "RT-0",
  KeyA: "L-1-1",
  KeyB: "L-2-5",
  KeyC: "L-2-3",
  KeyD: "L-1-3",
  KeyE: "L-0-3",
  KeyF: "L-1-4",
  KeyG: "L-1-5",
  KeyH: "R-1-0",
  KeyI: "R-0-2",
  KeyJ: "R-1-1",
  KeyK: "R-1-2",
  KeyL: "R-1-3",
  KeyM: "R-2-1",
  KeyN: "R-2-0",
  KeyO: "R-0-3",
  KeyP: "R-0-4",
  KeyQ: "L-0-1",
  KeyR: "L-0-4",
  KeyS: "L-1-2",
  KeyT: "L-0-5",
  KeyU: "R-0-1",
  KeyV: "L-2-4",
  KeyW: "L-0-2",
  KeyX: "L-2-2",
  KeyY: "R-0-0",
  KeyZ: "L-2-1",
  MetaLeft: "LT-0",
  Period: "R-2-3",
  Quote: "R-1-5",
  Semicolon: "R-1-4",
  ShiftLeft: "L-2-0",
  ShiftRight: "R-2-5",
  Slash: "R-2-4",
  Space: "LT-2",
  Tab: "L-0-0",
} as const satisfies Record<string, CorneKeyId>

export const CORNE = {
  bindingAt,
  firstKey: "L-0-1",
  halfHeightU: 5.25,
  halfWidthU: HALF_WIDTH_U,
  id: "corne",
  keys: CORNE_KEYS,
  layers: CORNE_LAYERS,
  qwertyPositions: QWERTY_POSITIONS,
  resolveLayer: resolveCorneLayer,
  rightHalfOffsetU: 7.5,
  spanU: 14,
  trackball: null,
} as const satisfies BoardData<CorneKeyId>

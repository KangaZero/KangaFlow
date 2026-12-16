// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Torabo Tsuki LP (S size) × Colemak Mod-DH: the owner's real ZMK keymap,
// key geometry, trackball spot and QWERTY position map, as one BoardData.
// Pure data + pure lookups (no React/DOM).
//
// Hand-encoded from the owner's ZMK config (zmk-keyboard-torabo-tsuki-lp,
// config/keymap.keymap). That file is written against the vendor's L layout
// (66 positions); the S build has 44 (S0–S43, vendor physical_layout_s, right
// half re-based so each half starts at x = 0). Row 0, the outer columns and
// the inner &mkp LCLK / &none pair of the L layout have no key on S.
//
// S35 (left outer thumb) is where this build's trackball sits, so it has no
// keycap. Its binding (&mo 5, the "launch" layer) is not reachable and that
// layer is not shown. Layer 4 ("scroll") is all &trans: it only turns the
// ball into a scroll wheel, so it shows as the ball's scroll state, not a tab.
// &trans cells are written out as the key they fall through to, and a held
// layer key is shown as itself on its own layer (ZMK binds &none there).

import {
  type Binding,
  type BoardData,
  type BoardKey,
  type Half,
  type HoldTap,
  type LayerId,
  type LayerKey,
  NONE,
  type TapDance,
} from "@/lib/keyboards/shared"

// ── Positions ───────────────────────────────────────────────────────────────

// Every S position with a keycap: 0–43 without the trackball's S35.
const POSITIONS = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
  22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 36, 37, 38, 39, 40, 41,
  42, 43,
] as const
type Position = (typeof POSITIONS)[number]
export type TsukiKeyId = `S${Position}`

// ── Layers ──────────────────────────────────────────────────────────────────

export const TSUKI_LAYERS = ["base", "move", "symbols", "numbers"] as const
type TsukiLayer = (typeof TSUKI_LAYERS)[number]

function isTsukiLayer(layer: LayerId): layer is TsukiLayer {
  return (TSUKI_LAYERS as readonly LayerId[]).includes(layer)
}

// ZMK has no tri-layer here: the highest active layer wins (numbers 3 >
// symbols 2 > move 1), held or locked.
const PRIORITY = [
  "numbers",
  "symbols",
  "move",
] as const satisfies readonly LayerKey[]

export function resolveTsukiLayer(
  held: readonly LayerKey[],
  locked: LayerId | null
): LayerId {
  return (
    PRIORITY.find((layer) => held.includes(layer) || locked === layer) ?? "base"
  )
}

// `hrm` = balanced hold-tap, 200 ms term (home-row mods and thumb Ctrl).
// ZMK writes `&hrm HOLD TAP`; these read tap / hold.
const HRM = {
  a: { hold: "Ctrl", tap: "a" }, // &hrm LCTRL A
  esc: { hold: "Ctrl", tap: "Esc" }, // &hrm LCTRL ESC
  lang1: { hold: "Ctrl", tap: "Lang1" }, // &hrm LCTRL LANG1
  q: { hold: "Esc", tap: "q" }, // &hrm ESC Q
  semicolon: { hold: "Bksp", tap: ";" }, // &hrm BSPC SEMI
  slash: { hold: "Enter", tap: "/" }, // &hrm RET FSLH
  space: { hold: "Ctrl", tap: "Space" }, // &hrm LCTRL SPACE
} as const satisfies Record<string, HoldTap>

// td_3 "Lower / Enter": tap or hold = &mo 1 (Move), double tap = Enter.
const MOVE_OR_ENTER = {
  doubleTap: "Enter",
  tap: "Move",
} as const satisfies TapDance

// td_2 "Shift / CapsWord" is a plain Shift here: the widget's Shift already
// turns caps on with a double tap.

type Row5 = readonly [Binding, Binding, Binding, Binding, Binding]
type Row6 = readonly [Binding, Binding, Binding, Binding, Binding, Binding]
// Row 4 is S32–S43 minus the trackball: S32–S34 left, S36–S37 left thumbs,
// S38–S43 right (thumbs, then the bottom row).
type ThumbRow = readonly [
  Binding,
  Binding,
  Binding,
  Binding,
  Binding,
  Binding,
  Binding,
  Binding,
  Binding,
  Binding,
  Binding,
]
type LayerDef = {
  top: { L: Row5; R: Row5 } // S0–S4, S5–S9
  home: { L: Row5; R: Row5 } // S10–S14, S15–S19
  bottom: { L: Row6; R: Row6 } // S20–S25, S26–S31
  thumbs: ThumbRow // S32–S34, S36–S43
}

const LAYERS = {
  base: {
    bottom: {
      L: ["z", "x", "c", "d", "v", "Gui"],
      R: ["Bksp", "k", "h", ",", ".", HRM.slash],
    },
    home: {
      L: [HRM.a, "r", "s", "t", "g"],
      R: ["m", "n", "e", "i", "o"],
    },
    thumbs: [
      HRM.esc,
      "Alt",
      NONE,
      "Num",
      HRM.space,
      MOVE_OR_ENTER,
      "Sym",
      "Shift",
      HRM.lang1,
      "Lang2",
      "Int4",
    ],
    top: {
      L: [HRM.q, "w", "f", "p", "b"],
      R: ["j", "l", "u", "y", HRM.semicolon],
    },
  },
  // layer_1 "move" — mouse keys, media, arrows, Bluetooth profiles.
  move: {
    bottom: {
      L: ["PrtSc", "x", "c", "WhUp", "WhDown", "Gui"],
      R: ["BtClr", "k", "h", ",", ".", HRM.slash],
    },
    home: {
      L: ["MsLeft", "MsDown", "MsRight", "WhLeft", "WhRight"],
      R: ["m", "Left", "Down", "Right", "o"],
    },
    thumbs: [
      HRM.esc,
      "Alt",
      NONE,
      "Scroll",
      HRM.space,
      MOVE_OR_ENTER,
      "Sym",
      "Shift",
      "Bt0",
      "Bt1",
      "Bt2",
    ],
    top: {
      L: ["Esc", "MsUp", "Mute", "VolDown", "VolUp"],
      R: ["Enter", "Btn1", "Up", "Btn2", "Bksp"],
    },
  },
  // layer_3 "numbers" — digits and function keys.
  numbers: {
    bottom: {
      L: ["F1", "F2", "F3", "F4", "F5", "Gui"],
      R: ["Bksp", "F6", "F7", "F8", "F9", "F10"],
    },
    home: {
      L: ["6", "7", "8", "9", "0"],
      R: ["F11", "F12", NONE, NONE, NONE],
    },
    thumbs: [
      HRM.esc,
      "Alt",
      NONE,
      "Num",
      HRM.space,
      MOVE_OR_ENTER,
      "Sym",
      "Shift",
      HRM.lang1,
      "Lang2",
      "Int4",
    ],
    top: {
      L: ["1", "2", "3", "4", "5"],
      R: ["6", "7", "8", "9", "0"],
    },
  },
  // layer_2 "symbols".
  symbols: {
    bottom: {
      L: ["Caps", NONE, NONE, '"', "~", "Gui"],
      R: ["Bksp", "_", "+", "{", "}", "|"],
    },
    home: {
      L: ["Tab", NONE, NONE, "'", "`"],
      R: ["-", "=", "[", "]", "\\"],
    },
    thumbs: [
      HRM.esc,
      "Alt",
      NONE,
      "Num",
      HRM.space,
      MOVE_OR_ENTER,
      "Sym",
      "Shift",
      HRM.lang1,
      "Lang2",
      "Int4",
    ],
    top: {
      L: ["!", "@", "#", "$", "%"],
      R: ["^", "&", "*", "(", ")"],
    },
  },
} as const satisfies Record<TsukiLayer, LayerDef>

// Flatten a layer into S order (the thumb row skips S35).
function bindingsOf(def: LayerDef): ReadonlyMap<TsukiKeyId, Binding> {
  const ordered: readonly Binding[] = [
    ...def.top.L,
    ...def.top.R,
    ...def.home.L,
    ...def.home.R,
    ...def.bottom.L,
    ...def.bottom.R,
    ...def.thumbs,
  ]
  return new Map(
    POSITIONS.map((position, index) => [
      `S${position}` as const,
      ordered[index] ?? NONE,
    ])
  )
}

const BINDINGS = {
  base: bindingsOf(LAYERS.base),
  move: bindingsOf(LAYERS.move),
  numbers: bindingsOf(LAYERS.numbers),
  symbols: bindingsOf(LAYERS.symbols),
} as const satisfies Record<TsukiLayer, ReadonlyMap<TsukiKeyId, Binding>>

function bindingAt(layer: LayerId, id: TsukiKeyId): Binding {
  return BINDINGS[isTsukiLayer(layer) ? layer : "base"].get(id) ?? NONE
}

// ── Geometry (key units, u) ─────────────────────────────────────────────────
// From the vendor's physical_layout_s (centi-u ÷ 100), each half re-based to
// x = 0. Thumb rotations turn about ZMK rx/ry, given here as the origin
// within the key box (fraction of 1u); unrotated keys use the centre.

type Spot = readonly [
  id: TsukiKeyId,
  half: Half,
  x: number,
  y: number,
  rotate?: number,
  originX?: number,
  originY?: number,
]

const SPOTS: readonly Spot[] = [
  // top row (outer → inner on the left, inner → outer on the right)
  ["S0", "L", 0, 0.6],
  ["S1", "L", 1, 0.25],
  ["S2", "L", 2, 0],
  ["S3", "L", 3, 0.13],
  ["S4", "L", 4, 0.25],
  ["S5", "R", 1.5, 0.25],
  ["S6", "R", 2.5, 0.13],
  ["S7", "R", 3.5, 0],
  ["S8", "R", 4.5, 0.25],
  ["S9", "R", 5.5, 0.6],
  // home row
  ["S10", "L", 0, 1.6],
  ["S11", "L", 1, 1.25],
  ["S12", "L", 2, 1],
  ["S13", "L", 3, 1.13],
  ["S14", "L", 4, 1.25],
  ["S15", "R", 1.5, 1.25],
  ["S16", "R", 2.5, 1.13],
  ["S17", "R", 3.5, 1],
  ["S18", "R", 4.5, 1.25],
  ["S19", "R", 5.5, 1.6],
  // bottom row (with the inner Gui / Backspace keys)
  ["S20", "L", 0, 2.6],
  ["S21", "L", 1, 2.25],
  ["S22", "L", 2, 2],
  ["S23", "L", 3, 2.13],
  ["S24", "L", 4, 2.25],
  ["S25", "L", 5, 2.4],
  ["S26", "R", 0.5, 2.4],
  ["S27", "R", 1.5, 2.25],
  ["S28", "R", 2.5, 2.13],
  ["S29", "R", 3.5, 2],
  ["S30", "R", 4.5, 2.25],
  ["S31", "R", 5.5, 2.6],
  // row 4: outer bottom keys and the thumbs (S35 = trackball)
  ["S32", "L", 0, 3.6],
  ["S33", "L", 1, 3.25],
  ["S34", "L", 2, 3],
  ["S36", "L", 4.2, 3.5, 10, 0, 1],
  ["S37", "L", 5.22, 3.71, 20, 0.03, 0.99],
  ["S38", "R", 0.28, 3.71, -20, 0.97, 0.99],
  ["S39", "R", 1.3, 3.5, -10, 1, 1],
  ["S40", "R", 2.35, 3.5],
  ["S41", "R", 3.5, 3],
  ["S42", "R", 4.5, 3.25],
  ["S43", "R", 5.5, 3.6],
]

const TSUKI_KEYS: readonly BoardKey<TsukiKeyId>[] = SPOTS.map(
  ([id, half, x, y, rotate = 0, originX = 0.5, originY = 0.5]) => ({
    ext: false,
    h: 1,
    half,
    id,
    originX,
    originY,
    rotate,
    x,
    y,
  })
)

// ── Physical QWERTY position → the Tsuki key in the same spot ──────────────
// Tsuki has no outer (Tab / Shift) column, so those QWERTY keys map to the
// key that does the same job, and Tab has no spot.

const QWERTY_POSITIONS = {
  AltLeft: "S33",
  Backspace: "S26",
  Comma: "S29",
  ControlLeft: "S32",
  Convert: "S43",
  Enter: "S38",
  Escape: "S32",
  KeyA: "S10",
  KeyB: "S24",
  KeyC: "S22",
  KeyD: "S12",
  KeyE: "S2",
  KeyF: "S13",
  KeyG: "S14",
  KeyH: "S15",
  KeyI: "S7",
  KeyJ: "S16",
  KeyK: "S17",
  KeyL: "S18",
  KeyM: "S28",
  KeyN: "S27",
  KeyO: "S8",
  KeyP: "S9",
  KeyQ: "S0",
  KeyR: "S3",
  KeyS: "S11",
  KeyT: "S4",
  KeyU: "S6",
  KeyV: "S23",
  KeyW: "S1",
  KeyX: "S21",
  KeyY: "S5",
  KeyZ: "S20",
  Lang1: "S41",
  Lang2: "S42",
  MetaLeft: "S25",
  Period: "S30",
  Semicolon: "S19",
  ShiftLeft: "S40",
  ShiftRight: "S40",
  Slash: "S31",
  Space: "S37",
} as const satisfies Record<string, TsukiKeyId>

export const TORABO_TSUKI = {
  bindingAt,
  firstKey: "S0",
  halfHeightU: 5.05,
  halfWidthU: 6.5,
  id: "torabo-tsuki",
  keys: TSUKI_KEYS,
  layers: TSUKI_LAYERS,
  qwertyPositions: QWERTY_POSITIONS,
  resolveLayer: resolveTsukiLayer,
  rightHalfOffsetU: 8,
  spanU: 15,
  // Ø 1u ≈ the 19 mm ball (25 mm would be 1.31u), centred on the S35 slot.
  trackball: { cx: 3.6, cy: 3.95, d: 1, half: "L" },
} as const satisfies BoardData<TsukiKeyId>

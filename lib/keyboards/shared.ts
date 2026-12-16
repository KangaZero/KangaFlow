// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// What every on-screen keyboard board shares: the printable characters, the
// keymap token families, hold-tap / tap-dance bindings, and the BoardData
// contract a board file (corne.ts, torabo-tsuki.ts) fills in. Pure data +
// pure lookups (no React/DOM). lib/keyboards/index.ts turns each board into
// the one Board shape the engine and the widget use.

// ── Characters ──────────────────────────────────────────────────────────────

// Split a string literal into a union of its characters, so the printable set
// is written once and every layout cell is checked against it.
type CharsOf<S extends string> = S extends `${infer Head}${infer Tail}`
  ? Head | CharsOf<Tail>
  : never

const LOWER_LETTERS = "abcdefghijklmnopqrstuvwxyz"
const UNSHIFTED_SYMBOLS = "0123456789`-=[]\\;',./"

type Letter = CharsOf<typeof LOWER_LETTERS>
type UnshiftedSymbol = CharsOf<typeof UNSHIFTED_SYMBOLS>
export type UnshiftedChar = Letter | UnshiftedSymbol

// US-ANSI shift pairs for the non-letter keys.
export const SHIFTED_SYMBOL = {
  "-": "_",
  ",": "<",
  ";": ":",
  ".": ">",
  "'": '"',
  "[": "{",
  "]": "}",
  "/": "?",
  "\\": "|",
  "`": "~",
  "=": "+",
  "0": ")",
  "1": "!",
  "2": "@",
  "3": "#",
  "4": "$",
  "5": "%",
  "6": "^",
  "7": "&",
  "8": "*",
  "9": "(",
} as const satisfies Record<UnshiftedSymbol, string>

export type ShiftedChar =
  | Uppercase<Letter>
  | (typeof SHIFTED_SYMBOL)[UnshiftedSymbol]
export type PrintableChar = UnshiftedChar | ShiftedChar

function isLetter(char: PrintableChar): char is Letter {
  return LOWER_LETTERS.includes(char)
}

function isUnshiftedSymbol(char: PrintableChar): char is UnshiftedSymbol {
  return Object.hasOwn(SHIFTED_SYMBOL, char)
}

/** The character a key types with Shift held (shifted chars stay as they are). */
export function shiftOf(char: PrintableChar): PrintableChar {
  if (isLetter(char)) return char.toUpperCase() as Uppercase<Letter>
  if (isUnshiftedSymbol(char)) return SHIFTED_SYMBOL[char]
  return char
}

/** Caps lock shifts letters only; punctuation keeps its unshifted face. */
export function capsOf(char: PrintableChar): PrintableChar {
  return isLetter(char) ? shiftOf(char) : char
}

// Spoken names for punctuation (letters/digits read fine as themselves). The
// name is the i18n key suffix: `widgets.keyboard.chars.<name>`.
export const CHAR_NAMES = {
  _: "underscore",
  "-": "minus",
  ",": "comma",
  ";": "semicolon",
  ":": "colon",
  "!": "exclamation",
  "?": "question",
  ".": "period",
  "'": "apostrophe",
  '"': "quote",
  "(": "leftParen",
  ")": "rightParen",
  "[": "leftBracket",
  "]": "rightBracket",
  "{": "leftBrace",
  "}": "rightBrace",
  "@": "at",
  "*": "asterisk",
  "/": "slash",
  "\\": "backslash",
  "&": "ampersand",
  "#": "hash",
  "%": "percent",
  "`": "backtick",
  "^": "caret",
  "+": "plus",
  "<": "lessThan",
  "=": "equals",
  ">": "greaterThan",
  "|": "pipe",
  "~": "tilde",
  $: "dollar",
} as const satisfies Partial<Record<PrintableChar, string>>

export type CharName = (typeof CHAR_NAMES)[keyof typeof CHAR_NAMES]

function isNamedChar(char: PrintableChar): char is keyof typeof CHAR_NAMES {
  return Object.hasOwn(CHAR_NAMES, char)
}

export function charNameOf(char: PrintableChar): CharName | null {
  return isNamedChar(char) ? CHAR_NAMES[char] : null
}

// ── Tokens ──────────────────────────────────────────────────────────────────
// Every keymap cell is one token. Each family is listed once; the token union,
// the type guards and the typed `KeyAction` are all derived from these lists.
// Non-character legends and aria-labels live in i18n under
// `widgets.keyboard.keys.<token>` (a missing translation is a type error).

// Keys with a text-field meaning (typed or caret/edit actions).
export const NAMED_KEYS = [
  "Tab",
  "Bksp",
  "Enter",
  "Space",
  "Esc",
  "Up",
  "Down",
  "Left",
  "Right",
  "PgUp",
  "PgDn",
] as const
export type NamedKey = (typeof NAMED_KEYS)[number]

// Modifiers the on-screen keyboard acts on (one-shot / held).
export const MODIFIERS = ["Ctrl", "Shift"] as const
export type Modifier = (typeof MODIFIERS)[number]

// Momentary layer keys. Corne (Vial): FN_MO13 = Lower, FN_MO23 = Raise,
// MO(3) = Adjust. Torabo Tsuki (ZMK): &mo 1 = Move, &mo 2 = Sym, &mo 3 = Num.
export const LAYER_TOKENS = [
  "Lower",
  "Raise",
  "Adjust",
  "Move",
  "Sym",
  "Num",
] as const
export type LayerToken = (typeof LAYER_TOKENS)[number]

// Display-only keys: real on the hardware, meaningless inside a web text field
// (OS modifiers, firmware toggles, mouse keys, media, browser navigation, IME
// switches, Bluetooth profiles, the trackball's scroll-mode layer).
export const INERT_KEYS = [
  "Gui",
  "Alt",
  "Caps",
  "PrtSc",
  "RgbTog",
  "MsUp",
  "MsDown",
  "MsLeft",
  "MsRight",
  "WhUp",
  "WhDown",
  "WhLeft",
  "WhRight",
  "Btn1",
  "Btn2",
  "Btn3",
  "Mute",
  "VolUp",
  "VolDown",
  "Play",
  "Stop",
  "Next",
  "Prev",
  "WBack",
  "WFwd",
  "Lang1",
  "Lang2",
  "Int4",
  "BtClr",
  "Bt0",
  "Bt1",
  "Bt2",
  "Scroll",
] as const
export type InertKey = (typeof INERT_KEYS)[number]

// Function keys are display-only too, but their legend is the token itself.
export const FN_TOKENS = [
  "F1",
  "F2",
  "F3",
  "F4",
  "F5",
  "F6",
  "F7",
  "F8",
  "F9",
  "F10",
  "F11",
  "F12",
] as const
export type FnToken = (typeof FN_TOKENS)[number]

// KC_NO / &none: an unbound key (rendered as a blank keycap).
export const NONE = "None"
export type NoneToken = typeof NONE

export type KeyToken =
  | PrintableChar
  | NamedKey
  | Modifier
  | LayerToken
  | InertKey
  | FnToken
  | NoneToken

// Tokens whose legend / aria-label come from `widgets.keyboard.keys.<token>`.
export type LegendToken = Exclude<KeyToken, PrintableChar | FnToken>

const includes = <T extends string>(list: readonly T[], token: string) =>
  (list as readonly string[]).includes(token)

export function isFnToken(token: KeyToken): token is FnToken {
  return includes(FN_TOKENS, token)
}

function isNamedKey(token: KeyToken): token is NamedKey {
  return includes(NAMED_KEYS, token)
}

function isModifier(token: KeyToken): token is Modifier {
  return includes(MODIFIERS, token)
}

function isLayerToken(token: KeyToken): token is LayerToken {
  return includes(LAYER_TOKENS, token)
}

function isInertKey(token: KeyToken): token is InertKey {
  return includes(INERT_KEYS, token)
}

export function isLegendToken(token: KeyToken): token is LegendToken {
  return token === NONE || !(isCharToken(token) || isFnToken(token))
}

export function isCharToken(token: KeyToken): token is PrintableChar {
  return !(
    token === NONE ||
    isNamedKey(token) ||
    isModifier(token) ||
    isLayerToken(token) ||
    isInertKey(token) ||
    isFnToken(token)
  )
}

// ── Layers ──────────────────────────────────────────────────────────────────

// Every layer any board shows. A board lists its own subset (tab order) in
// BoardData.layers; the i18n tabs read `widgets.keyboard.layers.<id>`.
export const LAYER_IDS = [
  "base",
  "lower",
  "raise",
  "adjust",
  "move",
  "symbols",
  "numbers",
] as const
export type LayerId = (typeof LAYER_IDS)[number]

// Base is where nothing is held; every other layer has a momentary key.
export type LayerKey = Exclude<LayerId, "base">

const LAYER_KEY_OF = {
  Adjust: "adjust",
  Lower: "lower",
  Move: "move",
  Num: "numbers",
  Raise: "raise",
  Sym: "symbols",
} as const satisfies Record<LayerToken, LayerKey>

export function isLayerId(value: unknown): value is LayerId {
  return (LAYER_IDS as readonly unknown[]).includes(value)
}

// ── Typed key actions ───────────────────────────────────────────────────────

export type KeyAction =
  | { kind: "char"; char: PrintableChar }
  | { kind: "named"; key: NamedKey }
  | { kind: "mod"; mod: Modifier }
  | { kind: "layer"; layer: LayerKey }
  // Shown on the board, does nothing on a web keyboard.
  | { kind: "inert"; token: InertKey | FnToken }
  | { kind: "none" }

/** What a token does, as a discriminated union the engine can switch over. */
export function actionOf(token: KeyToken): KeyAction {
  if (token === NONE) return { kind: "none" }
  if (isNamedKey(token)) return { key: token, kind: "named" }
  if (isModifier(token)) return { kind: "mod", mod: token }
  if (isLayerToken(token)) return { kind: "layer", layer: LAYER_KEY_OF[token] }
  if (isInertKey(token) || isFnToken(token)) return { kind: "inert", token }
  return { char: token, kind: "char" }
}

/** Inert and unbound keys never act. */
export function isInertToken(token: KeyToken): boolean {
  const { kind } = actionOf(token)
  return kind === "inert" || kind === "none"
}

// ── Hold-taps and tap dances ────────────────────────────────────────────────

// A key that does one thing when tapped and another when held past the
// tapping term (Vial tap dances, ZMK hold-taps such as home-row mods).
export type HoldTap = { readonly tap: KeyToken; readonly hold: KeyToken }
// A key that acts as `tap`, and as `doubleTap` on a second quick tap (ZMK
// tap-dance: Torabo's Move / double-tap Enter thumb).
export type TapDance = { readonly tap: KeyToken; readonly doubleTap: KeyToken }
export type Binding = KeyToken | HoldTap | TapDance

// Every hold-tap / tap dance in both keymaps uses a 200 ms term.
export const TAPPING_TERM_MS = 200

function isHoldTap(binding: Binding): binding is HoldTap {
  return typeof binding === "object" && "hold" in binding
}

function isTapDance(binding: Binding): binding is TapDance {
  return typeof binding === "object" && "doubleTap" in binding
}

export function tapOf(binding: Binding): KeyToken {
  return typeof binding === "object" ? binding.tap : binding
}

export function holdOf(binding: Binding): KeyToken | null {
  return isHoldTap(binding) ? binding.hold : null
}

export function doubleTapOf(binding: Binding): KeyToken | null {
  return isTapDance(binding) ? binding.doubleTap : null
}

/** A binding is inert when neither its tap nor its hold can act. */
export function isInertBinding(binding: Binding): boolean {
  const hold = holdOf(binding)
  return isInertToken(tapOf(binding)) && (hold === null || isInertToken(hold))
}

// ── Boards ──────────────────────────────────────────────────────────────────

// Torabo Tsuki first: it is the default board.
export const BOARD_IDS = ["torabo-tsuki", "corne"] as const
export type BoardId = (typeof BOARD_IDS)[number]

export function isBoardId(value: unknown): value is BoardId {
  return (BOARD_IDS as readonly unknown[]).includes(value)
}

export const HALVES = ["L", "R"] as const
export type Half = (typeof HALVES)[number]

// One keycap's place in its half, in key units (u).
export type BoardKey<K extends string> = {
  readonly id: K
  readonly half: Half
  readonly x: number // left edge, within the half
  readonly y: number // top edge
  readonly h: number // height (width is always 1u)
  readonly rotate: number // degrees
  // Rotation origin as a fraction of the key box: ZMK rotates about rx/ry (a
  // key corner on Torabo's thumbs); Corne's fan turns about the centre.
  readonly originX: number
  readonly originY: number
  // Corne v4 extension key: rendered only behind the "+4 ext" toggle.
  readonly ext: boolean
}

// A trackball drawn in one half, in key units (centre + diameter).
export type TrackballSpot = {
  readonly half: Half
  readonly cx: number
  readonly cy: number
  readonly d: number
}

// What a board file provides, typed by its own key ids. index.ts widens it to
// the Board the engine and widget use.
export type BoardData<K extends string> = {
  readonly id: BoardId
  readonly keys: readonly BoardKey<K>[]
  // Tab order; starts with "base".
  readonly layers: readonly LayerId[]
  readonly halfWidthU: number
  readonly halfHeightU: number
  // The width the --u formula divides the viewport by (both halves + gap).
  readonly spanU: number
  // Where the right half's origin sits from the left half's (arrow-key nav).
  readonly rightHalfOffsetU: number
  // The key that takes the roving tab stop first.
  readonly firstKey: K
  readonly trackball: TrackballSpot | null
  // Physical QWERTY position (`KeyboardEvent.code`) → the key in that spot.
  readonly qwertyPositions: Readonly<Partial<Record<string, K>>>
  bindingAt: (layer: LayerId, id: K) => Binding
  // The layer the keys show for the held / locked layer keys.
  resolveLayer: (held: readonly LayerKey[], locked: LayerId | null) => LayerId
}

// ── Physical mirroring ──────────────────────────────────────────────────────
// Lights the board key for a physical key press (`KeyboardEvent.code`). Used
// only to LIGHT keys; real typing is never intercepted or remapped. Two modes,
// chosen by the "QWERTY mapping" setting:
//
// - QWERTY mapping ON (default): by POSITION. `code` names the key's spot on
//   a QWERTY board, so a visitor's laptop KeyE lights the key in that spot
//   ("f" in Colemak-DH). Teaches where Colemak-DH puts each letter.
// - OFF: by LEGEND. The owner's boards run Colemak in firmware, so pressing
//   their "f" key already sends KeyF; KeyF must light the base "f" key.

// `code` → the token that key produces with an OS QWERTY layout (letters come
// from `Key<X>`). Matched against the base layer for the legend mode.
const CODE_TOKEN = {
  AltLeft: "Alt",
  AltRight: "Alt",
  Backquote: "`",
  Backslash: "\\",
  Backspace: "Bksp",
  BracketLeft: "[",
  BracketRight: "]",
  Comma: ",",
  ControlLeft: "Ctrl",
  ControlRight: "Ctrl",
  // JIS 変換 (ZMK INT4).
  Convert: "Int4",
  Digit0: "0",
  Digit1: "1",
  Digit2: "2",
  Digit3: "3",
  Digit4: "4",
  Digit5: "5",
  Digit6: "6",
  Digit7: "7",
  Digit8: "8",
  Digit9: "9",
  Enter: "Enter",
  Equal: "=",
  Escape: "Esc",
  // IME かな / 英数 (ZMK LANG1 / LANG2).
  Lang1: "Lang1",
  Lang2: "Lang2",
  MetaLeft: "Gui",
  MetaRight: "Gui",
  Minus: "-",
  Period: ".",
  Quote: "'",
  Semicolon: ";",
  ShiftLeft: "Shift",
  ShiftRight: "Shift",
  Slash: "/",
  Space: "Space",
  Tab: "Tab",
} as const satisfies Record<string, KeyToken>

const LETTER_CODE = /^Key([A-Z])$/

function isTokenCode(code: string): code is keyof typeof CODE_TOKEN {
  return Object.hasOwn(CODE_TOKEN, code)
}

function tokenForCode(code: string): string | null {
  const letter = LETTER_CODE.exec(code)?.[1]
  if (letter !== undefined) return letter.toLowerCase()
  return isTokenCode(code) ? CODE_TOKEN[code] : null
}

/**
 * Build a board's `KeyboardEvent.code` → key lookup. Legend mode matches the
 * base layer: tap legends win over hold actions (Esc lights the Esc key, not
 * q's hold); Enter / Backspace light the keys that hold them. `code` is
 * `string` because it arrives from a DOM event.
 */
export function makeKeyForCode<K extends string>(
  data: BoardData<K>
): (code: string, qwertyMapping: boolean) => K | null {
  const legend = new Map<string, K>()
  const bindings = data.keys.map(
    (key) => [key.id, data.bindingAt("base", key.id)] as const
  )
  const add = (token: KeyToken | null, id: K): void => {
    if (token !== null && token !== NONE && !legend.has(token)) {
      legend.set(token, id)
    }
  }
  for (const [id, binding] of bindings) add(tapOf(binding), id)
  for (const [id, binding] of bindings) add(holdOf(binding), id)

  return (code, qwertyMapping) => {
    if (qwertyMapping) {
      return Object.hasOwn(data.qwertyPositions, code)
        ? (data.qwertyPositions[code] ?? null)
        : null
    }
    const token = tokenForCode(code)
    return token === null ? null : (legend.get(token) ?? null)
  }
}

/** Physical Shift keys feed the legend preview (shifted faces while held). */
export function isPhysicalShift(code: string): boolean {
  return code === "ShiftLeft" || code === "ShiftRight"
}

// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Concert paraphrase in the manner of Liszt (Soirées de Vienne, Valse-Caprices) on J. Strauss II,
// "Wein, Weib und Gesang" Op. 333 (public domain). Vanilla ES module, no deps, pure functions: para-midi.mjs
// turns its output into the MIDI file the recording is rendered from. Output events: [timeSec, midi, durSec, velocity].
//
// ONE PIECE, NOT A MEDLEY. Two mottos taken from Waltz 1 are the connective tissue:
//   Motto A ("Wein"):   Bb | Bb ... Bb | (C) Bb - Ab   = 5 5 (6)5 4: repeated note, upper neighbour, step down.
//   Motto B ("Gesang"): Bb - Eb | F - G | Ab          = 5 1 2 3 4: a climb that stops on 4, the 7th of V7.
// Strauss already hides both shapes in the later waltzes, and the arrangement makes that audible:
//   W2-s1 opens with A's neighbour figure a third lower (E-F-E | D), W3-s1's head is B mirrored
//   (5 4 | 3 2 in the same half-quarter rhythm), and W4-s2 bars 11-13 climb Eb-F-G-Ab over Bb7 exactly as B.
// The Preludio leaves B hanging on Ab; the morendo close finally lets that Ab fall to G over the tonic.
// Every link grows from the last motif of the strain before it, foreshadows the next incipit and lands on
// the new dominant; A returns transformed (recitative, minor tremolo, dolce, stormy sequence, fanfare
// counterpoint, grandioso), and the apotheosis sets W1 against W3's head (B inverted) in three-hand texture.

// ── pitch & key helpers ──
const PC = { A: 9, B: 11, C: 0, D: 2, E: 4, F: 5, G: 7 }
const ACC = { "": 0, "#": 1, "##": 2, b: -1, bb: -2 }
export function midi(name) {
  const m = /^([A-G])(bb|b|##|#)?(-?\d)$/.exec(name)
  if (!m) throw new Error(`bad pitch ${name}`)
  return 12 * (Number(m[3]) + 1) + PC[m[1]] + ACC[m[2] ?? ""]
}
const toMidi = (p) => (typeof p === "number" ? p : midi(p))
const pcOf = (m) => ((m % 12) + 12) % 12
const LOWEST = 21,
  HIGHEST = 100,
  MAX_VEL = 1.25
// Out-of-range notes move by octaves (keeps the pitch class) instead of being clamped onto a wrong note.
function fold(m) {
  let x = m
  while (x > HIGHEST) x -= 12
  while (x < LOWEST) x += 12
  return x
}
const MAJOR = [0, 2, 4, 5, 7, 9, 11]
const MINOR = [0, 2, 3, 5, 7, 8, 10]
function keyInfo(key) {
  const m = /^([A-G])(b|#)?(m)?$/.exec(key)
  if (!m) throw new Error(`bad key ${key}`)
  const tonic = (PC[m[1]] + ACC[m[2] ?? ""] + 12) % 12,
    steps = m[3] ? MINOR : MAJOR
  return { pcs: steps.map((s) => (tonic + s) % 12), steps, tonic }
}
// Scale step -> midi; `tonic` is the midi note that step 0 names.
function stepPitch(key, tonic, step, acc = 0) {
  const { steps } = keyInfo(key),
    o = Math.floor(step / 7),
    i = ((step % 7) + 7) % 7
  return tonic + 12 * o + steps[i] + acc
}
function scaleNeighbour(m, key, dir) {
  const { pcs } = keyInfo(key)
  for (let k = 1; k <= 2; k++)
    if (pcs.includes(pcOf(m + dir * k))) return m + dir * k
  return m + dir * 2
}
function scaleBetween(a, c, key) {
  const { pcs } = keyInfo(key),
    out = [],
    dir = Math.sign(c - a)
  for (let m = a + dir; m !== c; m += dir)
    if (pcs.includes(pcOf(m))) out.push(m)
  return out
}

// ── bar readers (transcription JSON; melody pitches may also be midi numbers after variation) ──
const melodyOf = (bar) =>
  (bar.melody ?? []).map((n) => ({
    b: n.b,
    d: n.d,
    grace: !!n.grace,
    orn: !!n.orn,
    top: toMidi(n.p),
    with: (n.with ?? []).map(toMidi),
  }))
const bassOf = (bar) => (bar.bass ?? []).map(toMidi)
const chordOf = (bar) => (bar.chordNotes ?? []).map(toMidi)
function chordPcs(bar) {
  return [...new Set([...bassOf(bar), ...chordOf(bar)].map(pcOf))]
}
function tonesInRange(pcs, lo, hi) {
  const out = []
  for (let m = lo; m <= hi; m++) if (pcs.includes(pcOf(m))) out.push(m)
  return out
}
const mainNotes = (notes) => notes.filter((n) => !n.grace && !n.orn)

// ── the mottos (scale steps; step 0 = tonic) ──
export const MOTTO = {
  // W1-s1 bars 1-3 with the intro's pickup: Bb4 | Bb4 . . Bb4 | (C5) Bb4 . Ab4
  A: [
    { b: -0.5, d: 0.5, s: -3 },
    { b: 0, d: 1, s: -3 },
    { b: 2.5, d: 0.5, s: -3 },
    { b: 2.88, d: 0.12, grace: true, s: -2 },
    { b: 3, d: 2, s: -3 },
    { b: 5, d: 1, s: -4 },
  ],
  // W1-s1 bars 9-11: Bb4 . Eb5 | F5 . G5 | Ab5
  B: [
    { b: 0, d: 2, s: -3 },
    { b: 2, d: 1, s: 0 },
    { b: 3, d: 2, s: 1 },
    { b: 5, d: 1, s: 2 },
    { b: 6, d: 3, s: 3 },
  ],
  // W3-s1 head = B mirrored: C6 . Bb5 | A5 . G5
  W3: [
    { b: 0, d: 2, s: 4 },
    { b: 2, d: 1, s: 3 },
    { b: 3, d: 2, s: 2 },
    { b: 5, d: 1, s: 1 },
  ],
}
// Motif -> notes. aug scales the rhythm (augmentation > 1, diminution < 1); acc bends single steps
// (index -> semitones), e.g. the minor-mode neighbour; graces stay just before their main note.
function realise(
  motif,
  {
    key,
    tonic,
    at = 0,
    aug = 1,
    acc = {},
    from = 0,
    to = motif.length,
    trans = 0,
  }
) {
  return motif.slice(from, to).map((n, k) => ({
    b: n.grace ? at + (n.b + n.d) * aug - n.d : at + n.b * aug,
    d: n.grace ? n.d : n.d * aug,
    grace: !!n.grace,
    m: stepPitch(key, tonic, n.s + trans, acc[k + from] ?? 0),
  }))
}

// ── textures: (bar, ctx) -> [beat, midi, durBeats, vel, role] ──
// Roles: mel (theme), with (inner notes of the theme), orn (ornament), bass, acc (2-3 chords), fig (figuration).
function accompaniment(bar, v = 1, lift = 0) {
  const ev = []
  bassOf(bar).forEach((m) => {
    ev.push([0, m, 1.6, 0.55 * v, "bass"])
  })
  chordOf(bar).forEach((m) => {
    ev.push(
      [1, m + lift, 0.8, 0.3 * v, "acc"],
      [2, m + lift, 0.8, 0.26 * v, "acc"]
    )
  })
  return ev
}
function plainMelody(bar, v = 1) {
  const ev = []
  for (const n of melodyOf(bar)) {
    const vel = (n.grace ? 0.35 : n.orn ? 0.5 : 0.9) * v
    ev.push([n.b, n.top, n.d + 0.5, vel, n.grace || n.orn ? "orn" : "mel"])
    n.with.forEach((w) => {
      ev.push([n.b, w, n.d + 0.5, vel * 0.8, "with"])
    })
  }
  return ev
}
// Bass on the downbeat, doubled an octave lower unless that would rumble below E1.
function bassOctaves(bar, v = 0.7, d = 1.7) {
  const list = bassOf(bar)
  if (!list.length) return []
  const low = Math.min(...list),
    set = new Set(list)
  if (low - 12 >= 28 && !set.has(low - 12)) set.add(low - 12)
  return [...set].map((m) => [0, m, d, m === low ? v : v * 0.86, "bass"])
}
// Double chromatic thirds (interval 4) or sixths (interval 9): pairs sliding a semitone every 1/rate beat.
export function doubleChromatic(
  start,
  fromBeat,
  beats,
  dir = -1,
  vel = 0.55,
  interval = 4,
  rate = 8,
  velEnd = vel * 1.1
) {
  const ev = [],
    steps = Math.round(beats * rate)
  for (let k = 0; k < steps; k++) {
    const m = start + dir * k,
      b = fromBeat + k / rate,
      v = vel * 0.8 + (velEnd - vel * 0.8) * (k / steps)
    ev.push(
      [b, m, 1.6 / rate, v, "orn"],
      [b, m - interval, 1.6 / rate, v * 0.85, "orn"]
    )
  }
  return ev
}
// a b c d -> a b c d c b (one rise and fall, repeatable without a jump)
const upDown = (list) =>
  list.length < 3 ? list : [...list, ...list.slice(1, -1).reverse()]
// Thalberg's "three hands": theme in octaves in the middle register, arpeggios sweeping above it and a
// broken chord below, so the tune sings out of a halo. harp: one soft ascending sweep per bar (dolce).
function thalberg(bar, _ctx, o = {}) {
  const {
    mel = 1.05,
    halo = 0.24,
    low = 0.3,
    harp = false,
    ceiling = 74,
    double = true,
  } = o
  const ev = [],
    pcs = chordPcs(bar),
    notes = melodyOf(bar)
  const shift =
    Math.max(0, ...mainNotes(notes).map((n) => n.top)) >= ceiling ? -12 : 0
  let hi = 60,
    lo = 127
  for (const n of notes) {
    const m = n.top + shift
    if (n.grace || n.orn) {
      ev.push([n.b, m, Math.max(n.d, 0.12), n.grace ? 0.4 : 0.55, "orn"])
      continue
    }
    hi = Math.max(hi, m)
    lo = Math.min(lo, m - 12)
    const d = Math.max(n.d, 1) + 0.8
    ev.push([n.b, m, d, mel, "mel"])
    if (double) ev.push([n.b, m - 12, d, mel * 0.67, "mel"])
  }
  if (!pcs.length) return ev
  const above = tonesInRange(pcs, hi + 3, Math.min(hi + 26, 98))
  if (above.length && harp) {
    const wave = upDown(above)
    for (let k = 0; k < 12; k++)
      ev.push([k / 4, wave[k % wave.length], 0.6, halo, "fig"])
  } else if (above.length) {
    for (let beat = 0; beat < 3; beat++) {
      const run = beat % 2 ? [...above].reverse() : above
      for (let k = 0; k < 6; k++)
        ev.push([beat + k / 6, run[k % run.length], 0.45, halo, "fig"])
    }
  }
  const b0 = bassOf(bar)[0] ?? (chordOf(bar)[0] ?? 51) - 12
  const root = b0 > 52 ? b0 - 12 : b0
  if (root - 12 >= 28) ev.push([0, root - 12, 2.2, 0.6, "bass"])
  ev.push([0, root, 2.2, 0.55, "bass"])
  tonesInRange(pcs, root + 7, Math.min(root + 22, lo - 2))
    .slice(0, 5)
    .forEach((m, k) => {
      ev.push([0.5 + k * 0.5, m, 1.2, low, "acc"])
    })
  return ev
}
function octavesTexture(bar, ctx, flourish = false) {
  const ev = [],
    notes = melodyOf(bar)
  for (const n of notes) {
    if (n.grace || n.orn) {
      ev.push([n.b, n.top, Math.max(n.d, 0.12), n.grace ? 0.4 : 0.6, "orn"])
      continue
    }
    ev.push(
      [n.b, n.top, n.d + 0.5, 1, "mel"],
      [n.b, n.top - 12, n.d + 0.5, 0.85, "mel"]
    )
    n.with.forEach((w) => {
      if (w !== n.top - 12) ev.push([n.b, w, n.d + 0.5, 0.68, "with"])
    })
  }
  ev.push(...bassOctaves(bar))
  const lowMel = Math.min(127, ...mainNotes(notes).map((n) => n.top - 12))
  const lifted = new Set(
    chordOf(bar).map((m) => {
      const c = m < 55 ? m + 12 : m
      return c >= lowMel - 1 ? c - 12 : c
    })
  )
  lifted.forEach((c) => {
    ev.push([1, c, 0.7, 0.34, "acc"], [2, c, 0.7, 0.3, "acc"])
  })
  // Brillante phrase ends: double chromatic thirds tumble down from above the held note.
  if (flourish && ctx.phraseEnd) {
    const held = mainNotes(notes).find((n) => n.d >= 2)
    if (held)
      ev.push(
        ...doubleChromatic(
          Math.min(held.top + 14, 98),
          held.b + 1,
          1.5,
          -1,
          0.45
        )
      )
  }
  return ev
}
function tremoloTexture(bar) {
  const ev = [],
    notes = melodyOf(bar)
  for (const n of notes) {
    if (n.grace || n.orn) {
      ev.push([n.b, n.top, Math.max(n.d, 0.12), 0.45, "orn"])
      continue
    }
    ev.push(
      [n.b, n.top, n.d + 0.4, 1, "mel"],
      [n.b, n.top - 12, n.d + 0.4, 0.8, "mel"]
    )
  }
  const lowMel = Math.min(84, ...mainNotes(notes).map((n) => n.top - 12))
  const bl = bassOf(bar),
    lo = bl.length ? Math.min(...bl) : (chordOf(bar)[0] ?? 48) - 12
  const tl = lo < 40 ? lo + 12 : lo
  let ch = chordOf(bar)
    .filter((m) => m > tl && m < lowMel - 2)
    .slice(-2)
  if (!ch.length)
    ch = tonesInRange(
      chordPcs(bar),
      tl + 3,
      Math.min(tl + 15, lowMel - 3)
    ).slice(0, 2)
  ev.push([0, lo, 1.5, 0.62, "bass"])
  if (lo - 12 >= 28) ev.push([0, lo - 12, 1.5, 0.5, "bass"])
  for (let k = 1; k < 18; k++) {
    const b = k / 6
    if (k % 2)
      ch.forEach((m) => {
        ev.push([b, m, 0.15, 0.16, "acc"])
      })
    else ev.push([b, tl, 0.15, 0.24, "acc"])
  }
  return ev
}
export const TEXTURES = {
  brillante: (bar, ctx) => octavesTexture(bar, ctx, true),
  dolce: (bar, ctx) =>
    thalberg(bar, ctx, {
      ceiling: 97,
      double: false,
      halo: 0.15,
      harp: true,
      low: 0.2,
      mel: 0.92,
    }),
  // Leggiero: staccato tune with a glint an octave higher on the downbeat, feather-light pp accompaniment.
  leggiero: (bar) => {
    const ev = []
    for (const n of melodyOf(bar)) {
      if (n.grace || n.orn) {
        ev.push([n.b, n.top, 0.12, 0.38, "orn"])
        continue
      }
      ev.push([n.b, n.top, Math.max(0.25, n.d * 0.5), 0.8, "mel"])
      n.with.forEach((w) => {
        ev.push([n.b, w, Math.max(0.25, n.d * 0.5), 0.5, "with"])
      })
      if (n.b === 0 && n.top + 12 <= 96)
        ev.push([n.b, n.top + 12, 0.3, 0.32, "orn"])
    }
    return [...ev, ...accompaniment(bar, 0.75)]
  },
  octaves: (bar, ctx) => octavesTexture(bar, ctx),
  plain: (bar) => [...plainMelody(bar), ...accompaniment(bar)],
  threeHands: (bar, ctx) => thalberg(bar, ctx, { ceiling: 82 }),
  tremolo: (bar) => tremoloTexture(bar),
}

// ── melodic freedom: variation operators on one bar's melody (notes in, notes out; pure) ──
// Used on second statements and repeated phrases only, so every theme is heard plain first.
const orn = (b, d, top) => ({ b, d, grace: false, orn: true, top, with: [] })
const toJson = (n) => ({
  b: n.b,
  d: n.d,
  grace: n.grace,
  orn: n.orn,
  p: n.top,
  with: n.with,
})
const hasGrace = (notes, n) =>
  notes.some((g) => g.grace && Math.abs(g.b + g.d - n.b) < 0.05)
const VARY = {
  // Rubato displacement: the tune arrives an eighth late against the bass, as if sung (syncopation).
  displace(notes) {
    const late = (n) => !n.grace && !n.orn && n.b === 0 && n.d >= 1
    if (!notes.some(late)) return notes
    return notes.map((n) =>
      late(n)
        ? { ...n, b: 0.5, d: n.d - 0.5 }
        : n.grace && n.b < 0
          ? { ...n, b: n.b + 0.5 }
          : n
    )
  },
  // Intervallic expansion: the bar's peak note leaps an octave higher (the old pitch stays inside).
  expand(notes) {
    const main = mainNotes(notes)
    if (!main.length) return notes
    const peak = main.reduce((a, c) => (c.top > a.top ? c : a))
    if (peak.top + 12 > 96) return notes
    return notes.map((n) =>
      n === peak ? { ...n, top: n.top + 12, with: [...n.with, n.top] } : n
    )
  },
  // Wide leaps get a quick diatonic slide into the arrival note (small-note fioriture).
  fill(notes, ctx) {
    const main = mainNotes(notes),
      extra = []
    for (let k = 1; k < main.length; k++) {
      const a = main[k - 1],
        c = main[k]
      if (Math.abs(c.top - a.top) < 5 || c.b - a.b < 1) continue
      const run = scaleBetween(a.top, c.top, ctx.key).slice(-4)
      run.forEach((m, j) => {
        extra.push(orn(c.b - 0.5 + (j * 0.5) / run.length, 0.5 / run.length, m))
      })
    }
    return [...notes, ...extra].sort((x, y) => x.b - y.b)
  },
  // Cadenza-like extension: the bar's long note dissolves into a free run towards the next bar's first note
  // (chord tones out, scale back, chromatic for the last steps); notes it overrides are dropped.
  fioritura(notes, ctx) {
    const held = [...mainNotes(notes)]
      .reverse()
      .find((n) => n.d >= 2 && n.b + 1 < 3)
    if (!held) return notes
    const start = held.b + 1,
      len = Math.min(3, held.b + held.d) - start
    if (len < 0.9) return notes
    const pcs = ctx.chordPcs.length ? ctx.chordPcs : [pcOf(held.top)]
    const target = ctx.nextTop ?? held.top - 5
    const max = Math.floor(len * 8)
    let run
    if (target < held.top) {
      const peak =
        tonesInRange(pcs, held.top + 5, held.top + 12)[0] ?? held.top + 7
      let up = tonesInRange(pcs, held.top + 1, peak - 1)
      let down = scaleBetween(peak, target + 3, ctx.key).filter(
        (m) => m > target + 3
      )
      // too many notes for the time: drop the ascent first, then the top of the descent (keep the peak)
      while (up.length + down.length + 4 > max && up.length) up = up.slice(1)
      while (down.length + 4 > max && down.length) down = down.slice(1)
      run = [...up, peak, ...down, target + 3, target + 2, target + 1]
    } else {
      run = [
        ...scaleBetween(held.top, target - 1, ctx.key).filter(
          (m) => m < target - 1
        ),
        target - 1,
      ].slice(-max)
    }
    const kept = notes.filter(
      (n) => n === held || n.b <= start || n.b >= start + len
    )
    const out = kept.map((n) => (n === held ? { ...n, d: 1 } : n))
    run.forEach((m, k) => {
      out.push(
        orn(start + (k * len) / run.length, len / run.length, Math.min(m, 96))
      )
    })
    return out.sort((x, y) => x.b - y.b)
  },
  // Viennese snap before the beat: main + upper neighbour as two light graces, then the note.
  mordent(notes, ctx) {
    return notes.flatMap((n) => {
      if (
        n.grace ||
        n.orn ||
        n.d < 1 ||
        !Number.isInteger(n.b) ||
        hasGrace(notes, n)
      )
        return [n]
      return [
        orn(n.b - 0.16, 0.08, n.top),
        orn(n.b - 0.08, 0.08, scaleNeighbour(n.top, ctx.key, 1)),
        n,
      ]
    })
  },
  // Turn (gruppetto) after a long note: upper, main, lower in triplet sixteenths, then the main note sings on.
  turn(notes, ctx) {
    return notes.flatMap((n) => {
      if (n.grace || n.orn || n.d < 1.5) return [n]
      const up = scaleNeighbour(n.top, ctx.key, 1),
        dn = scaleNeighbour(n.top, ctx.key, -1)
      return [
        { ...n, d: 0.5 },
        orn(n.b + 0.5, 1 / 6, up),
        orn(n.b + 2 / 3, 1 / 6, n.top),
        orn(n.b + 5 / 6, 1 / 6, dn),
        orn(n.b + 1, n.d - 1, n.top),
      ]
    })
  },
}
function applyVariations(bars, seg, key) {
  if (!seg.vary) return bars
  return bars.map((bar, i) => {
    const ops = seg.vary
      .filter((v) => i >= v.bars[0] && i <= v.bars[1])
      .map((v) => v.op)
    if (!ops.length) return bar
    const next = bars[i + 1],
      nextTop = next ? mainNotes(melodyOf(next))[0]?.top : undefined
    const ctx = { chordPcs: chordPcs(bar), key, nextTop }
    const notes = ops.reduce((acc, op) => VARY[op](acc, ctx), melodyOf(bar))
    return { ...bar, melody: notes.map(toJson), varied: ops }
  })
}

// ── counterpoint: fit a counter-theme into a host strain ──
// Strong-beat (downbeat) counter notes snap to the host chord; any note forming a minor 2nd / major 7th with a
// sounding theme note, or a parallel octave with the theme's top voice, moves to the nearest other chord tone.
const HARSH = new Set([1, 11])
function harmonyAt(bar, b, override) {
  if (override) return [...new Set(override.map(toMidi).map(pcOf))]
  let pcs = chordPcs(bar)
  for (const ch of bar.chordChanges ?? []) {
    if (b < ch.b) continue
    const notes = ch.notes ?? []
    pcs = [
      ...new Set(
        [
          ...(ch.bass ?? notes.slice(0, 1)),
          ...(ch.chordNotes ?? notes.slice(1)),
        ]
          .map(toMidi)
          .map(pcOf)
      ),
    ]
  }
  return pcs
}
function themeAt(bar, b) {
  return mainNotes(melodyOf(bar))
    .filter((n) => n.b <= b + 1e-6 && b < n.b + Math.max(n.d, 0.5) - 1e-6)
    .sort((x, y) => y.b - x.b)
    .flatMap((n) => [n.top, ...n.with])
}
function placeCounter(seg, bars) {
  const perBar = bars.map(() => [])
  ;(seg.counter ?? []).forEach((p, pi) => {
    const tonic = toMidi(p.tonic)
    const list = realise(MOTTO[p.motif], {
      at: p.bar * 3 + (p.beat ?? 0),
      aug: p.aug ?? 1,
      key: p.key,
      tonic,
      trans: p.trans ?? 0,
    })
    if (p.land !== undefined) {
      const last = list.at(-1)
      list.push({
        b: last.b + last.d,
        d: p.landD ?? 2,
        grace: false,
        m: stepPitch(p.key, tonic, p.land),
      })
    }
    for (const x of list) {
      const bi = Math.floor((x.b + 1e-6) / 3)
      if (perBar[bi]) perBar[bi].push({ ...x, b: x.b - bi * 3, pi })
    }
  })
  return perBar
}
function fitCounter(perBar, bars, harmony = {}) {
  let prev = null
  return perBar.map((list, bi) =>
    list.map((c) => {
      if (c.grace) return c
      const bar = bars[bi],
        pcs = harmonyAt(bar, c.b, harmony[bi]),
        theme = themeAt(bar, c.b),
        top = theme[0]
      const strong = Math.abs(c.b) < 1e-6
      const near = tonesInRange(pcs, c.m - 5, c.m + 5).sort(
        (a, z) => Math.abs(a - c.m) - Math.abs(z - c.m) || a - z
      )
      const pool =
        strong && pcs.length && !pcs.includes(pcOf(c.m)) ? near : [c.m, ...near]
      const parallel = (m) =>
        prev &&
        top !== undefined &&
        prev.top !== undefined &&
        prev.m !== m &&
        prev.top !== top &&
        pcOf(prev.m - prev.top) === 0 &&
        pcOf(m - top) === 0
      const ok = (m) =>
        !theme.some((t) => HARSH.has(pcOf(m - t))) && !parallel(m)
      const m = pool.find(ok) ?? pool[0] ?? c.m
      prev = { m, top }
      return { ...c, m, snapped: m !== c.m, strong, theme }
    })
  )
}
// Counter-theme voicing: doubled an octave below when that stays clear of the theme, else an octave above.
function counterEvents(ctr, themeTop, vel = 0.92) {
  const ev = []
  for (const c of ctr) {
    if (c.grace) {
      ev.push([c.b, c.m, c.d, vel * 0.45, "orn"])
      continue
    }
    ev.push([c.b, c.m, c.d + 0.3, vel, "ctr"])
    if (c.m - 12 > themeTop + 2)
      ev.push([c.b, c.m - 12, c.d + 0.3, vel * 0.75, "ctr"])
    else if (c.m + 12 <= 96)
      ev.push([c.b, c.m + 12, c.d + 0.3, vel * 0.68, "ctr"])
  }
  return ev
}

// Grandioso (apotheosis): theme in octaves in the middle, counter-theme in the soprano, deep bass octaves on the
// downbeat and the left hand's sextuplet broken chords filling the space beneath the theme on beats 2-3 (the
// third hand); where the counter rests, a right-hand halo sweeps above the theme instead.
TEXTURES.grandioso = (bar, ctx) => {
  const ev = [],
    pcs = chordPcs(bar),
    notes = melodyOf(bar)
  let lo = 127,
    hi = 0
  for (const n of notes) {
    if (n.grace || n.orn) {
      ev.push([n.b, n.top, Math.max(n.d, 0.12), 0.5, "orn"])
      continue
    }
    lo = Math.min(lo, n.top - 12)
    hi = Math.max(hi, n.top)
    const d = Math.max(n.d, 1) + 0.6
    ev.push([n.b, n.top, d, 1.08, "mel"], [n.b, n.top - 12, d, 0.8, "mel"])
    if (n.d >= 4 && n.top + 12 <= 96) ev.push([n.b, n.top + 12, d, 0.9, "mel"]) // the climax note in triple octaves
    n.with.forEach((w) => {
      if (w !== n.top - 12) ev.push([n.b, w, d, 0.6, "with"])
    })
  }
  if (lo === 127) lo = 58
  const ctr = ctx.counter ?? []
  ev.push(...counterEvents(ctr, hi))
  const list = bassOf(bar),
    low = list.length ? Math.min(...list) : (chordOf(bar)[0] ?? 51) - 12
  const root = low >= 43 ? low - 12 : low
  ev.push([0, root, 2.4, 0.8, "bass"])
  if (root - 12 >= 26) ev.push([0, root - 12, 2.4, 0.7, "bass"])
  const wave = upDown(tonesInRange(pcs, root + 7, Math.min(root + 26, lo - 1)))
  if (wave.length >= 2)
    for (let k = 0; k < 12; k++)
      ev.push([
        1 + k / 6,
        wave[k % wave.length],
        0.35,
        k % 6 ? 0.26 : 0.34,
        "fig",
      ])
  if (!ctr.some((c) => !c.grace)) {
    const halo = upDown(tonesInRange(pcs, hi + 3, Math.min(hi + 22, 98)))
    if (halo.length >= 2)
      for (let k = 0; k < 12; k++)
        ev.push([k / 4, halo[k % halo.length], 0.4, 0.2, "fig"])
  }
  return ev
}
// W4 intro: the F-F-C fanfare in triple octaves, the counter (motto A in Bb) ringing out above it.
TEXTURES.fanfare = (bar, ctx) => {
  const ev = []
  for (const n of melodyOf(bar)) {
    if (n.grace || n.orn) {
      ev.push([n.b, n.top, 0.12, 0.4, "orn"])
      continue
    }
    if (n.with.length)
      ev.push(
        [n.b, n.top, n.d + 0.3, 0.85, "mel"],
        ...n.with.map((w) => [n.b, w, n.d + 0.3, 0.6, "with"])
      )
    else
      ev.push(
        [n.b, n.top, n.d + 0.3, 0.9, "mel"],
        [n.b, n.top - 12, n.d + 0.3, 0.8, "mel"],
        [n.b, n.top - 24, n.d + 0.3, 0.62, "bass"]
      )
  }
  return [...ev, ...counterEvents(ctx.counter ?? [], 72, 0.8)]
}
// W3 intro as a bass recitative: the chromatic line (motto B mirrored) two octaves down in octaves over
// Strauss's pedal, his chords held softly above it.
TEXTURES.bassRecit = (bar) => {
  const ev = [],
    melPcs = mainNotes(melodyOf(bar)).map((n) => pcOf(n.top))
  bassOf(bar)
    .slice(0, 1)
    .filter((m) => !melPcs.includes(pcOf(m)))
    .forEach((m) => {
      ev.push([0, m - 12, 2.8, 0.36, "bass"])
    })
  for (const n of mainNotes(melodyOf(bar))) {
    const m = n.top - 24
    ev.push(
      [n.b, m, n.d + 0.3, 0.8, "mel"],
      [n.b, m - 12, n.d + 0.3, 0.6, "mel"]
    )
  }
  const ch = chordOf(bar).map((m) => m + 12)
  ch.forEach((m) => {
    ev.push([0.02, m, 1.8, 0.2, "acc"], [2, m, 0.9, 0.14, "acc"])
  })
  return ev
}

// ── composed passages: written on one continuous beat line, then cut into bars ──
function canvas() {
  const ev = [],
    tags = []
  const c = {
    ch(b, ps, d, v, role = "acc", roll = 0) {
      ps.forEach((p, k) => {
        ev.push([b + k * roll, toMidi(p), d, v, role])
      })
      return c
    },
    ev,
    // Harp halo: rising and falling sweeps, four notes per beat.
    harp(from, beats, notes, v) {
      const wave = upDown(notes.map(toMidi))
      for (let k = 0; k < beats * 4; k++)
        ev.push([from + k / 4, wave[k % wave.length], 0.7, v, "fig"])
      return c
    },
    // A realised motif; dbl adds a parallel octave (+12 / -12).
    line(notes, v, role = "mel", dbl = 0) {
      for (const x of notes) {
        if (x.grace) {
          ev.push([x.b, x.m, x.d, v * 0.5, "orn"])
          continue
        }
        // the upper line of an octave pair leads
        ev.push([x.b, x.m, x.d, dbl > 0 ? v * 0.8 : v, role])
        if (dbl) ev.push([x.b, x.m + dbl, x.d, dbl > 0 ? v : v * 0.8, role])
      }
      return c
    },
    n(b, p, d, v, role = "mel") {
      ev.push([b, toMidi(p), d, v, role])
      return c
    },
    raw(list) {
      ev.push(...list)
      return c
    },
    tag(motif, form, key, notes) {
      tags.push({
        form,
        key,
        motif,
        notes: notes.filter((x) => !x.grace).map((x) => [x.b, x.m]),
      })
      return c
    },
    tags,
    // Measured tremolo: alternate the low and high sets `rate` times per beat, velocity ramping v0 -> v1.
    trem(from, to, low, high, v0, v1, rate = 6) {
      const steps = Math.round((to - from) * rate)
      for (let k = 0; k < steps; k++) {
        const v = v0 + (v1 - v0) * (k / steps)
        ;(k % 2 ? high : low).forEach((p) => {
          ev.push([from + k / rate, toMidi(p), 1.2 / rate, v, "acc"])
        })
      }
      return c
    },
  }
  return c
}
function cut(c, lengths, stretch = []) {
  let start = 0
  const bars = lengths.map((len, i) => {
    const end = start + len,
      first = i === 0,
      last = i === lengths.length - 1
    const inBar = (b) => (first || b >= start) && (last || b < end)
    const bar = {
      beats: len,
      ev: c.ev.filter(([b]) => inBar(b)).map(([b, ...r]) => [b - start, ...r]),
      marks: c.tags.flatMap((tg, k) =>
        tg.notes
          .filter(([b]) => inBar(b))
          .map(([b, m]) => ({ b: b - start, m, tag: k }))
      ),
      stretch: stretch[i] ?? 1,
    }
    start = end
    return bar
  })
  return { bars, tags: c.tags }
}
const M = midi
export const PASSAGES = {
  // Nocturne cadenza (Chopin's manner; the key and the Bb7 are those of his Op. 9 No. 2), made only of what the
  // Preludio just said. Over a wide nocturne arpeggio on Bb7, motto A is sung dolce an octave up (its Bb5
  // answers the Ab5 the Preludio left hanging). Motto B becomes a rising fioritura to the top Bb, a chromatic
  // line falls away under that Bb as a pedal, and motto A's neighbour cell C-Bb-Ab-Bb turns three times,
  // slowing, onto the theme's own Bb/G and the waltz pickup on beat 2.5, like W1's own upbeat.
  cadenza() {
    const c = canvas(),
      key = "Eb"
    // Left hand: nocturne broken chords on Bb7 (bass held under the pedal, the rest rising and falling).
    const arp = [
      ["Bb1", "bass", 0.4, 6],
      ["F2", "fig", 0.17, 1.5],
      ["D3", "fig", 0.16, 1.5],
      ["Ab3", "fig", 0.17, 1.5],
      ["F3", "fig", 0.14, 1.5],
      ["D3", "fig", 0.13, 1.5],
    ]
    for (const bar of [0, 3])
      arp.forEach(([p, role, v, d], k) => {
        c.n(bar + k * 0.5, p, d, bar ? v * 0.9 : v, role)
      })
    // Motto A, cantabile, with a Chopin turn on its long Bb.
    const a = realise(MOTTO.A, { at: 1, key, tonic: M("Eb6") })
    c.line(a, 0.5).tag("A", "nocturne cantabile over a Bb7 arpeggio", key, a)
    ;[
      ["C6", 2.2],
      ["Bb5", 2.32],
      ["A5", 2.44],
      ["Bb5", 2.56],
    ].forEach(([p, b]) => {
      c.n(b, p, 0.12, 0.3, "orn")
    })
    // Motto B as a rising fioritura (leggierissimo), to the top Bb; fresh Bb7 under it.
    c.ch(7, ["Bb1", "F2", "Ab2", "D3"], 4.5, 0.28, "bass", 0.06)
    const b = realise(MOTTO.B, { at: 7, aug: 1 / 7, key, tonic: M("Eb6") })
    c.line(b, 0.4).tag("B", "nocturne fioritura, rising to the top Bb", key, b)
    c.n(8.3, "Bb6", 0.4, 0.36, "orn")
    // Pedal fioritura: the top Bb flickers above a chromatic line falling A6 -> Bb5. Gaps are wide at both ends
    // and narrow in the middle (unhurried start, quick middle, easing off), about 4:1, over 3.6 beats.
    const line = Array.from({ length: 12 }, (_, k) => M("A6") - k)
    const notes = line.flatMap((m) => [M("Bb6"), m])
    const gaps = notes
      .slice(1)
      .map((_, k) => 1 + 0.6 * Math.cos((2 * Math.PI * k) / (notes.length - 2)))
    const unit = 3.6 / gaps.reduce((x, y) => x + y, 0)
    let at = 8.75
    notes.forEach((m, k) => {
      const v = 0.42 - (0.14 * k) / (notes.length - 1)
      c.raw([[at, m, 0.2, m === M("Bb6") ? v * 0.75 : v, "orn"]])
      at += (gaps[k] ?? 0) * unit
    })
    // Motto A's neighbour cell, three turns, poco rallentando, over a soft low Bb octave; then a breath.
    c.n(12.5, "Bb1", 5, 0.26, "bass").n(12.5, "Bb2", 5, 0.22, "bass")
    at = 12.6
    ;[0.15, 0.18, 0.22].forEach((step, turn) => {
      ;["C6", "Bb5", "Ab5", "Bb5"].forEach((p, k) => {
        c.n(at + k * step, p, step * 1.4, 0.32 - turn * 0.035, "orn")
      })
      at += 4 * step
    })
    c.ch(15.5, ["Bb5", "G5"], 1.6, 0.34, "mel").ch(
      17.5,
      ["Bb4", "G4"],
      0.5,
      0.5,
      "mel"
    )
    return cut(c, [3, 3, 3, 3, 3, 3], [1.14, 1.06, 1, 0.96, 1.1, 1.22])
  },

  // W4-s2 has just climbed Eb-F-G-Ab over Bb7, exactly as motto B. The Ab trembles while motto A enters in
  // the bass (both mottos at once); then motto B, augmented in the bass, climbs on and for the first time
  // breaks past Ab to Bb (V), under rising chords and double chromatic sixths. Ends on the W1 pickup.
  climb() {
    const c = canvas(),
      key = "Eb"
    c.trem(0, 9, ["Bb4", "F5"], ["D5", "Ab5"], 0.2, 0.42)
    const a = realise(MOTTO.A, { at: 3, key, tonic: M("Eb3") })
    c.line(a, 1, "mel", -12).tag(
      "A",
      "in the bass under the trembling Ab (motto A + B at once)",
      key,
      a
    )
    const b = [
      ...realise(MOTTO.B, { at: 9, key, tonic: M("Eb2") }),
      { b: 16, d: 2, grace: false, m: M("Bb2") },
    ]
    b[4].d = 1
    c.line(b, 1.05, "mel", 12).tag(
      "B",
      "augmented in the bass, breaks past Ab to Bb (V)",
      key,
      b
    )
    c.ch(9, ["D5", "F5", "Ab5", "Bb5"], 0.6, 0.42, "fig").ch(
      10,
      ["F5", "Ab5", "Bb5", "D6"],
      0.6,
      0.46,
      "fig"
    )
    c.ch(11, ["Eb5", "G5", "Bb5"], 0.6, 0.5, "fig").ch(
      12,
      ["F5", "A5", "C6", "Eb6"],
      0.5,
      0.52,
      "fig"
    )
    c.raw(doubleChromatic(M("F5"), 12.5, 10 / 8, 1, 0.5, 8, 8, 0.7))
    c.ch(14, ["G5", "Bb5", "Eb6"], 0.8, 0.56, "fig").ch(
      15,
      ["Ab5", "C6", "Eb6", "F6"],
      0.8,
      0.6,
      "fig"
    )
    c.ch(
      16,
      ["F4", "Ab4", "Bb4", "D5", "F5", "Ab5", "Bb5"],
      1.4,
      0.95,
      "mel",
      0.02
    )
    c.ch(17.5, ["Bb4", "G4", "Bb3"], 0.5, 0.92, "mel")
    return cut(c, [3, 3, 3, 3, 3, 3], [1.1, 1.05, 1, 1, 0.98, 1.08])
  },

  // Morendo. Motto A dissolves upward: augmented in the middle (the cadenza's Cb returns as the plagal minor iv),
  // a fragment an octave higher, the neighbour alone two octaves higher; then motto B climbs pp in the high
  // register and its Ab, left hanging since the Preludio, finally falls to G over the tonic. The bass
  // whispers motto A's pickup -> downbeat into a long pedalled Eb chord.
  coda() {
    const c = canvas(),
      key = "Eb"
    const a1 = realise(MOTTO.A, {
      at: 0,
      aug: 2,
      from: 1,
      key,
      tonic: M("Eb5"),
    })
    c.line(a1, 0.55).tag(
      "A",
      "augmented, morendo; Cb returns as the plagal minor iv",
      key,
      a1
    )
    c.n(0, "G4", 2, 0.3, "with")
      .n(5, "G4", 1, 0.28, "with")
      .n(6, "G4", 4, 0.26, "with")
    c.ch(0, ["Eb1", "Eb2"], 6, 0.34, "bass").ch(
      0.2,
      ["Bb2", "G3", "Eb4"],
      5,
      0.14,
      "fig",
      0.08
    )
    c.n(6, "Eb2", 6, 0.26, "bass")
      .ch(6.4, ["Ab3", "C4"], 2.6, 0.13)
      .ch(9, ["Ab3", "Cb4", "Eb4"], 3, 0.14)
    const a2 = realise(MOTTO.A, {
      at: 12,
      aug: 1.5,
      from: 1,
      key,
      to: 5,
      tonic: M("Eb6"),
    })
    c.line(a2, 0.4).tag("A", "fragment an octave higher, thinner", key, a2)
    c.n(12, "Eb2", 6, 0.22, "bass").ch(12.3, ["G3", "Bb3"], 5, 0.1, "fig", 0.1)
    const a3 = realise(MOTTO.A, {
      at: 17.5,
      from: 2,
      key,
      to: 5,
      tonic: M("Eb7"),
    })
    a3[a3.length - 1].d = 2.5
    c.line(a3, 0.28).tag(
      "A",
      "the neighbour alone, two octaves higher, ppp",
      key,
      a3
    )
    const b = [
      ...realise(MOTTO.B, { at: 21, key, tonic: M("Eb6") }),
      { b: 30, d: 9, grace: false, m: M("G6") },
    ]
    ;[0.3, 0.32, 0.34, 0.35, 0.33, 0.3].forEach((v, k) => {
      c.n(b[k].b, b[k].m, b[k].d, v)
    })
    c.tag("B", "high and pp: the Ab finally falls to G over the tonic", key, b)
    c.n(21, "Eb2", 6, 0.2, "bass").ch(
      21.2,
      ["G3", "Bb3", "Eb4"],
      5,
      0.1,
      "fig",
      0.06
    )
    c.n(27, "Eb2", 3, 0.18, "bass").ch(27.1, ["Ab3", "Cb4", "Eb4"], 2.9, 0.13)
    const whisper = [
      { b: 29.5, d: 0.5, grace: false, m: M("Bb1") },
      { b: 30, d: 10, grace: false, m: M("Eb1") },
    ]
    c.n(29.5, "Bb1", 0.5, 0.18, "bass")
      .n(30, "Eb1", 10, 0.26, "bass")
      .tag("A", "pickup -> downbeat whispered in the bass", key, whisper)
    c.ch(
      30.05,
      ["Eb2", "Bb2", "G3", "Eb4", "G4", "Bb4", "Eb5"],
      10,
      0.17,
      "fig",
      0.07
    ).n(30.5, "G5", 8.5, 0.14, "with")
    return cut(
      c,
      [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 8],
      [1, 1, 1.05, 1.1, 1, 1, 1.1, 1, 1, 1.12, 1]
    )
  },

  // Stormy development out of W2-s2's closing G major: motto A turns minor and climbs by thirds, its head
  // notes D - F - A spelling the coming D minor (G minor, Bb minor, then D minor in the bass under a
  // right-hand tremolo); double chromatic minor sixths cascade onto A, W3-s2's dominant.
  development() {
    const c = canvas()
    c.tremD = (from, to, low, high, v0, v1) =>
      c.trem(from, to, low, high, v0 * 0.8, v1 * 0.8, 5)
    c.ch(0, ["G1", "G2"], 1.5, 0.6, "bass")
      .tremD(0.17, 3, ["G2"], ["Bb2", "D3"], 0.22, 0.3)
      .ch(0, ["Bb4", "D5", "G5"], 1, 0.7, "mel")
    const a1 = realise(MOTTO.A, { at: 3, key: "Gm", tonic: M("G5") })
    a1[a1.length - 1].d = 0.5
    c.line(a1, 0.9, "mel", 12).tag(
      "A",
      "G minor, stormy, over tremolo",
      "Gm",
      a1
    )
    c.ch(3, ["G1", "G2"], 1.5, 0.62, "bass").tremD(
      3.17,
      6,
      ["G2"],
      ["Bb2", "D3"],
      0.26,
      0.3
    )
    c.n(6, "D2", 1.5, 0.62, "bass").tremD(
      6.17,
      9,
      ["D3"],
      ["F#3", "C4"],
      0.26,
      0.3
    )
    const a2 = realise(MOTTO.A, { at: 9, key: "Bbm", tonic: M("Bb5") })
    a2[a2.length - 1].d = 0.5
    c.line(a2, 0.94, "mel", 12).tag(
      "A",
      "Bb minor: the sequence climbs a third",
      "Bbm",
      a2
    )
    c.ch(9, ["Bb1", "Bb2"], 1.5, 0.66, "bass").tremD(
      9.17,
      12,
      ["Bb2"],
      ["Db3", "F3"],
      0.28,
      0.32
    )
    c.ch(12, ["F1", "F2"], 1.5, 0.68, "bass").tremD(
      12.17,
      15,
      ["F2"],
      ["A2", "Eb3"],
      0.3,
      0.34
    )
    const a3 = realise(MOTTO.A, { at: 15, key: "Dm", tonic: M("D4") })
    c.line(a3, 0.98, "mel", -12).tag(
      "A",
      "D minor, in the bass (head notes D-F-A spell the new key)",
      "Dm",
      a3
    )
    c.n(15, "D2", 1, 0.5, "bass").tremD(
      15,
      18,
      ["D5", "F5"],
      ["A5", "D6"],
      0.3,
      0.36
    )
    c.n(18, "A1", 1, 0.55, "bass").tremD(
      18,
      21,
      ["C#5", "E5"],
      ["G5", "A5"],
      0.34,
      0.4
    )
    c.ch(21, ["A1", "A2"], 3, 0.7, "bass").tremD(
      21.17,
      24,
      ["A2"],
      ["E3", "A3"],
      0.3,
      0.2
    )
    c.raw(doubleChromatic(M("A6"), 21.4, 17 / 8, -1, 0.75, 8, 8, 0.5))
    return cut(c, [3, 3, 3, 3, 3, 3, 3, 3], [1, 1, 1, 1, 1, 1, 1.03, 1.1])
  },

  // W1-s2 ends on its neighbour figure C-Bb: liquidate it (echo an octave lower), bend Bb to B natural over
  // F minor (Eb -> C minor, a third down), then motto A in C minor over a tremolo; its G7 dies away and its
  // 7th, F, falls to E: the first note of W2-s1, which turns the C minor storm into C major.
  link1() {
    const c = canvas()
    c.ch(0, ["C6", "C5"], 1, 0.62, "mel")
      .ch(1, ["Bb5", "Bb4"], 0.5, 0.5, "mel")
      .ch(2, ["Bb5", "Bb4"], 0.5, 0.46, "mel")
    c.ch(0, ["Eb2", "Eb3"], 2.5, 0.45, "bass")
      .ch(1, ["G3", "Bb3"], 0.4, 0.2)
      .ch(2, ["G3", "Bb3"], 0.4, 0.18)
    c.n(3, "C5", 1, 0.5).n(4, "Bb4", 0.5, 0.42).n(5, "Bb4", 0.5, 0.4)
    c.n(3, "G2", 2.5, 0.4, "bass")
      .ch(4, ["Bb3", "Eb4"], 0.4, 0.17)
      .ch(5, ["Bb3", "Eb4"], 0.4, 0.16)
    c.n(6, "C5", 1, 0.48).n(7, "B4", 1, 0.52).n(8, "C5", 1, 0.5)
    c.n(6, "Ab2", 2.5, 0.42, "bass")
      .ch(7, ["F3", "Ab3"], 0.4, 0.17)
      .ch(8, ["F3", "Ab3"], 0.4, 0.17)
    const cell = [
      [0, "C6"],
      [1, "Bb5"],
      [2, "Bb5"],
      [3, "C5"],
      [4, "Bb4"],
      [5, "Bb4"],
      [6, "C5"],
      [7, "B4"],
      [8, "C5"],
    ].map(([b, p]) => ({ b, m: M(p) }))
    c.tag("A", "head cell liquidated: C-Bb echoed, bent to C-B", "Eb", cell)
    c.n(9, "Ab4", 1, 0.55).n(10, "G4", 1.5, 0.5)
    c.ch(9, ["G1", "G2"], 3, 0.5, "bass").trem(
      9.33,
      12,
      ["B2"],
      ["D3", "F3"],
      0.14,
      0.24
    )
    const a = realise(MOTTO.A, { at: 12, key: "Cm", tonic: M("C5") })
    c.line(a, 0.86, "mel", 12).tag(
      "A",
      "C minor over a tremolo (stormy)",
      "Cm",
      a
    )
    c.ch(12, ["C2", "C3"], 1.5, 0.6, "bass").trem(
      12.17,
      15,
      ["C3"],
      ["Eb3", "G3"],
      0.2,
      0.26
    )
    c.ch(15, ["G1", "G2"], 1.5, 0.65, "bass").trem(
      15.17,
      18,
      ["B2"],
      ["D3", "F3"],
      0.24,
      0.3
    )
    c.ch(18, ["G5", "F5", "D5", "B4"], 3, 0.9, "mel")
      .ch(18, ["G1", "G2"], 3, 0.66, "bass")
      .trem(18.17, 21, ["G2"], ["B2", "D3"], 0.3, 0.1)
    return cut(c, [3, 3, 3, 3, 3, 3, 3], [1, 1.03, 1.08, 1.05, 1, 1, 1.12])
  },

  // W2-s1 ends on C: its neighbour cell C-D-C (A's shape a third lower) bends to C-Db-C, C becomes the 3rd of
  // Ab, motto A sings dolce in the tenor under a harp halo (three hands in miniature), and motto B climbs
  // Eb-Ab-Bb-C so that its stopping note, 4, is Db: the first note of W2-s2.
  link2() {
    const c = canvas()
    c.n(0, "C5", 1, 0.5)
      .n(1, "D5", 1, 0.45)
      .n(2, "C5", 1, 0.48)
      .n(0, "C2", 3, 0.38, "bass")
      .ch(1, ["E3", "G3"], 1.8, 0.15)
    c.n(3, "C5", 1, 0.48)
      .n(4, "Db5", 1, 0.52)
      .n(5, "C5", 0.5, 0.45)
      .n(3, "C2", 3, 0.36, "bass")
      .ch(4, ["Eb3", "Ab3"], 1.8, 0.15)
    const cell = [
      [0, "C5"],
      [1, "D5"],
      [2, "C5"],
      [3, "C5"],
      [4, "Db5"],
      [5, "C5"],
    ].map(([b, p]) => ({ b, m: M(p) }))
    c.tag("A", "neighbour cell C-D-C (W2-s1) bent to C-Db-C", "C", cell)
    const a = realise(MOTTO.A, { at: 6, key: "Ab", tonic: M("Ab4") })
    c.line(a, 0.74).tag("A", "dolce in Ab, tenor under a harp halo", "Ab", a)
    c.ch(6, ["Ab1", "Ab2"], 3, 0.4, "bass").harp(
      6,
      3,
      ["Ab4", "C5", "Eb5", "Ab5", "C6", "Eb6"],
      0.14
    )
    c.n(9, "Eb2", 3, 0.36, "bass").harp(
      9,
      3,
      ["G4", "Bb4", "Db5", "Eb5", "G5", "Bb5"],
      0.14
    )
    const b = realise(MOTTO.B, { at: 12, key: "Ab", to: 4, tonic: M("Ab4") })
    c.line(b, 0.72).tag(
      "B",
      "dolce in Ab: its 4 is Db, W2-s2's first note",
      "Ab",
      b
    )
    c.n(12, "Eb2", 3, 0.36, "bass")
      .ch(13, ["C3", "Ab3"], 1.6, 0.14)
      .harp(12, 3, ["Eb5", "Ab5", "C6", "Eb6"], 0.12)
    c.n(15, "Eb2", 3, 0.34, "bass")
      .ch(16, ["G3", "Db4"], 1.6, 0.14)
      .harp(15, 3, ["Eb5", "G5", "Bb5", "Db6"], 0.12)
    return cut(c, [3, 3, 3, 3, 3, 3], [1, 1.04, 1, 1.03, 1.02, 1.12])
  },
}

// ── strains: transcription bars -> textured bars ──
// Transcription corrections, keyed `${id}/${part}/${index}` (part: bars | ending1 | ending2). The flagged
// readings in the bars this arrangement uses were checked against the harmony and kept, so it is empty.
const OVERRIDES = {}
function strainBars(sec, seg) {
  const part = seg.pass === 1 ? "ending1" : seg.pass === 2 ? "ending2" : null
  const fix = (name) => (bar, k) => ({
    ...bar,
    ...OVERRIDES[`${sec.id}/${name}/${k}`],
  })
  const all = [
    ...sec.bars.map(fix("bars")),
    ...(part ? (sec[part] ?? []).map(fix(part)) : []),
  ]
  const picked = seg.select
    ? seg.select.flatMap(([a, z]) => all.slice(a, z + 1))
    : all
  return picked.slice(0, seg.barsLimit ?? Infinity)
}
function textureAt(seg, i) {
  if (typeof seg.texture === "string") return seg.texture
  return seg.texture.reduce(
    (name, [from, t]) => (i >= from ? t : name),
    seg.texture[0][1]
  )
}
function renderStrain(sec, seg) {
  const bars = applyVariations(strainBars(sec, seg), seg, sec.key)
  const counter = seg.counter
    ? fitCounter(placeCounter(seg, bars), bars, seg.harmony)
    : null
  const strainTags = seg.tags ?? [],
    n = bars.length
  const tags = [
    ...strainTags.map((tg) => ({
      form: tg.form,
      key: tg.key ?? sec.key,
      motif: tg.motif,
    })),
    ...(seg.counter ?? []).map((p) => ({
      form: p.form,
      key: p.key,
      motif: p.tagAs ?? p.motif,
    })),
  ]
  const out = bars.map((bar, i) => {
    const tex = TEXTURES[textureAt(seg, i)]
    if (!tex) throw new Error(`unknown texture ${textureAt(seg, i)}`)
    const ctx = {
      counter: counter?.[i] ?? [],
      i,
      key: sec.key,
      n,
      phraseEnd: i % 8 === 7 && i !== n - 1,
    }
    let evs = tex(bar, ctx)
    // Mid-bar harmony change: render the bar again on the new chord, keep each half by start beat.
    for (const ch of bar.chordChanges ?? []) {
      const notes = ch.notes ?? []
      const alt = {
        ...bar,
        bass: ch.bass ?? notes.slice(0, 1),
        chordNotes: ch.chordNotes ?? notes.slice(1),
      }
      evs = [
        ...evs.filter(([b]) => b < ch.b),
        ...tex(alt, ctx).filter(([b]) => b >= ch.b),
      ]
    }
    // Pickup bars last only from their first note; partial bars end with their last note.
    const mb = (bar.melody ?? []).map((x) => x.b)
    let beats = 3,
      shift = 0
    if (bar.pickup && mb.length) {
      shift = Math.min(...mb)
      beats = 3 - shift
      evs = evs.filter(([b, , , v]) => b >= shift && v >= 0.35)
    } else if (bar.partial)
      beats = Math.min(
        3,
        Math.max(1, ...(bar.melody ?? []).map((x) => x.b + x.d))
      )
    const marks = []
    strainTags.forEach((tg, k) => {
      if (i < tg.bars[0] || i > tg.bars[1]) return
      for (const x of mainNotes(melodyOf(bar)))
        marks.push({ b: x.b - shift, m: x.top + (tg.shift ?? 0), tag: k })
    })
    const ctr = (counter?.[i] ?? []).filter((c) => !c.grace)
    ctr.forEach((c) => {
      marks.push({ b: c.b - shift, m: c.m, tag: strainTags.length + c.pi })
    })
    const combos = ctr.map((c) => ({
      b: c.b - shift,
      m: c.m,
      snapped: c.snapped,
      strong: c.strong,
      theme: c.theme,
    }))
    return {
      beats,
      combos,
      ev: evs.map(([b, ...r]) => [b - shift, ...r]),
      marks,
      shifted: shift > 0,
      varied: bar.varied,
    }
  })
  return { bars: out, tags }
}

// ── one timeline for the whole piece: tempo, rubato and dynamics ──
// Phrase rubato: press through the first three bars of every four, breathe on the fourth (more on the eighth).
const PHRASE = [1, 0.985, 0.975, 1.04]
// Viennese lilt inside the bar: beat 2 a touch early, beat 3 back in place.
const LILT = [
  [0, 0],
  [1, 0.93],
  [2, 1.98],
  [3, 3],
]
function warp(b) {
  if (b <= 0 || b >= 3) return b
  const k = LILT.findIndex(([x]) => b <= x),
    [x0, y0] = LILT[k - 1],
    [x1, y1] = LILT[k]
  return y0 + ((b - x0) * (y1 - y0)) / (x1 - x0)
}
// number | [from, to] over the segment | [[barIndex, value], ...] piecewise-linear anchors.
function interp(spec, i, span) {
  if (typeof spec === "number") return spec
  if (typeof spec[0] === "number")
    return spec[0] + ((spec[1] - spec[0]) * i) / Math.max(1, span - 1)
  if (i <= spec[0][0]) return spec[0][1]
  for (let k = 1; k < spec.length; k++) {
    const [x0, y0] = spec[k - 1],
      [x1, y1] = spec[k]
    if (i <= x1) return y0 + ((y1 - y0) * (i - x0)) / (x1 - x0)
  }
  return spec.at(-1)[1]
}
// One tempo knob for the whole piece: PLAN's bpm values are the relative shape, TEMPO scales all of them
// (1.3 puts the waltzes at ~57-62 bars a minute, Viennese speed). The page derives its title timeline from
// OPENING_BEAT below, so the title still lands on bar 4 whatever this is. A segment may set its own `tempo`
// scale (the coda keeps 1: the apotheosis' final ritardando lands near ♩=100, and the morendo keeps its length).
export const TEMPO = 1.3
// segment: strain { id, texture, pass?, select?, barsLimit?, vary?, counter?, harmony?, tags? }
//          or passage { passage }; both { label, bpm, dyn, dynSpan?, strict?, rubato?, lilt?, swell?, lastRit? }
//          and, for the live score only, { heading?, words? }: the word its tempo mark opens with, and
//          expression words under the staff as [barIndex, word]. Neither touches the recording.
// `score` is what the title screen's live score draws (melody.mjs -> lib/intro/melody.ts); `events` alone
// feed the MIDI file, so the recording does not depend on it.
//   melody   [timeSec, midi, beats, durSec, vel, "mel" | "orn"]  the right hand's tune and its ornaments
//   bars     [timeSec, bpm]                                the bar lines, with the bar's written tempo: the
//                                                          plan's, and the closing bar's ritardando. An inner
//                                                          bar's agogic stretch, the phrase rubato and the lilt
//                                                          are playing, not writing, so they stay out.
//   bass     timeSec                                       downbeat basses: where a pianist changes pedal
//   phrases  [fromSec, toSec]                              a strain's four-bar phrases
//   segments [timeSec, key | null, bpm, heading | null]    each plan segment's key and tempo mark
//   words    [timeSec, word]                               the plan's expression words, at their bars
export function render(sections, plan) {
  const byId = new Map(sections.map((s) => [s.id, s]))
  const events = [],
    marks = [],
    score = {
      bars: [],
      bass: [],
      melody: [],
      phrases: [],
      segments: [],
      words: [],
    },
    debug = { combos: [], motifs: [], segments: [], varied: [] }
  let t = 0
  for (const seg of plan) {
    let built
    if (seg.passage) built = PASSAGES[seg.passage]()
    else {
      const sec = byId.get(seg.id)
      if (!sec) throw new Error(`missing section ${seg.id}`)
      built = renderStrain(sec, seg)
    }
    const { bars, tags } = built,
      n = bars.length,
      span = seg.dynSpan ?? n,
      t0 = t
    const motifs = tags.map((tg) => ({ ...tg, notes: [], segment: seg.label }))
    const info = {
      acc: [],
      kind: seg.passage ? "passage" : "strain",
      label: seg.label,
      mel: [],
      sig: [],
      t0,
    }
    marks.push([t, seg.label])
    const scale = seg.tempo ?? TEMPO
    score.segments.push([
      t,
      (seg.passage
        ? tags.find((tag) => tag.key)?.key
        : byId.get(seg.id)?.key) ?? null,
      Math.round(interp(seg.bpm, 0, n) * scale),
      seg.heading ?? null,
    ])
    const words = new Map(seg.words ?? [])
    let phraseStart = t
    bars.forEach((bar, i) => {
      const strict = i < (seg.strict ?? 0)
      let stretch = bar.stretch ?? 1
      if (seg.rubato !== false && !strict)
        stretch *= PHRASE[i % 4] * (i % 8 === 7 ? 1.05 : 1)
      if (i === n - 1) stretch *= seg.lastRit ?? 1
      const beatSec = (60 / (interp(seg.bpm, i, n) * scale)) * stretch
      const swell =
        seg.swell === false
          ? 0
          : 0.07 * Math.sin((Math.PI * ((i % 4) + 0.5)) / 4)
      const dyn = interp(seg.dyn ?? 1, i, span) + swell
      const written =
        (interp(seg.bpm, i, n) * scale) /
        (i === n - 1 ? (bar.stretch ?? 1) * (seg.lastRit ?? 1) : 1)
      score.bars.push([t, Math.round(written * 10) / 10])
      const word = words.get(i)
      if (word) score.words.push([t, word])
      if (i % 4 === 0) phraseStart = t
      const lilt = !!seg.lilt && !strict && bar.beats === 3 && !bar.shifted
      const time = (b) => t + (lilt ? warp(b) : b) * beatSec
      for (const [b, m, d, v, role] of bar.ev) {
        if (!Number.isFinite(m)) continue
        let dd = d,
          vv = v
        if (lilt && role === "acc" && (b === 1 || b === 2))
          dd = Math.min(dd, 0.35) // crisp, detached 2-3 chords
        if (lilt && role === "bass" && b === 0) vv *= 1.12 // buoyant downbeat
        const start = time(b)
        const dur =
          lilt && b >= 0
            ? time(Math.min(b + dd, 3)) -
              start +
              Math.max(0, b + dd - 3) * beatSec
            : dd * beatSec
        const vel = Math.min(MAX_VEL, vv * dyn)
        events.push([start, fold(m), dur, vel])
        if (role === "mel" || role === "orn")
          score.melody.push([start, fold(m), dd, dur, vel, role])
        if (role === "bass" && b === 0) score.bass.push(start)
        if (role === "mel" || role === "ctr") info.mel.push(vel)
        else if (role === "acc" || role === "fig") info.acc.push(vel)
        if (seg.passage) info.sig.push([start - t0, fold(m)])
      }
      for (const mk of bar.marks ?? [])
        motifs[mk.tag].notes.push([time(mk.b), mk.m])
      for (const cb of bar.combos ?? [])
        debug.combos.push({ t: time(cb.b), ...cb, segment: seg.label })
      if (bar.varied) debug.varied.push([seg.label, i, bar.varied.join("+")])
      t += bar.beats * beatSec
      if (!seg.passage && (i % 4 === 3 || i === n - 1))
        score.phrases.push([phraseStart, t])
    })
    info.t1 = t
    debug.motifs.push(...motifs.filter((m) => m.notes.length))
    debug.segments.push(info)
  }
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  // Pickups and ornaments land before their bar's own start: time order, as for events.
  score.melody.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  score.bass.sort((a, b) => a - b)
  return { debug, events, length: t, marks, score }
}

// Sections split across pages share an id: join their bars, keep the later page's endings.
export function mergeSections(pages) {
  const out = []
  for (const s of pages.flatMap((p) => p.sections)) {
    const prev = out.find((o) => o.id === s.id)
    if (prev && s.continuesFromPreviousPage) {
      prev.bars = [...prev.bars, ...s.bars]
      for (const k of ["ending1", "ending2", "endingFine"])
        if (s[k]) prev[k] = s[k]
    } else out.push({ ...s })
  }
  return out
}

// ── the form: one arc ──
// p Preludio -> animato build (W1) -> C minor storm in the link -> leggiero -> dolce centre (W2-s2, Ab)
// -> stormy development + D minor -> brillante F -> fanfare -> Eb climb -> grandioso apotheosis -> morendo.
const F7 = ["F3", "A3", "C4", "Eb4"]
export const PLAN = [
  {
    barsLimit: 11,
    bpm: [
      [0, 100],
      [4, 100],
      [8, 108],
      [9, 104],
      [10, 100],
    ],
    dyn: [
      [0, 0.6],
      [4, 0.6 + 0.8 / 15],
      [8, 0.72],
      [10, 0.9],
    ],
    heading: "Moderato",
    id: "W1-s1",
    label: "Preludio: Waltz 1 (Eb); motto A, then motto B left hanging on Ab",
    lastRit: 1.7,
    pass: 1,
    strict: 4,
    tags: [
      { bars: [0, 2], form: "original", motif: "A" },
      { bars: [8, 10], form: "original, left hanging on Ab (V7)", motif: "B" },
    ],
    texture: [
      [0, "plain"],
      [8, "octaves"],
    ],
  },
  {
    bpm: 84,
    heading: "Cadenza",
    label:
      "Cadenza (nocturne): motto A sung over a Bb7 arpeggio, motto B as fioritura, its neighbour cell",
    passage: "cadenza",
    rubato: false,
    swell: false,
    words: [
      [0, "cantabile"],
      [2, "leggierissimo"],
    ],
  },
  // Animato takes up the climb the Preludio left hanging (b9-10) and completes it through the 2nd ending,
  // instead of restarting W1 from bar 1 (which replayed the Preludio's first 10 bars straight after the cadenza).
  {
    bpm: [
      [0, 132],
      [2, 138],
    ],
    dyn: [
      [0, 0.86],
      [2, 1.1],
      [7, 1],
    ],
    heading: "Animato",
    id: "W1-s1",
    label: "Waltz 1 (Eb), animato: the hanging climb taken up and completed",
    lastRit: 1.08,
    lilt: true,
    pass: 2,
    select: [[8, 15]],
    tags: [
      {
        bars: [0, 2],
        form: "animato with turns, deflected to G major",
        motif: "B",
      },
    ],
    texture: "octaves",
    vary: [
      { bars: [0, 1], op: "turn" },
      { bars: [0, 1], op: "fill" },
      { bars: [2, 2], op: "expand" },
    ],
  },
  {
    barsLimit: 15,
    bpm: 132,
    dyn: [
      [0, 0.9],
      [8, 1.05],
      [10, 1],
      [11, 0.95],
      [12, 0.62],
      [14, 0.72],
    ],
    heading: "Tempo di valse",
    id: "W1-s2",
    label: "Waltz 1, second strain (Eb): ends on A's neighbour C-Bb",
    lastRit: 1.05,
    lilt: true,
    pass: 2,
    texture: [
      [0, "octaves"],
      [12, "leggiero"],
      [14, "octaves"],
    ],
  },
  {
    bpm: [
      [0, 128],
      [3, 118],
      [6, 122],
    ],
    label:
      "Link: C-Bb liquidated, bent to C-B; motto A in C minor (tremolo) -> G7",
    passage: "link1",
    rubato: false,
    swell: false,
  },
  {
    bpm: [
      [0, 136],
      [1, 144],
    ],
    dyn: [
      [0, 0.62],
      [5, 0.82],
      [7, 0.72],
    ],
    heading: "Tempo di valse",
    id: "W2-s1",
    label: "Waltz 2 (C), leggiero: A's neighbour a third lower",
    lastRit: 1.15,
    lilt: true,
    pass: 2,
    tags: [
      {
        bars: [0, 0],
        form: "Strauss's own: neighbour E-F-E a third lower",
        motif: "A",
      },
    ],
    texture: "leggiero",
    vary: [{ bars: [5, 5], op: "fill" }],
    words: [[0, "leggiero"]],
  },
  {
    bpm: [
      [0, 112],
      [5, 100],
    ],
    label:
      "Link: C-D-C bent to C-Db-C; motto A dolce in Ab; motto B climbs to Db",
    passage: "link2",
    rubato: false,
    swell: false,
    words: [[1, "dolce"]],
  },
  {
    bpm: [
      [0, 112],
      [8, 114],
      [11, 118],
      [15, 116],
      [18, 120],
    ],
    dyn: [
      [0, 0.62],
      [7, 0.6],
      [8, 0.7],
      [11, 0.9],
      [12, 1],
      [13, 0.66],
      [14, 0.6],
      [15, 0.95],
      [18, 1.05],
    ],
    heading: "Tempo di valse",
    id: "W2-s2",
    label: "Waltz 2, second strain (Ab), dolce: the lyrical centre",
    lastRit: 1.15,
    lilt: true,
    pass: 2,
    texture: "dolce",
    vary: [
      { bars: [7, 7], op: "fioritura" },
      { bars: [14, 14], op: "fioritura" },
    ],
    words: [[0, "dolce"]],
  },
  {
    bpm: [
      [0, 134],
      [5, 144],
      [7, 138],
    ],
    label:
      "Development: motto A stormy, by thirds (G minor, Bb minor, D minor in the bass) -> A",
    passage: "development",
    rubato: false,
    swell: false,
  },
  {
    bpm: 142,
    dyn: [
      [0, 1.05],
      [1, 0.78],
      [5, 0.9],
      [8, 0.85],
      [9, 0.95],
      [11, 0.8],
    ],
    heading: "Tempestoso",
    id: "W3-s2",
    label: "Waltz 3, second strain (D minor), tempestoso",
    lastRit: 1.2,
    lilt: true,
    pass: 2,
    select: [
      [0, 8],
      [14, 16],
    ],
    texture: "tremolo",
    vary: [{ bars: [5, 6], op: "displace" }],
  },
  {
    bpm: [
      [0, 116],
      [4, 104],
    ],
    dyn: [0.62, 0.55],
    heading: "Recitativo",
    id: "W3-intro",
    label:
      "Link: W3 intro, chromatic E-D-C-B-Bb in the bass (motto B mirrored) -> C7",
    lastRit: 1.35,
    rubato: false,
    tags: [
      {
        bars: [0, 4],
        form: "mirrored, chromatic, as a bass recitative",
        motif: "B",
        shift: -24,
      },
    ],
    texture: "bassRecit",
  },
  {
    bpm: 144,
    dyn: [
      [0, 0.62],
      [8, 0.55],
      [9, 1],
      [16, 1],
    ],
    heading: "Brillante",
    id: "W3-s1",
    label: "Waltz 3 (F), brillante: its head is motto B mirrored",
    lastRit: 1.12,
    lilt: true,
    select: [
      [0, 8],
      [17, 24],
    ],
    tags: [{ bars: [1, 2], form: "mirrored (W3 head: 5 4 | 3 2)", motif: "B" }],
    texture: "brillante",
    vary: [
      { bars: [8, 8], op: "fioritura" },
      { bars: [9, 10], op: "fill" },
      { bars: [12, 12], op: "turn" },
    ],
  },
  {
    bpm: 132,
    counter: [
      {
        bar: 1,
        form: "in Bb above the F fanfare (counterpoint)",
        key: "Bb",
        motif: "A",
        tonic: "Bb5",
      },
    ],
    dyn: [0.95, 1],
    harmony: { 0: F7, 1: F7, 2: F7 },
    id: "W4-intro",
    label: "Waltz 4 intro (F): fanfare + motto A in Bb in counterpoint",
    rubato: false,
    texture: "fanfare",
  },
  {
    bpm: 144,
    dyn: [
      [0, 0.62],
      [8, 0.7],
      [12, 0.98],
      [16, 0.9],
    ],
    heading: "Animato",
    id: "W4-s1",
    label: "Waltz 4 (Bb), animato: varied repeat",
    lastRit: 1.05,
    lilt: true,
    pass: 2,
    texture: "octaves",
    vary: [
      { bars: [9, 10], op: "turn" },
      { bars: [11, 11], op: "mordent" },
    ],
  },
  {
    barsLimit: 13,
    bpm: [
      [0, 138],
      [10, 134],
      [12, 124],
    ],
    dyn: [
      [0, 0.98],
      [3, 0.9],
      [8, 0.85],
      [10, 1],
      [12, 1.1],
    ],
    heading: "Tempo di valse",
    id: "W4-s2",
    label: "Waltz 4, second strain (Eb): its Eb-F-G-Ab climb is motto B",
    lastRit: 1.35,
    lilt: true,
    pass: 2,
    tags: [
      {
        bars: [10, 12],
        form: "Strauss's own, same pitches as W1 b9-11",
        motif: "B",
      },
    ],
    texture: "threeHands",
    vary: [{ bars: [4, 6], op: "turn" }],
  },
  {
    bpm: [
      [0, 126],
      [5, 118],
    ],
    label:
      "Link: motto A in the bass under the trembling Ab; motto B breaks through to Bb7",
    passage: "climb",
    rubato: false,
    swell: false,
  },
  {
    bpm: [
      [0, 112],
      [8, 116],
      [10, 108],
      [12, 112],
      [15, 100],
    ],
    counter: [
      {
        bar: 0,
        form: "W3 head (B mirrored) over the motto A bars",
        key: "Eb",
        land: 0,
        motif: "W3",
        tagAs: "B",
        tonic: "Eb5",
      },
      {
        bar: 4,
        form: "W3 head on the dominant",
        key: "Bb",
        land: 0,
        motif: "W3",
        tagAs: "B",
        tonic: "Bb5",
      },
      {
        bar: 8,
        form: "W3 head against the climb (B and its mirror at once)",
        key: "Eb",
        land: 0,
        motif: "W3",
        tagAs: "B",
        tonic: "Eb6",
      },
      {
        bar: 12,
        form: "W3 head over the closing climb; Ab rises, unresolved",
        key: "Eb",
        land: -3,
        landD: 3,
        motif: "W3",
        tagAs: "B",
        tonic: "Eb6",
        trans: -5,
      },
    ],
    dyn: [
      [0, 1.05],
      [8, 1.1],
      [10, 1.2],
      [14, 1.15],
      [15, 0.62],
    ],
    heading: "Grandioso",
    id: "W1-s1",
    label:
      "Apotheosis: Waltz 1 in three hands + W3 head (motto B mirrored) in counterpoint",
    lastRit: 1.3,
    lilt: true,
    pass: 1,
    tags: [
      { bars: [0, 2], form: "grandioso, three hands", motif: "A" },
      { bars: [8, 10], form: "grandioso, against its own mirror", motif: "B" },
    ],
    texture: "grandioso",
  },
  {
    bpm: [
      [0, 92],
      [3, 86],
      [6, 78],
      [9, 70],
      [10, 60],
    ],
    label:
      "Coda, morendo: motto A dissolves upward; motto B's Ab finally falls to G",
    passage: "coda",
    rubato: false,
    swell: false,
    tempo: 1,
    words: [[0, "morendo"]],
  },
]

// Seconds per beat at the opening (bars 1-4 are strict): the page's title timeline (--beat, --bar) comes from here.
export const OPENING_BEAT = 60 / (interp(PLAN[0].bpm, 0, 1) * TEMPO)

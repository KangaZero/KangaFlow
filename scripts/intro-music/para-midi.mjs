// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// PARA → Standard MIDI File (type 0), sample-accurate to the browser clock so visuals stay in sync.
// usage: node para-midi.mjs <out.mid> [cc=value ...]   e.g. 20=54 → CC20 (Salamander string resonance) at tick 0
import { readFileSync, writeFileSync } from "node:fs"
import { mergeSections, PLAN, render } from "./paraphrase.mjs"

const PPQ = 960
const US_PER_QN = 500_000 // 120 bpm → 1 tick = 1/1920 s; tempo only sets the tick↔second scale
const TICKS_PER_SEC = (PPQ * 1_000_000) / US_PER_QN
const MAX_VEL = 1.25
const TAIL_SEC = 4 // EOT padding (sfizz_render ignores it; kept for other players)

// The browser plays velocity as linear gain. SFZ grands also pick a *sample layer* from MIDI velocity,
// so a gentle curve (exponent 0.7) keeps median notes in mp layers instead of pp.
const toMidiVel = (v) =>
  Math.max(
    1,
    Math.min(127, Math.round(127 * (Math.min(v, MAX_VEL) / MAX_VEL) ** 0.7))
  )
const tick = (sec) => Math.round(sec * TICKS_PER_SEC)

const vlq = (value) => {
  const out = [value & 0x7f]
  for (let n = value >> 7; n > 0; n >>= 7) out.unshift((n & 0x7f) | 0x80)
  return out
}

const pages = [2, 3, 4, 5].map((n) =>
  JSON.parse(
    readFileSync(new URL(`./score/page${n}.json`, import.meta.url), "utf8")
  )
)
const { events, length } = render(mergeSections(structuredClone(pages)), PLAN)

// A re-struck pitch must silence the earlier note first, or that note's later Note Off would cut the new one.
const msgs = [] // [tick, order(0 = off/cc, 1 = on), bytes]
for (const arg of process.argv.slice(3)) {
  const [cc, value] = arg.split("=").map(Number)
  if (
    !(
      Number.isInteger(cc) &&
      Number.isInteger(value) &&
      cc >= 0 &&
      cc < 120 &&
      value >= 0 &&
      value <= 127
    )
  )
    throw new Error(`bad CC arg: ${arg}`)
  msgs.push([0, 0, [0xb0, cc, value]]) // before any note: an SFZ reads it as the controller's starting value
}
const active = new Map() // pitch → index of its pending off in msgs
for (const [start, pitch, dur, vel] of events) {
  const on = tick(start),
    off = Math.max(on + 1, tick(start + dur))
  const pending = active.get(pitch)
  if (pending !== undefined && msgs[pending][0] > on) msgs[pending][0] = on
  msgs.push([on, 1, [0x90, pitch, toMidiVel(vel)]])
  active.set(pitch, msgs.push([off, 0, [0x80, pitch, 0]]) - 1)
}
msgs.sort((a, b) => a[0] - b[0] || a[1] - b[1])

const body = [
  0x00,
  0xff,
  0x51,
  0x03,
  (US_PER_QN >> 16) & 0xff,
  (US_PER_QN >> 8) & 0xff,
  US_PER_QN & 0xff,
]
let last = 0
for (const [t, , bytes] of msgs) {
  body.push(...vlq(t - last), ...bytes)
  last = t
}
body.push(...vlq(Math.max(0, tick(length + TAIL_SEC) - last)), 0xff, 0x2f, 0x00)

const u32 = (n) => [
  (n >>> 24) & 0xff,
  (n >>> 16) & 0xff,
  (n >>> 8) & 0xff,
  n & 0xff,
]
const header = [
  0x4d,
  0x54,
  0x68,
  0x64,
  ...u32(6),
  0,
  0,
  0,
  1,
  PPQ >> 8,
  PPQ & 0xff,
]
const track = [0x4d, 0x54, 0x72, 0x6b, ...u32(body.length), ...body]
writeFileSync(
  process.argv[2] ?? "para.mid",
  Uint8Array.from([...header, ...track])
)

const vels = events.map((e) => toMidiVel(e[3])).sort((a, b) => a - b)
console.log({
  midiVel: {
    p5: vels[Math.floor(vels.length * 0.05)],
    p50: vels[vels.length >> 1],
    p95: vels[Math.floor(vels.length * 0.95)],
  },
  notes: events.length,
  seconds: +length.toFixed(2),
})

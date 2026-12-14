// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// Synthetic stereo hall impulse response (float32 WAV): pre-delay, sparse early reflections,
// then decorrelated noise whose highs die faster than its lows, like air and soft surfaces absorbing treble.
// usage: node make-ir.mjs <out.wav> [rt60Low=2.3] [rt60High=1.1]
import { writeFileSync } from "node:fs"

const RATE = 48_000
const [out = "hall-ir.wav", rtLowArg = "2.3", rtHighArg = "1.1"] =
  process.argv.slice(2)
const RT_LOW = Number(rtLowArg),
  RT_HIGH = Number(rtHighArg)
const PRE_DELAY = 0.018,
  LENGTH = RT_LOW * 1.3
const N = Math.round(LENGTH * RATE)

// mulberry32: seeded, so every render uses the identical room
const rng = (seed) => {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const channel = (seed, earlyTaps) => {
  const rand = rng(seed),
    buf = new Float32Array(N)
  const lpCoef = Math.exp((-2 * Math.PI * 1800) / RATE) // one-pole split near 1.8 kHz
  let lp = 0
  for (let i = 0; i < N; i++) {
    const t = i / RATE - PRE_DELAY
    if (t < 0) continue
    const noise = rand() * 2 - 1
    lp = lpCoef * lp + (1 - lpCoef) * noise
    const high = noise - lp
    const fadeIn = Math.min(1, t / 0.06) // diffuse tail builds up over ~60 ms
    buf[i] =
      fadeIn *
      (lp * 2.2 * Math.exp((-6.91 * t) / RT_LOW) +
        high * 0.5 * Math.exp((-6.91 * t) / RT_HIGH))
  }
  for (const [ms, gain] of earlyTaps)
    buf[Math.round((PRE_DELAY + ms / 1000) * RATE)] += gain
  return buf
}

const left = channel(0x5eed1, [
  [0, 0.9],
  [11, 0.42],
  [23, 0.3],
  [37, 0.22],
  [52, 0.16],
])
const right = channel(0x5eed2, [
  [0, 0.9],
  [14, 0.4],
  [27, 0.28],
  [41, 0.2],
  [58, 0.15],
])

const energy = Math.sqrt([...left, ...right].reduce((s, x) => s + x * x, 0))
const data = Buffer.alloc(N * 8)
for (let i = 0; i < N; i++) {
  data.writeFloatLE(left[i] / energy, i * 8)
  data.writeFloatLE(right[i] / energy, i * 8 + 4)
}

const header = Buffer.alloc(44)
header.write("RIFF", 0)
header.writeUInt32LE(36 + data.length, 4)
header.write("WAVE", 8)
header.write("fmt ", 12)
header.writeUInt32LE(16, 16)
header.writeUInt16LE(3, 20) // 3 = IEEE float
header.writeUInt16LE(2, 22)
header.writeUInt32LE(RATE, 24)
header.writeUInt32LE(RATE * 8, 28)
header.writeUInt16LE(8, 32)
header.writeUInt16LE(32, 34)
header.write("data", 36)
header.writeUInt32LE(data.length, 40)
writeFileSync(out, Buffer.concat([header, data]))
console.log({ out, RT_HIGH, RT_LOW, seconds: +LENGTH.toFixed(2) })

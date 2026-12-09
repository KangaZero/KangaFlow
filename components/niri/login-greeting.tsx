"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.

import "@/components/niri/login-greeting.css"

import { animate } from "motion/react"
import {
  type Ref,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
} from "react"
import {
  beatStyle,
  counted,
  LoginGreetingMath,
  MATH_BEATS,
  startCountUps,
} from "@/components/niri/login-greeting-math"
import { dayPart, NAME_PLACEHOLDER, splitGreeting } from "@/lib/login-lock"
import { arcAngle, SKY_ARC, SKY_VIEWBOX, skyPosition } from "@/lib/sky-arc"
import { useLocale } from "@/providers/locale-provider"

export type LoginGreetingHandle = {
  /** Plays the greeting and fades it out; resolves when done or skipped. */
  play: () => Promise<void>
  /** Jumps every running beat to its end state (any key / click). */
  skip: () => void
}

// With no entrance motion (reduced motion) the greeting still holds long
// enough to be read before the hand-over.
const STILL_HOLD_MS = 2000
const FADE_OUT_S = 0.3

// Evening stars, fixed so they don't jump between renders. 263 is coprime
// with 1000, so every cx is distinct (and doubles as the key).
const STARS = Array.from({ length: 40 }, (_, i) => ({
  cx: (i * 263) % SKY_VIEWBOX.width,
  cy: (i * 97) % 330,
  r: (i % 3) * 0.6 + 0.6,
}))

// Grapheme split so a combined character never animates as two halves.
const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" })
const splitGraphemes = (text: string): string[] =>
  Array.from(graphemes.segment(text), (s) => s.segment)

/** Resolves after `ms`, or as soon as `signal` aborts. */
function hold(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve()
      return
    }
    const id = window.setTimeout(resolve, ms)
    signal.addEventListener(
      "abort",
      () => {
        window.clearTimeout(id)
        resolve()
      },
      { once: true }
    )
  })
}

/**
 * The time-of-day greeting played over the lock screen's burn-out: the sky
 * arc draws and the sun/moon rides it to the real hour, then the greeting and
 * date rise in. Styling and timing live in login-greeting.css (and the
 * KangaFlow skin); this only renders the final layout and starts / awaits /
 * skips the CSS animations. Driven through a ref so LoginScreen never
 * re-renders its FlameWraps to play it.
 */
export function LoginGreeting({
  name,
  now,
  ref,
}: {
  name: string
  /** Epoch ms; null before mount (the page is prerendered). */
  now: number | null
  ref?: Ref<LoginGreetingHandle>
}): React.JSX.Element {
  const { locale, translate } = useLocale()
  const rootRef = useRef<HTMLDivElement>(null)
  const liveRef = useRef<HTMLParagraphElement>(null)
  const skipRef = useRef(new AbortController())
  // Stops the blueprint's count-ups and writes their final values.
  const finishCountsRef = useRef<(() => void) | null>(null)
  const moonMaskId = useId()

  const date = now === null ? null : new Date(now)
  const hours = date === null ? 12 : date.getHours() + date.getMinutes() / 60
  const part = dayPart(Math.floor(hours))
  const { body, progress } = skyPosition(hours)
  const template = translate(`environment.login.greeting.${part}`)
  const lines = splitGreeting(template, name)
  const spoken = template.replace(NAME_PLACEHOLDER, name)
  const nameLetters = splitGraphemes(lines.name)
  const dateLabel =
    date === null
      ? ""
      : date.toLocaleString(locale, {
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          month: "short",
          weekday: "short",
        })

  const play = useCallback(async (): Promise<void> => {
    const root = rootRef.current
    if (!root) return
    const { signal } = skipRef.current
    if (liveRef.current) liveRef.current.textContent = spoken
    root.dataset.envGreeting = "playing"
    // getAnimations() flushes styles, so the CSS entrances are already here.
    const beats = root.getAnimations({ subtree: true })
    const entrances = beats.filter(
      (beat) =>
        beat.effect instanceof KeyframeEffect && beat.effect.target !== root
    )
    // Count only when the entrances run: with reduced motion the labels are
    // already rendered at their final values.
    if (entrances.length > 0)
      finishCountsRef.current = startCountUps(root, locale)
    else await hold(STILL_HOLD_MS, signal)
    // allSettled: a beat cancelled by an unmount must not reject the burn.
    await Promise.allSettled(beats.map((beat) => beat.finished))
    await animate(
      root,
      { opacity: 0 },
      { duration: signal.aborted ? 0 : FADE_OUT_S, ease: "easeIn" }
    )
  }, [spoken, locale])

  const skip = useCallback((): void => {
    const root = rootRef.current
    // Only once it is on screen: the Enter that unlocked reaches the window
    // listener after the phase flipped to "success" and must not skip it.
    if (root?.dataset.envGreeting !== "playing") return
    skipRef.current.abort()
    finishCountsRef.current?.()
    for (const beat of root.getAnimations({ subtree: true })) beat.finish()
  }, [])

  useImperativeHandle(ref, () => ({ play, skip }), [play, skip])
  useEffect(() => () => finishCountsRef.current?.(), [])

  const progressLabel = counted(locale, {
    beat: MATH_BEATS.orbit,
    template: "p = {v}%",
    to: progress * 100,
  })

  return (
    <div
      className="login-greeting"
      data-env-greeting="idle"
      data-part={part}
      ref={rootRef}
      style={{
        "--lg-angle": `${arcAngle(SKY_ARC, progress)}deg`,
        "--lg-n": nameLetters.length,
        "--lg-start": `${SKY_ARC.startDeg}deg`,
        "--lg-stop": progress,
        "--lg-sun-x": `${progress * 100}%`,
      }}
    >
      <div aria-hidden className="lg-wash" data-env-part="greet-wash" />
      <div aria-hidden className="lg-scrim" />
      {date === null ? null : (
        <>
          <svg
            aria-hidden
            className="lg-sky"
            preserveAspectRatio="xMidYMid slice"
            viewBox={`0 0 ${SKY_VIEWBOX.width} ${SKY_VIEWBOX.height}`}
          >
            <defs>
              {/* Crescent: the orb minus an offset disc, so the moon stays
                  see-through over any wallpaper. */}
              <mask id={moonMaskId}>
                <rect fill="white" height="60" width="60" x="-30" y="-30" />
                <circle cx="9" cy="-7" fill="black" r="19" />
              </mask>
            </defs>
            {body === "moon" ? (
              <g>
                {STARS.map((star, i) => (
                  <circle
                    className="lg-star"
                    cx={star.cx}
                    cy={star.cy}
                    data-env-part="greet-star"
                    key={star.cx}
                    r={star.r}
                    style={{ "--i": i }}
                  />
                ))}
              </g>
            ) : null}
            {/* The whole day's path, drawn in full at any hour so the sweep
                always reads; the lit trail on top stops at the sun/moon. */}
            <path
              className="lg-arc-track"
              d={SKY_ARC.path}
              data-env-part="greet-arc-track"
              pathLength={1}
            />
            <path
              className="lg-arc"
              d={SKY_ARC.path}
              data-env-part="greet-arc"
              pathLength={1}
            />
            <LoginGreetingMath progress={progress} />
            <g
              className="lg-pivot"
              transform={`translate(${SKY_ARC.cx} ${SKY_ARC.cy})`}
            >
              <g className="lg-track">
                {/* Blueprint radius: centre → orb, rotating with it. */}
                <line
                  aria-hidden
                  className="lg-m lg-m-dash lg-m-fade lg-m-radius"
                  style={beatStyle(MATH_BEATS.cross)}
                  x2={SKY_ARC.r}
                />
                <g
                  className="lg-radius"
                  transform={`translate(${SKY_ARC.r} 0)`}
                >
                  <g className="lg-body" data-env-part="greet-orb">
                    <circle
                      className="lg-orb"
                      mask={body === "moon" ? `url(#${moonMaskId})` : undefined}
                      r="22"
                    />
                  </g>
                  {/* p rides above the orb, counter-rotated upright. */}
                  <g aria-hidden className="lg-orb-label">
                    <text
                      className="lg-m-text lg-m-key lg-m-big"
                      data-env-part="greet-math-key"
                      textAnchor="middle"
                      y={-42}
                      {...progressLabel.attrs}
                    >
                      {progressLabel.text}
                    </text>
                  </g>
                </g>
              </g>
            </g>
          </svg>
          <div aria-hidden className="lg-text">
            <span className="lg-line" data-env-part="greet-line">
              <span className="lg-lead" data-env-part="greet-lead">
                {lines.lead}
              </span>
            </span>
            <span className="lg-line" data-env-part="greet-line">
              <span className="lg-name" data-env-part="greet-name">
                {nameLetters.map((letter, i) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: letters are positional
                    key={i}
                    style={{ "--i": i }}
                  >
                    {letter}
                  </span>
                ))}
              </span>
            </span>
            <span className="lg-date" data-env-part="greet-date">
              {dateLabel}
            </span>
          </div>
          <div aria-hidden className="lg-skip">
            <span data-env-part="greet-skip">
              {translate("environment.login.skipHint")}
            </span>
            <i className="lg-progress" data-env-part="greet-progress" />
          </div>
        </>
      )}
      <p aria-live="polite" className="sr-only" ref={liveRef} />
    </div>
  )
}

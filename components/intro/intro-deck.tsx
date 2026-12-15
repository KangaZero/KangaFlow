"use client"
// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The title screen's music deck: the env media player in the KangaFlow skin,
// playing one piece split into chapters. Native controls throughout
// (modern-web-guidance: slider, toolbar): <input type="range"> for seek and
// volume, the Popover API for the volume and chapter pop-outs (tethered with
// anchor positioning where supported), and a roving tab stop in the transport
// toolbar so it is one Tab stop.

import {
  ListMusic,
  Orbit,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeOff,
} from "lucide-react"
import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  type ToggleEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"

import { AnimatedTooltip } from "@/components/ui/animated-tooltip"
import { formatSecondsToMMSS } from "@/components/widgets/tracks"
import type { IntroMusic } from "@/hooks/use-intro-music"
import { interpolate } from "@/lib/i18n"
import {
  chapterAtIndex,
  chapterIndexAt,
  INTRO_CHAPTERS,
  INTRO_LENGTH,
  nextChapterStart,
  previousChapterStart,
} from "@/lib/intro/music"
import { WIPE_GONE, WIPE_HIDDEN, WIPE_SHOWN } from "@/lib/rebel-motion"
import { playSfx } from "@/lib/sfx/play"
import { useLocale } from "@/providers/locale-provider"

const SAMPLES_URL = "https://github.com/sfzinstruments/SalamanderGrandPiano"
const LOUD_VOLUME = 70

// Meter bands (Hz), low to high: where a piano's energy sits.
const METER_BANDS = [
  [60, 180],
  [180, 400],
  [400, 800],
  [800, 1600],
  [1600, 4000],
] as const satisfies readonly (readonly [number, number])[]
const METER_REST = 0.25

// The chapter list wipes in and slices out on AnimatedTooltip's diagonal. The
// polygons stay in lib/rebel-motion and reach the CSS transition
// (title-intro.css, motion layer) as custom properties.
// Pop-outs sound like the pause menu opening and closing. From the popover's
// own toggle event, so Esc and a click outside are heard as well.
function popSound(event: ToggleEvent<HTMLDivElement>): void {
  playSfx(event.newState === "open" ? "menu-open" : "menu-close")
}

const LIST_WIPE = {
  "--wipe-gone": WIPE_GONE,
  "--wipe-hidden": WIPE_HIDDEN,
  "--wipe-shown": WIPE_SHOWN,
} as const satisfies CSSProperties

type IntroDeckProps = {
  music: IntroMusic
  /** Motion allowed and not paused: the cover meter may move. */
  meterOn: boolean
  /** The ▶ key, so the screen's arrow keys can jump here from Enter. */
  playRef: RefObject<HTMLButtonElement | null>
}

export function IntroDeck({ music, meterOn, playRef }: IntroDeckProps) {
  const { translate } = useLocale()
  const listId = useId()
  const volumeId = useId()
  const [status, setStatus] = useState("")

  const chapterIndex = chapterIndexAt(music.position)
  const chapterTitle = (index: number): string =>
    translate(`intro.chapters.${chapterAtIndex(index).id}`)
  const level =
    music.muted || music.volume <= 0
      ? "off"
      : music.volume < LOUD_VOLUME
        ? "low"
        : "high"

  // Explicit plays from the deck also lift a mute: the visitor asked for
  // sound, so this switches Sound effects on (the mute is that setting).
  function playFrom(seconds?: number): void {
    if (music.muted) music.setMuted(false)
    void music.play(seconds)
  }

  function jumpTo(seconds: number): void {
    playFrom(seconds)
    const index = chapterIndexAt(seconds)
    setStatus(
      interpolate(translate("intro.deck.chapterStatus"), {
        n: index + 1,
        title: chapterTitle(index),
      })
    )
  }

  const keys: readonly DeckKey[] = [
    {
      icon: <Orbit aria-hidden />,
      id: "loop",
      label: translate("mediaPlayer.loop"),
      onPress: () => {
        music.toggleLoop()
        playSfx(music.loop ? "toggle-off" : "toggle-on")
      },
      pressed: music.loop,
    },
    {
      icon: <SkipBack aria-hidden />,
      id: "prev",
      label: translate("intro.deck.previous"),
      onPress: () => jumpTo(previousChapterStart(music.position)),
    },
    {
      icon: music.playing ? <Pause aria-hidden /> : <Play aria-hidden />,
      id: "play",
      // The label swaps, so no aria-pressed (modern-web-guidance: toolbar).
      label: translate(
        music.playing ? "mediaPlayer.pause" : "mediaPlayer.play"
      ),
      onPress: () => (music.playing ? music.pause() : playFrom()),
      primary: true,
    },
    {
      icon: <SkipForward aria-hidden />,
      id: "next",
      label: translate("intro.deck.next"),
      onPress: () => jumpTo(nextChapterStart(music.position)),
    },
    {
      icon:
        level === "off" ? (
          <VolumeOff aria-hidden />
        ) : level === "low" ? (
          <Volume1 aria-hidden />
        ) : (
          <Volume2 aria-hidden />
        ),
      id: "volume",
      label: translate("mediaPlayer.volume"),
      popover: volumeId,
    },
  ]

  return (
    <section
      aria-label={translate("intro.deck.label")}
      className="deck"
      data-playing={music.playing ? "" : undefined}
    >
      <div className="deck-head">
        <Meter
          active={meterOn && music.playing && !music.muted}
          music={music}
        />
        <div className="deck-meta">
          <p className="deck-title">{chapterTitle(chapterIndex)}</p>
          <p className="deck-sub">{translate("intro.deck.subtitle")}</p>
        </div>
        <span aria-hidden="true" className="deck-no">
          {`${String(chapterIndex + 1).padStart(2, "0")}/${INTRO_CHAPTERS.length}`}
        </span>
        {/* Hint above: the chapter list opens to the deck's right. */}
        <AnimatedTooltip label={translate("intro.deck.chapters")} side="top">
          <button
            aria-label={translate("intro.deck.chapters")}
            className="dkey"
            data-pop="list"
            popoverTarget={listId}
            type="button"
          >
            <ListMusic aria-hidden />
          </button>
        </AnimatedTooltip>
      </div>

      <div className="deck-seek">
        <input
          aria-label={translate("mediaPlayer.seek")}
          aria-valuetext={`${formatSecondsToMMSS(music.position)} / ${formatSecondsToMMSS(INTRO_LENGTH)}`}
          className="kf-range"
          max={INTRO_LENGTH}
          min={0}
          onChange={(event) => music.seek(Number(event.currentTarget.value))}
          step={0.1}
          style={{
            "--attr-max": INTRO_LENGTH,
            "--control-value": music.position,
          }}
          type="range"
          value={music.position}
        />
        <span aria-hidden="true" className="deck-ticks">
          {INTRO_CHAPTERS.slice(1).map(({ id, start }) => (
            <i key={id} style={{ "--x": `${(start / INTRO_LENGTH) * 100}%` }} />
          ))}
        </span>
        <div aria-hidden="true" className="deck-time">
          <span>{formatSecondsToMMSS(music.position)}</span>
          <span>{formatSecondsToMMSS(INTRO_LENGTH)}</span>
        </div>
      </div>

      <Transport
        initialIndex={2}
        keys={keys}
        label={translate("intro.deck.transport")}
        playRef={playRef}
      />
      <p className="sr-only" role="status">
        {status}
      </p>

      <div
        className="deck-pop deck-vol"
        id={volumeId}
        onToggle={popSound}
        popover="auto"
      >
        <input
          aria-label={translate("mediaPlayer.volume")}
          aria-valuetext={`${Math.round(music.volume)}%`}
          className="kf-range"
          max={100}
          min={0}
          onChange={(event) =>
            music.setVolume(Number(event.currentTarget.value))
          }
          step={1}
          style={{ "--control-value": music.volume }}
          type="range"
          value={music.volume}
        />
        <output>{Math.round(music.volume)}</output>
      </div>

      <div
        className="deck-pop deck-list"
        id={listId}
        onToggle={popSound}
        popover="auto"
        style={LIST_WIPE}
      >
        <ol>
          {INTRO_CHAPTERS.map(({ id, start }, index) => (
            <li key={id}>
              <button
                aria-current={index === chapterIndex}
                onClick={() => jumpTo(start)}
                type="button"
              >
                <span className="n">{String(index + 1).padStart(2, "0")}</span>
                <span>{chapterTitle(index)}</span>
                <span className="t">{formatSecondsToMMSS(start)}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="deck-credit">
          <a href={SAMPLES_URL} rel="noreferrer" target="_blank">
            {translate("intro.deck.pianoCredit")}
          </a>
        </p>
      </div>
    </section>
  )
}

type DeckKey = {
  id: "loop" | "prev" | "play" | "next" | "volume"
  icon: ReactNode
  label: string
  /** Toggle keys only. */
  pressed?: boolean
  primary?: boolean
} & ({ onPress: () => void } | { popover: string })

const ROVING_KEYS = {
  ArrowLeft: -1,
  ArrowRight: 1,
  End: "last",
  Home: "first",
} as const satisfies Record<string, -1 | 1 | "first" | "last">

function isRovingKey(key: string): key is keyof typeof ROVING_KEYS {
  return Object.hasOwn(ROVING_KEYS, key)
}

/** The transport toolbar: one Tab stop, ←/→/Home/End move between keys. */
function Transport({
  keys,
  label,
  initialIndex,
  playRef,
}: {
  keys: readonly DeckKey[]
  label: string
  initialIndex: number
  playRef: RefObject<HTMLButtonElement | null>
}) {
  const [current, setCurrent] = useState(initialIndex)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (!isRovingKey(event.key)) return
    event.preventDefault()
    const move = ROVING_KEYS[event.key]
    const count = keys.length
    const next =
      move === "first"
        ? 0
        : move === "last"
          ? count - 1
          : (((current + move) % count) + count) % count
    if (next === current) return
    buttons.current[next]?.focus()
    playSfx("menu-move")
  }

  return (
    <div
      aria-label={label}
      className="deck-keys"
      onKeyDown={handleKeyDown}
      role="toolbar"
    >
      {/* Hints below: the volume pop-out opens above its key. */}
      {keys.map((key, index) => (
        <AnimatedTooltip key={key.id} label={key.label} side="bottom">
          <button
            aria-label={key.label}
            aria-pressed={key.pressed}
            className={key.primary ? "dkey primary" : "dkey"}
            data-pop={"popover" in key ? "vol" : undefined}
            onClick={"onPress" in key ? key.onPress : undefined}
            onFocus={() => setCurrent(index)}
            popoverTarget={"popover" in key ? key.popover : undefined}
            ref={(node) => {
              buttons.current[index] = node
              if (key.id === "play") playRef.current = node
            }}
            tabIndex={index === current ? 0 : -1}
            type="button"
          >
            {key.primary
              ? [0, 1, 2].map((k) => (
                  <span
                    aria-hidden="true"
                    className="ring"
                    key={k}
                    style={{ "--k": k }}
                  />
                ))
              : null}
            {key.icon}
          </button>
        </AnimatedTooltip>
      ))}
    </div>
  )
}

/**
 * The cover's five bars, driven by the music itself (an AnalyserNode on the
 * audio graph), so no note data ships with the page. Runs only while music
 * plays and motion is on; otherwise the bars rest.
 */
function Meter({ active, music }: { active: boolean; music: IntroMusic }) {
  const bars = useRef<(HTMLElement | null)[]>([])
  const { analyser } = music

  useEffect(() => {
    const node = analyser.current
    const rest = (): void => {
      for (const bar of bars.current) bar?.style.removeProperty("scale")
    }
    if (!(active && node)) return rest()
    const data = new Uint8Array(node.frequencyBinCount)
    const binHz = node.context.sampleRate / node.fftSize
    const ranges = METER_BANDS.map(([low, high]) => {
      const from = Math.floor(low / binHz)
      return [from, Math.max(from + 1, Math.ceil(high / binHz))] as const
    })
    let frame = 0
    const draw = (): void => {
      frame = requestAnimationFrame(draw)
      node.getByteFrequencyData(data)
      ranges.forEach(([from, to], index) => {
        let sum = 0
        for (let bin = from; bin < to; bin++) sum += data[bin] ?? 0
        const level = Math.min(1, (sum / ((to - from) * 255)) * 1.6)
        bars.current[index]?.style.setProperty(
          "scale",
          `1 ${(METER_REST + (1 - METER_REST) * level).toFixed(3)}`
        )
      })
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      rest()
    }
  }, [active, analyser])

  return (
    <div aria-hidden="true" className="deck-cover">
      {METER_BANDS.map(([low], index) => (
        <i
          key={low}
          ref={(node) => {
            bars.current[index] = node
          }}
        />
      ))}
    </div>
  )
}

> [!IMPORTANT]
> **Human review needed.** AI-generated, unreviewed. See AI_POLICY.md.

# Title screen music

`public/audio/intro-waltz.m4a` is an original concert paraphrase, in the manner
of Liszt's _Soirées de Vienne_, on J. Strauss II, _Wein, Weib und Gesang_
Op. 333 (public domain). It is rendered offline, not recorded:

| File             | Role                                                                              |
| ---------------- | --------------------------------------------------------------------------------- |
| `score/*.json`   | Hand transcription of the public-domain piano edition (pages 2–5)                 |
| `paraphrase.mjs` | The arrangement: pure functions from the score to timed notes, plus chapter marks |
| `para-midi.mjs`  | Notes → Standard MIDI File; extra `cc=value` args are sent at tick 0              |
| `make-ir.mjs`    | A seeded synthetic hall impulse response (identical room on every render)         |
| `render.sh`      | The pipeline: MIDI → sfizz → hall reverb → loudness → AAC into `public/audio/`    |

```sh
./scripts/intro-music/render.sh /path/to/SalamanderGrandPiano/Salamander.sfz
```

If the arrangement changes, update the chapter marks in `lib/intro/music.ts`
(`render().marks` from `paraphrase.mjs`, in seconds) and their titles in
`lib/i18n/{en,ja}.ts` under `intro.chapters`.

## Piano samples

[Salamander Grand Piano V3](https://github.com/sfzinstruments/SalamanderGrandPiano)
by Alexander Holm, licensed
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). A Yamaha C5, played
through [sfizz](https://sfz.tools/sfizz/). Changes: string resonance (CC20) at
54/127, a synthetic hall reverb, and loudness normalisation to −21 LUFS /
−1.5 dBTP. The deck's chapter list credits it on screen.

#!/usr/bin/env bash
# [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
# Re-render the title screen's waltz into public/audio/intro-waltz.m4a.
#   score/*.json → paraphrase.mjs → para-midi.mjs (MIDI) → sfizz (Salamander Grand V3)
#   → synthetic hall (make-ir.mjs) → two-pass linear loudnorm → AAC 128 kbps
# usage: render.sh <path to the Salamander SFZ file> [reverb wet=0.45]
# Needs node, nix (for sfizz), ffmpeg and jq — all in the flake's dev shell except sfizz.
set -euo pipefail

sfz=${1:?usage: render.sh <salamander .sfz> [wet]}
wet=${2:-0.45}
here=$(cd "$(dirname "$0")" && pwd)
out=$here/out
target=$here/../../public/audio/intro-waltz.m4a
mkdir -p "$out"

# -21 LUFS: low enough that ONE static gain stays under the -1.5 dBTP ceiling.
# Above that, loudnorm silently falls back to dynamic compression (pp/ff flatten).
LUFS=-21 TP=-1.5

# 1. Score → MIDI. CC20 = Salamander's string resonance; 54/127 ≈ 85% (default 64).
node "$here/para-midi.mjs" "$out/para.mid" 20=54
node "$here/make-ir.mjs" "$out/hall-ir.wav"

# 2. Offline render: sample-accurate, no realtime voice stealing. No --use-eot:
#    sfizz ignores the end-of-track gap and would cut the last release.
nix shell nixpkgs#sfizz -c sfizz_render --sfz "$sfz" --midi "$out/para.mid" \
  --wav "$out/raw.wav" -s 48000 -p 256 >/dev/null

# 3. Dry + hall. afir's dry/wet are gains, not a mix, so split and mix explicitly.
ffmpeg -hide_banner -loglevel error -y -i "$out/raw.wav" -i "$out/hall-ir.wav" -filter_complex \
  "[0:a]apad=pad_dur=3,asplit=2[d][w];[w][1:a]afir=irnorm=2[r];[d][r]amix=inputs=2:weights=1 $wet:normalize=0:duration=first" \
  -c:a pcm_f32le "$out/mix.wav"

# 4. Two-pass EBU R128, linear, so the dynamics survive.
stats=$(ffmpeg -hide_banner -i "$out/mix.wav" -af "loudnorm=I=$LUFS:TP=$TP:LRA=20:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { jq -r ".$1" <<<"$stats"; }
norm="loudnorm=I=$LUFS:TP=$TP:LRA=20:linear=true:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset)"
gain=$(jq -rn "($LUFS - $(get input_i)) * 100 | round / 100")
linear=$(jq -rn "($(get input_tp) + $gain) <= $TP")
[[ $linear == true ]] || echo "WARN: loudnorm would fall back to dynamic mode; lower LUFS" >&2

# 5. AAC plays everywhere, Safari included.
ffmpeg -hide_banner -loglevel error -y -i "$out/mix.wav" -af "$norm,aresample=48000" -c:a aac -b:a 128k "$target"
echo "$(get input_i) LUFS → $LUFS (gain ${gain} dB, linear=$linear) → $target"

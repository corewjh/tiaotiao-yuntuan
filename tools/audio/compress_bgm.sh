#!/usr/bin/env bash
# M2.13 §1: Re-encode all minigame BGM tracks to MP3 CBR 96 kbps, 44.1 kHz, stereo via ffmpeg (libmp3lame).
# Repeatable: encodes each track to a temp file, verifies CBR/44.1kHz/stereo and duration delta <= 30 ms,
# then atomically replaces the input file.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

if ! command -v ffmpeg >/dev/null 2>&1 || ! command -v ffprobe >/dev/null 2>&1; then
  echo "error: ffmpeg and ffprobe are required" >&2
  exit 1
fi

BGM_FILES=(
  "minigame/audio/bgm_morning.mp3"
  "minigame/subpkg_bgm/bgm_boss.mp3"
  "minigame/subpkg_bgm/bgm_day.mp3"
  "minigame/subpkg_bgm/bgm_dusk.mp3"
  "minigame/subpkg_bgm/bgm_night.mp3"
  "minigame/subpkg_bgm/bgm_title.mp3"
  "minigame/subpkg_side1/bgm_weather.mp3"
  "minigame/subpkg_side2/bgm_flip.mp3"
  "minigame/subpkg_side3/bgm_portal.mp3"
)

# Optional explicit file arguments override the default BGM list.
if [ "$#" -gt 0 ]; then
  BGM_FILES=("$@")
fi

file_size() {
  if stat -f%z "$1" >/dev/null 2>&1; then
    stat -f%z "$1"
  else
    stat -c%s "$1"
  fi
}

probe_stream() {
  ffprobe -v error -select_streams a:0 \
    -show_entries stream=codec_name,bit_rate,sample_rate,channels,duration \
    -of csv=p=0 "$1"
}

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

total_before=0
total_after=0

printf "%-38s %10s %10s %10s %10s\n" "File" "Before (B)" "After (B)" "Delta (B)" "DurDiff(ms)"
for src in "${BGM_FILES[@]}"; do
  if [ ! -f "$src" ]; then
    echo "error: missing BGM file $src" >&2
    exit 1
  fi
  before_bytes="$(file_size "$src")"
  before_dur="$(ffprobe -v error -select_streams a:0 -show_entries stream=duration -of default=nw=1:nk=1 "$src")"

  out="$TMP_DIR/$(basename "$src")"
  ffmpeg -y -v error -i "$src" \
    -map 0:a:0 -map_metadata -1 \
    -c:a libmp3lame -b:a 96k -ar 44100 -ac 2 -compression_level 2 \
    "$out"

  after_bytes="$(file_size "$out")"
  IFS=',' read -r codec sr ch after_dur br <<<"$(probe_stream "$out")"

  if [ "$codec" != "mp3" ] || [ "$sr" != "44100" ] || [ "$ch" != "2" ] || [ "$br" != "96000" ]; then
    echo "error: unexpected output stream for $src: codec=$codec sr=$sr ch=$ch br=$br" >&2
    exit 1
  fi

  dur_diff_ms="$(awk -v a="$before_dur" -v b="$after_dur" 'BEGIN { d = (b - a) * 1000; if (d < 0) d = -d; printf "%.3f", d }')"
  if awk -v d="$dur_diff_ms" 'BEGIN { exit !(d > 30.0) }'; then
    echo "error: duration drift ${dur_diff_ms} ms exceeds 30 ms for $src ($before_dur -> $after_dur)" >&2
    exit 1
  fi

  mv "$out" "$src"
  delta=$((after_bytes - before_bytes))
  total_before=$((total_before + before_bytes))
  total_after=$((total_after + after_bytes))
  printf "%-38s %10d %10d %10d %10s\n" "$src" "$before_bytes" "$after_bytes" "$delta" "$dur_diff_ms"
done

printf "%-38s %10d %10d %10d\n" "TOTAL" "$total_before" "$total_after" "$((total_after - total_before))"

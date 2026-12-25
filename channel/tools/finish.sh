#!/usr/bin/env bash
# From a finished scene to a checked upload file in about two minutes:  bash tools/finish.sh <id> [more ids]
#   1. the label check and the flicker check, side by side. If either complains, it says so and skips the render (FORCE=1 renders anyway).
#   2. render, encode, voice and sound effects (videos/<id>/sounds.json): out/<id>/final.mp4
#   3. out/<id>/sheet.jpg: 16 pictures spread over the video, then the first frame, 0.5 s, 1.5 s and the last frame. Look at it.
#   4. tools/heard.py: are the captions on the voice, and is every word clear? tools/ears.py: does any sound effect sound like something it shouldn't?
# Upload only after it says DONE: each upload link takes one file.
set -uo pipefail
cd "$(dirname "$0")/.."
fail=0
for id in "$@"; do
  o="out/$id"; mkdir -p "$o"
  node tools/render.js "$id" --tags 1 --workers 1 > "$o/tags.log" 2>&1 & a=$!
  node tools/render.js "$id" --flicker 1 --workers 1 > "$o/flicker.log" 2>&1 & b=$!
  wait $a; wait $b
  if ! grep -q "all readable" "$o/tags.log" || ! grep -q "no flicker" "$o/flicker.log"; then
    echo "CHECK $id"; tail -n 6 "$o/tags.log"; tail -n 6 "$o/flicker.log"; fail=1
    [ "${FORCE:-}" = 1 ] || continue
  fi
  if ! { node tools/render.js "$id" --workers 3 && bash tools/mux.sh "$id"; } > "$o/render.log" 2>&1; then
    echo "FAILED $id"; tail -8 "$o/render.log"; fail=1; continue
  fi
  n=$(find "$o/frames" -name 'f*.jpg' | wc -l); t=$(mktemp -d); k=0
  for f in $(for i in $(seq 0 15); do echo $(( (2 * i + 1) * n / 32 )); done) 0 15 45 $((n - 1)); do
    cp "$o/frames/f$(printf %05d "$f").jpg" "$t/$(printf %02d $k).jpg"; k=$((k + 1))
  done
  ffmpeg -hide_banner -loglevel error -y -i "$t/%02d.jpg" -vf "scale=270:-1,tile=8x3:padding=4:color=white" -frames:v 1 "$o/sheet.jpg"; rm -rf "$t"
  python3 tools/heard.py "$id" 2>/dev/null || fail=1
  if grep -q "NO SOUND EFFECTS" "$o/render.log"; then
    echo "CHECK $id: write videos/$id/sounds.json, then: bash tools/mux.sh $id --sound"; fail=1
  elif ! python3 tools/ears.py "$id" > "$o/ears.log" 2>&1; then
    grep -E 'WRONG|skipped' "$o/ears.log" || tail -1 "$o/ears.log"       # only a warning: is it what the picture shows?
  fi
  size=$(ffprobe -v error -select_streams v -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$o/final.mp4")
  echo "DONE $id $size $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$o/final.mp4")s, $(stat -c %s "$o/final.mp4") bytes, $(grep -E 'LUFS|loud to soft|<-|turned down' "$o/render.log" | tr -s ' \n' ' ')"
done
exit $fail

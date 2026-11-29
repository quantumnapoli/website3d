#!/usr/bin/env bash
# Estrae da un video CGI una sequenza di fotogrammi WebP per <ScrollSequence>.
# Uso: coffee/scripts/make-seq.sh <slug> <video-o-url> <nome> <desktop|mobile> [fps=12] [larghezza]
#   desktop: default 1280 px di larghezza (16:9)  · mobile: default 720 px (9:16 o crop verticale)
#   CROP=1 con variante mobile e video orizzontale: ritaglio centrale 9:16 (FOCUS_X=0..1 sposta il centro)
#   QUALITY=72 qualità WebP
# Scrive apps/<slug>/public/seq/<nome>/<variante>/0001.webp ... + manifest.json + poster.webp/.jpg
set -euo pipefail
slug="$1"; src="$2"; name="$3"; variant="$4"; fps="${5:-12}"
root="$(cd "$(dirname "$0")/.." && pwd)"
raw="$root/../raw/coffee/$slug"; mkdir -p "$raw"
out="$root/apps/$slug/public/seq/$name/$variant"
q="${QUALITY:-72}"
if [[ "$src" =~ ^https?:// ]]; then
  f="$raw/$name-$variant-src.mp4"; curl -sSL --retry 3 -o "$f" "$src"; src="$f"
fi
w="${6:-}"; [[ -z "$w" ]] && { [[ "$variant" == mobile ]] && w=720 || w=1280; }
vf="fps=$fps"
if [[ "$variant" == mobile && "${CROP:-0}" == 1 ]]; then
  fx="${FOCUS_X:-0.5}"
  vf="$vf,crop=ih*9/16:ih:(iw-ih*9/16)*$fx:0"
fi
vf="$vf,scale=$w:-2:flags=lanczos"
rm -rf "$out"; mkdir -p "$out"
ffmpeg -loglevel error -y -i "$src" -an -vf "$vf" -c:v libwebp -quality "$q" -compression_level 5 -preset photo "$out/%04d.webp"
count=$(ls "$out"/*.webp | wc -l)
IFS=x read W H < <(ffprobe -v error -show_entries stream=width,height -of csv=p=0:s=x "$out/0001.webp")
cp "$out/0001.webp" "$out/poster.webp"
ffmpeg -loglevel error -y -i "$out/0001.webp" -q:v 3 "$out/poster.jpg"
cat > "$out/manifest.json" <<JSON
{"count": $count, "fps": $fps, "width": $W, "height": $H, "ext": "webp", "pad": 4, "poster": "poster.webp"}
JSON
size=$(du -sh "$out" | cut -f1)
echo "seq $slug/$name/$variant: $count fotogrammi ${W}x${H} @${fps}fps  ($size)"

#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 || ! "$1" =~ ^[a-z0-9][a-z0-9-]*$ || ! -f "$2" ]]; then
  echo 'Uso: bash coffee/encode-film.sh <slug> <film-originale.mp4>' >&2
  exit 1
fi

root="$(cd "$(dirname "$0")" && pwd)"
site="$root/sites/$1"
input="$2"
if [[ ! -f "$site/index.html" || "$1" == portfolio ]]; then
  echo "Esperienza sconosciuta: $1" >&2
  exit 1
fi

duration="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$input")"
if ! awk -v duration="$duration" 'BEGIN { exit !(duration >= 10 && duration <= 15.2) }'; then
  echo "Durata fuori intervallo (10–15 s): $duration" >&2
  exit 1
fi
last="$(awk -v duration="$duration" 'BEGIN { printf "%.3f", duration - .25 }')"
start="$(awk -v duration="$duration" 'BEGIN { print (duration >= 10.2) ? "0.125" : "0" }')"

stage="$(mktemp -d)"
trap 'rm -rf -- "$stage"' EXIT
desktop='scale=1120:630:force_original_aspect_ratio=increase,crop=1120:630,setsar=1'
mobile='scale=540:960:force_original_aspect_ratio=increase,crop=540:960,setsar=1'

for device in desktop mobile; do
  suffix=''
  crop="$desktop"
  if [[ "$device" == mobile ]]; then
    suffix='-mobile'
    crop="$mobile"
  fi
  ffmpeg -hide_banner -v error -ss "$start" -i "$input" -map 0:v:0 -an -vf "$crop,fps=24" \
    -c:v libx264 -preset medium -crf 25 -pix_fmt yuv420p -g 4 -bf 0 -threads 3 \
    -movflags +faststart "$stage/film$suffix.mp4"
  ffmpeg -hide_banner -v error -ss "$start" -i "$input" -frames:v 1 -vf "$crop" -c:v libwebp -quality 82 "$stage/inizio$suffix.webp"
  ffmpeg -hide_banner -v error -ss "$last" -i "$input" -frames:v 1 -vf "$crop" -c:v libwebp -quality 82 "$stage/fine$suffix.webp"
done

mkdir -p "$site/media"
install -m 644 "$stage"/*.mp4 "$stage"/*.webp "$site/media/"
du -h "$site/media"/film*.mp4

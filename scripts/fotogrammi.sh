#!/usr/bin/env bash
# Trasforma un video in una sequenza di fotogrammi webp per il canvas (scroll, trascinamento, pressione).
# Uso: scripts/fotogrammi.sh <slug> <video.mp4> <nome> [n=96] [ritaglio-telefono: x da 0 a 1, o "no" (default)]
# Scrive sites/<slug>/media/<nome>/g/000.webp… (1280 px) e /p/000.webp… (telefono).
#   "no"  → sul telefono stesso taglio 16:9 a 854 px (soggetto su fondo pieno, si ingrandisce nel canvas)
#   0..1  → sul telefono ritaglio verticale 3:4 (540×720) centrato in quel punto della larghezza
# e media/<nome>/dati.json con { n, g:[w,h], p:[w,h] }.
set -euo pipefail
slug="$1"; v="$2"; nome="$3"; n="${4:-96}"; cx="${5:-no}"
root="$(cd "$(dirname "$0")/.." && pwd)"; d="$root/sites/$slug/media/$nome"; mkdir -p "$d/g" "$d/p"; rm -f "$d"/g/*.webp "$d"/p/*.webp
tot=$(ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets -of csv=p=0 "$v")
(( n > tot )) && n=$tot
sel="select='gte(n,ceil(selected_n*($tot-1)/($n-1)))'"
if [[ "$cx" == no ]]; then vp="scale=854:-2:flags=lanczos"; ph="[854,480]"; else vp="crop=540:720:(iw-540)*$cx:0"; ph="[540,720]"; fi
ffmpeg -loglevel error -y -i "$v" -an -vsync 0 -vf "$sel,unsharp=5:5:0.35:3:3:0" -frames:v "$n" -start_number 0 -c:v libwebp -quality 74 -compression_level 5 "$d/g/%03d.webp" &
ffmpeg -loglevel error -y -i "$v" -an -vsync 0 -vf "$sel,$vp" -frames:v "$n" -start_number 0 -c:v libwebp -quality 66 -compression_level 5 "$d/p/%03d.webp" &
wait
c=$(ls "$d/g" | wc -l); echo "{\"n\":$c,\"g\":[1280,720],\"p\":$ph}" > "$d/dati.json"
echo "$slug/$nome: $c fotogrammi, g $(du -sh "$d/g" | cut -f1), p $(du -sh "$d/p" | cut -f1)"

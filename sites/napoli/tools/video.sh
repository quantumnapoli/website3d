#!/usr/bin/env bash
# Monta i fotogrammi di tools/render.mjs: master 1080p, versione per il web, versione leggera per i telefoni e miniatura.
# Uso: bash tools/video.sh <cartella-fotogrammi> [cartella-uscita]
set -euo pipefail
D=$1; O=${2:-$(cd "$(dirname "$0")/.." && pwd)/media}; mkdir -p "$O"
C=(-color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart -an)
V="scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"
ffmpeg -y -loglevel error -framerate 24 -i "$D/f_%04d.jpg" -vf "$V" -c:v libx264 -preset slow -crf 15 -profile:v high "${C[@]}" "$D/napoli-master.mp4"
ffmpeg -y -loglevel error -framerate 24 -i "$D/f_%04d.jpg" -vf "$V" -c:v libx264 -preset slow -crf 21 -maxrate 14M -bufsize 20M -g 24 -profile:v high "${C[@]}" "$O/ripresa.mp4"
ffmpeg -y -loglevel error -framerate 24 -i "$D/f_%04d.jpg" -vf "$V" -c:v libx264 -preset slow -crf 26 -maxrate 6M -bufsize 9M -g 24 -profile:v high "${C[@]}" "$O/ripresa-mobile.mp4"
ffmpeg -y -loglevel error -i "$D/f_0168.jpg" -vf "scale=1280:-2" -q:v 3 "$O/thumb.jpg"
ls -la "$D/napoli-master.mp4" "$O/ripresa.mp4" "$O/ripresa-mobile.mp4" "$O/thumb.jpg"

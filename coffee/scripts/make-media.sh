#!/usr/bin/env bash
# Ottimizza un'immagine o un video per il web dentro apps/<slug>/public/media/.
# Uso: coffee/scripts/make-media.sh <slug> <file-o-url> <nome> [larghezza]
#   immagini → <nome>.webp (q80) + <nome>.jpg (q82) — PNG trasparenti → .webp + .png
#   video    → <nome>.mp4 H.264 all-intra (scrub istantaneo) 24 fps, crf 28, senza audio + <nome>-poster.webp
#              se <nome> è "preview": clip loop 720 px, GOP normale, ≤ 1.5 MB (per il portfolio)
#   LOOP=1 per un video in autoplay/loop (GOP normale, non all-intra)
set -euo pipefail
slug="$1"; src="$2"; name="$3"; width="${4:-1920}"
root="$(cd "$(dirname "$0")/.." && pwd)"
raw="$root/../raw/coffee/$slug"; out="$root/apps/$slug/public/media"
mkdir -p "$raw" "$out"
if [[ "$src" =~ ^https?:// ]]; then
  ext="${src%%\?*}"; ext="${ext##*.}"; ext="${ext,,}"; [[ ${#ext} -gt 4 ]] && ext=bin
  f="$raw/$name.$ext"; curl -sSL --retry 3 -o "$f" "$src"; src="$f"
fi
mime="$(file -b --mime-type "$src")"
if [[ "$mime" == video/* ]]; then
  if [[ "$name" == preview* ]]; then
    crf=28; w=720
    while :; do
      ffmpeg -loglevel error -y -i "$src" -an -t 8 -c:v libx264 -preset slow -crf $crf -pix_fmt yuv420p -vf "scale=$w:-2" -movflags +faststart "$out/$name.mp4"
      [[ $(stat -c%s "$out/$name.mp4") -le 1572864 || $crf -ge 36 ]] && break; crf=$((crf+2))
    done
  elif [[ "${LOOP:-0}" == 1 ]]; then
    ffmpeg -loglevel error -y -i "$src" -an -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -vf "scale='min($width,iw)':-2" -movflags +faststart "$out/$name.mp4"
  else
    w=$(( width > 1280 ? 1280 : width ))
    ffmpeg -loglevel error -y -i "$src" -an -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p \
      -vf "scale='min($w,iw)':-2,fps=24" -bf 0 -x264-params "keyint=1:min-keyint=1:scenecut=0" -movflags +faststart "$out/$name.mp4"
  fi
  ffmpeg -loglevel error -y -i "$out/$name.mp4" -frames:v 1 -c:v libwebp -quality 78 "$out/$name-poster.webp"
  echo "video $out/$name.mp4 ($(du -h "$out/$name.mp4" | cut -f1))"
else
  python3 -I - "$src" "$out" "$name" "$width" <<'PY'
import sys
from PIL import Image
src, out, name, w = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
im = Image.open(src)
alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
im = im.convert("RGBA" if alpha else "RGB")
im.thumbnail((w, w), Image.LANCZOS)
im.save(f"{out}/{name}.webp", quality=80, method=6)
if alpha: im.save(f"{out}/{name}.png", optimize=True)
else: im.save(f"{out}/{name}.jpg", quality=82, optimize=True, progressive=True)
print(f"image {out}/{name}.webp {im.size}")
PY
fi

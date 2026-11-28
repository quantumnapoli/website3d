#!/usr/bin/env bash
# Ottimizza i media generati con Higgsfield per il web.
# Uso: scripts/process-media.sh <slug> <url-o-file> <nome-output> [larghezza]
#   immagini -> .jpg (q82) + .webp, lato lungo max = larghezza (default 1920)
#   video    -> .mp4 H.264 senza audio, faststart, crf 26, + poster .jpg
#   se nome-output è "preview" il video viene ridotto a 720px per il portfolio
set -euo pipefail
slug="$1"; src="$2"; name="$3"; width="${4:-1920}"
root="$(cd "$(dirname "$0")/.." && pwd)"
out="$root/sites/$slug/media"
raw="$root/raw/$slug"
mkdir -p "$out" "$raw"

if [[ "$src" =~ ^https?:// ]]; then
  ext="${src%%\?*}"; ext="${ext##*.}"; ext="${ext,,}"
  [[ ${#ext} -gt 4 ]] && ext="bin"
  file="$raw/$name.$ext"
  curl -sSL --retry 3 -o "$file" "$src"
else
  file="$src"
fi

mime="$(file -b --mime-type "$file")"
if [[ "$mime" == video/* ]]; then
  [[ "$name" == "preview" ]] && width=720
  ffmpeg -loglevel error -y -i "$file" -an -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p \
    -vf "scale='min($width,iw)':-2" -movflags +faststart -g 12 "$out/$name.mp4"
  # limite di peso: hero 6 MB, preview 1.5 MB, altri 4 MB (ricodifica a crf più alto / larghezza minore)
  limit=4194304; [[ "$name" == hero* ]] && limit=6291456; [[ "$name" == "preview" ]] && limit=1572864
  crf=26; w=$width
  while [[ $(stat -c%s "$out/$name.mp4") -gt $limit && $crf -lt 34 ]]; do
    crf=$((crf+2)); [[ $crf -ge 30 && $w -gt 1280 ]] && w=1600
    ffmpeg -loglevel error -y -i "$file" -an -c:v libx264 -preset slow -crf $crf -pix_fmt yuv420p \
      -vf "scale='min($w,iw)':-2" -movflags +faststart -g 12 "$out/$name.mp4"
  done
  ffmpeg -loglevel error -y -i "$out/$name.mp4" -frames:v 1 -q:v 3 "$out/$name-poster.jpg"
  echo "video  $out/$name.mp4  ($(du -h "$out/$name.mp4" | cut -f1))"
else
  python3 - "$file" "$out" "$name" "$width" <<'PY'
import sys
from PIL import Image
src, out, name, w = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
im = Image.open(src)
has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
im = im.convert("RGBA" if has_alpha else "RGB")
im.thumbnail((w, w), Image.LANCZOS)
if has_alpha:
    im.save(f"{out}/{name}.png", optimize=True)
    im.save(f"{out}/{name}.webp", quality=84)
else:
    im.save(f"{out}/{name}.jpg", quality=82, optimize=True, progressive=True)
    im.save(f"{out}/{name}.webp", quality=80)
print(f"image  {out}/{name} {im.size}")
PY
fi

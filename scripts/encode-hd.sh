#!/usr/bin/env bash
# Versione HD dei media di un sito Immersive-10, ricavata dagli originali Higgsfield (raw/videos, raw/keyframes, raw/details).
# - media/hd/hero.mp4         16:9, 1920 px, 25 fps, all-intra crf 20 (scrub nitido, avanti e indietro)
# - media/hd/hero-mobile.mp4  ritaglio centrale 3:4, 1080x1440, all-intra crf 21
# - media/hd/hero-poster.jpg, hero-mobile-poster.jpg, hero-end.jpg  (qualità alta)
# - key-start/key-end/detail-1/detail-2 (.jpg e .webp) riscritti in media/ alla risoluzione piena dell'originale, qualità 90
# Il file leggero media/hero.mp4 resta: serve per entrare subito, poi il sito passa alla versione HD.
# Uso: scripts/encode-hd.sh <slug>
set -euo pipefail
slug="$1"
root="$(cd "$(dirname "$0")/.." && pwd)"
media="$root/sites/$slug/media"; hd="$media/hd"; mkdir -p "$hd"
src="$root/raw/videos/$slug.mp4"
[[ -f "$src" ]] || { echo "manca $src"; exit 1; }
intra="-bf 0 -x264-params keyint=1:min-keyint=1:scenecut=0"
ffmpeg -loglevel error -y -i "$src" -an -vf "scale=1920:-2:flags=lanczos,fps=25" -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p $intra -movflags +faststart "$hd/hero.mp4"
ffmpeg -loglevel error -y -i "$src" -an -vf "crop=ih*3/4:ih,scale=1080:1440:flags=lanczos,fps=25" -c:v libx264 -preset slow -crf 21 -pix_fmt yuv420p $intra -movflags +faststart "$hd/hero-mobile.mp4"
ffmpeg -loglevel error -y -i "$hd/hero.mp4" -frames:v 1 -q:v 2 "$hd/hero-poster.jpg"
ffmpeg -loglevel error -y -i "$hd/hero-mobile.mp4" -frames:v 1 -q:v 2 "$hd/hero-mobile-poster.jpg"
ffmpeg -loglevel error -y -sseof -0.1 -i "$hd/hero.mp4" -frames:v 1 -q:v 2 -update 1 "$hd/hero-end.jpg"
python3 - "$root" "$slug" "$media" <<'PY'
import sys, os
from PIL import Image
root, slug, media = sys.argv[1:4]
pairs = [(f"raw/keyframes/{slug}-start.png", "key-start"), (f"raw/keyframes/{slug}-end.png", "key-end"),
         (f"raw/details/{slug}-detail-1.png", "detail-1"), (f"raw/details/{slug}-detail-2.png", "detail-2")]
for src, name in pairs:
    p = os.path.join(root, src)
    if not os.path.exists(p): continue
    im = Image.open(p).convert("RGB")
    for ext in ("jpg", "webp"):
        out = os.path.join(media, f"{name}.{ext}")
        if not os.path.exists(out): continue  # riscrive solo i file che il sito usa già
        if ext == "jpg": im.save(out, quality=92, optimize=True, progressive=True)
        else: im.save(out, quality=90, method=6)
    print(f"{name}: {im.size[0]}x{im.size[1]}")
PY
ls -la "$hd" | awk 'NR>1{print $5, $9}'

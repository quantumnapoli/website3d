#!/usr/bin/env bash
# Ricodifica i video di un sito per lo scrub allo scroll: tutti i fotogrammi chiave (all-intra),
# 1280 px, 24 fps, nessun B-frame. Un seek non deve più decodificare fotogrammi precedenti,
# quindi il video segue lo scroll senza scatti. Il peso resta simile (crf 30).
# Il file originale viene salvato in raw/<slug>/media-gop/ (una sola volta).
# Uso: scripts/encode-scrub.sh <slug> [larghezza=1280] [crf=30]
set -euo pipefail
slug="$1"; width="${2:-1280}"; crf="${3:-30}"
root="$(cd "$(dirname "$0")/.." && pwd)"
media="$root/sites/$slug/media"
bak="$root/raw/$slug/media-gop"
mkdir -p "$bak"
shopt -s nullglob
for f in "$media"/*.mp4 "$media"/*/*.mp4; do
  name="$(basename "$f")"
  [[ "$name" == preview* ]] && continue
  rel="${f#$media/}"
  src="$bak/$rel"
  mkdir -p "$(dirname "$src")"
  [[ -f "$src" ]] || cp "$f" "$src"
  # già all-intra? (tutti i frame sono keyframe) → salta
  frames=$(ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets -of csv=p=0 "$f")
  keys=$(ffprobe -v error -select_streams v:0 -skip_frame nokey -show_entries frame=pts_time -of csv=p=0 "$f" | wc -l)
  if [[ "$frames" == "$keys" ]]; then echo "ok    $slug/$rel (già all-intra)"; continue; fi
  ffmpeg -loglevel error -y -i "$src" -an -c:v libx264 -preset slow -crf "$crf" -pix_fmt yuv420p \
    -vf "scale='min($width,iw)':-2,fps=24" -bf 0 -x264-params "keyint=1:min-keyint=1:scenecut=0" \
    -movflags +faststart "$f.tmp.mp4"
  mv "$f.tmp.mp4" "$f"
  echo "intra $slug/$rel  $(du -h "$src" | cut -f1) → $(du -h "$f" | cut -f1)"
done

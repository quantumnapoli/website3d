#!/usr/bin/env bash
# Clip verticali per i siti: da un filmato originale a un MP4 pulito, leggero e fluido sul web.
# Uso: scripts/encode-clip.sh <originale> <uscita.mp4> <inizio> [larghezza=540] [altezza=960] [durata=5]
#   <inizio>  frazione della durata (0..1, es. 0.45) oppure secondi con la "s" (es. 12.5s)
#
# Cosa corregge rispetto a un semplice "scale + crf":
#  - HDR (HLG / PQ, tipico degli iPhone): viene convertito in SDR BT.709 con tone mapping; senza questo il filmato
#    in un browser normale appare slavato e più chiaro degli altri;
#  - intervallo colore: sorgenti "full range" (yuvj420p) portate al range video standard, uscita marcata BT.709/tv;
#  - frame rate: uscita a 30 fps (o 29,97), che sul monitor a 60 Hz ha una cadenza regolare (24 fps no: 3:2 a scatti).
#    Le sorgenti 30/60/120 (e NTSC) perdono frame a intervalli regolari; 25/50 e gli altri vengono miscelati con
#    `framerate`, non scartati a caso;
#  - qualità: CRF 21 con tetto di bitrate (2,8 Mb/s): resa uniforme tra clip, senza clip da 300 kb/s e altri da 1,7 Mb/s;
#  - nessun audio, moov in testa (faststart), chiave ogni 2 s.
set -euo pipefail

src="${1:?originale}"; out="${2:?uscita}"; start="${3:?inizio}"
W="${4:-540}"; H="${5:-960}"; DUR="${6:-5}"

dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$src")
if [[ "$start" == *s ]]; then
  ss=$(python3 -c "print(max(0, min($dur - $DUR - 1, ${start%s})))")
else
  ss=$(python3 -c "print(max(0, min($dur - $DUR - 1, $dur * $start)))")
fi

# ffprobe stampa i campi nell'ordine dello stream: r_frame_rate, color_transfer (se presente)
probe=$(ffprobe -v error -select_streams v:0 -show_entries stream=color_transfer,r_frame_rate -of default=nw=1 "$src")
trc=$(printf '%s\n' "$probe" | sed -n 's/^color_transfer=//p')
fr=$(printf '%s\n' "$probe" | sed -n 's/^r_frame_rate=//p')
trc="${trc:-unknown}"

# frame rate di uscita e come arrivarci
case "$fr" in
  30/1|60/1|120/1) fps_filter="fps=30"; fps_out=30 ;;
  30000/1001|60000/1001|120000/1001) fps_filter="fps=30000/1001"; fps_out="30000/1001" ;;
  *) fps_filter="framerate=fps=30"; fps_out=30 ;;
esac

geom="scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos+accurate_rnd+full_chroma_int,crop=${W}:${H},setsar=1"
case "$trc" in
  arib-std-b67|smpte2084)
    # HDR -> SDR: luce lineare, tone mapping, primari e trasferimento BT.709
    colour="zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p" ;;
  *)
    colour="scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" ;;
esac

ffmpeg -v error -y -ss "$ss" -t "$DUR" -i "$src" -an \
  -vf "${fps_filter},${geom},${colour}" \
  -r "$fps_out" -c:v libx264 -preset slow -profile:v high -level 4.1 \
  -crf 21 -maxrate 2800k -bufsize 5600k -g 60 -bf 2 \
  -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -movflags +faststart "$out"

echo "$(basename "$out")  $(du -k "$out" | cut -f1) KB  da ${ss}s  (${trc}, ${fr} -> ${fps_out} fps)"

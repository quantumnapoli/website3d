#!/usr/bin/env bash
# Controllo "piano sequenza" di un video generato (Higgsfield: Happy Wan, MAGI-2).
# Uso: scripts/check-video.sh <video.mp4> [cartella-output] [soglia-taglio]
#
# Verifica che il video sia un'unica ripresa continua, senza tagli né dissolvenze:
#   - TAGLI: cambi di scena netti (score di scena ffmpeg oltre la soglia, default 0.30)
#   - SALTI: differenza tra fotogrammi consecutivi anomala rispetto al resto della clip (glitch, frame saltati)
#   - DISSOLVENZE rapide (fino a ~0,5 s): scripts/detect_dissolve.py. Le dissolvenze lente (≥ 1 s) tra riprese
#     in movimento NON si rilevano in automatico in modo affidabile: vanno cercate a occhio sul contact sheet
#   - contact sheet di 24 fotogrammi da guardare (Read): continuità della ripresa, niente sfumature, niente testo
#   - ultimo fotogramma reale, da usare come start_image della clip successiva (concatenazione senza salti)
# Esce con codice 1 se trova tagli, salti o dissolvenze sospette.
set -euo pipefail
video="$1"
name="$(basename "${video%.*}")"
out="${2:-$(dirname "$video")/.check-$name}"
thr="${3:-0.30}"
mkdir -p "$out"

dur="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$video")"
frames="$(ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets -of csv=p=0 "$video" | tr -dc "0-9")"
echo "video: $video  durata: ${dur}s  fotogrammi: $frames"

# 1. tagli netti
cuts="$(ffmpeg -hide_banner -nostats -i "$video" -an -vf "select='gt(scene,$thr)',metadata=print:file=-" -f null - 2>/dev/null \
  | awk -F'pts_time:' '/pts_time/{split($2,a," "); printf "%s ", a[1]}')"

# 2. salti: YDIF (differenza di luminanza tra fotogrammi consecutivi) fuori scala
ffmpeg -hide_banner -nostats -i "$video" -an -vf "signalstats,metadata=print:key=lavfi.signalstats.YDIF:file=$out/ydif.txt" -f null - 2>/dev/null
jumps="$(python3 - "$out/ydif.txt" <<'PY'
import sys, re, statistics
t, v = [], []
cur = None
for line in open(sys.argv[1]):
    m = re.search(r'pts_time:([\d.]+)', line)
    if m: cur = float(m.group(1)); continue
    m = re.search(r'YDIF=([\d.]+)', line)
    if m and cur is not None: t.append(cur); v.append(float(m.group(1)))
if len(v) < 10: sys.exit()
body = v[1:]
med = statistics.median(body)
mad = statistics.median([abs(x - med) for x in body]) or 0.5
# picco isolato molto oltre il movimento normale della camera
hits = [f"{t[i]:.2f}" for i in range(1, len(v)) if v[i] > med + 8 * mad and v[i] > 2.5 * med and v[i] > 4]
print(" ".join(hits))
PY
)"

# 3. dissolvenze rapide
fades="$(python3 -I "$(dirname "$0")/detect_dissolve.py" "$video")"

# 4. contact sheet (24 fotogrammi distribuiti) e ultimo fotogramma
ffmpeg -loglevel error -y -i "$video" -vf "select='not(mod(n\,$(( (frames + 23) / 24 ))))',scale=400:-2,tile=6x4:padding=4:color=black" -frames:v 1 -vsync vfr "$out/$name-sheet.jpg"
ffmpeg -loglevel error -y -sseof -0.1 -i "$video" -frames:v 1 -q:v 2 -update 1 "$out/$name-last.jpg"

status=0
if [[ -n "${cuts// }" ]]; then echo "TAGLI rilevati a (s): $cuts"; status=1; else echo "tagli: nessuno (soglia $thr)"; fi
if [[ -n "${jumps// }" ]]; then echo "SALTI sospetti a (s): $jumps"; status=1; else echo "salti: nessuno"; fi
if [[ -n "${fades// }" ]]; then echo "DISSOLVENZE sospette a (s): $fades  (verifica sul contact sheet)"; status=1; else echo "dissolvenze rapide: nessuna (quelle lente vanno cercate a occhio)"; fi
echo "contact sheet: $out/$name-sheet.jpg  (guardalo SEMPRE: un'unica ripresa continua, nessuna sfumatura tra scene diverse, nessun testo o logo)"
echo "ultimo fotogramma: $out/$name-last.jpg  (start_image della clip successiva)"
[[ $status -eq 0 ]] && echo "ESITO: piano sequenza OK" || echo "ESITO: da rigenerare o tagliare"
exit $status

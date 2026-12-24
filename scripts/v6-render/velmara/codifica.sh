#!/bin/bash
# png finali → webp del sito (solo quelli nuovi)
D=/home/user/website3d/sites/velmara/media; cd "$(dirname "$0")/fin"; mkdir -p $D/g $D/p $D/eroe $D/giro $D/pietre $D/lavori
w(){ [ -f "$1" ] && [ ! "$2" -nt "$1" ] && convert "$1" $4 -quality $3 -define webp:method=5 -define webp:alpha-quality=92 "$2"; }
for f in g/*.png p/*.png; do w $f $D/${f%.png}.webp 80 "-unsharp 0x0.7+0.35+0.01"; done
k=0; for a in $(seq 10 3 58); do w e/giallo-diamante/$a.png $D/eroe/$(printf %03d $k).webp 82 "-unsharp 0x0.7+0.35+0.01"; k=$((k+1)); done
for d in m/* s/*; do [ -d $d ] || continue; n=$(basename $d); mkdir -p $D/giro/$n; k=0; for a in $(LC_ALL=C seq -32 7.5 143); do o=$D/giro/$n/$(printf %03d $k).webp; if [ -f $d/$a.png ] && [ ! $o -nt $d/$a.png ]; then python3 -I ../ombra.py $d/$a.png $o; fi; k=$((k+1)); done; done
# ombra a terra più leggera nello strato del metallo (pixel neri semitrasparenti)
for f in r/*.png; do w $f $D/pietre/$(basename $f .png).webp 84 "-trim +repage"; done
for f in o/*.png; do w $f $D/lavori/$(basename $f .png).webp 82 ""; done
du -sh $D; exit 0

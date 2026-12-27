#!/bin/bash
# dodici fotogrammi finali in tutto: 3 viste dell'eroe, 8 fogli con due pose del gonfiaggio, 1 foglio con altri tre palloni
D=$(cd "$(dirname "$0")" && pwd); R=/tmp/claude-0/s/628897985262/scratchpad/v6/rend.sh; mkdir -p $D/f
fa(){ [ -s $D/f/$2.png ] || $R finale $D/pallone.py $1 $D/f/$2.png $3 $4 ${@:5} 2>&1 | grep "FATTO\|Err"; }
fa giorno giorno 1000x1400 20
fa fuoco fuoco 1000x1400 14
fa controluce controluce 1000x1400 18
i=0; for q in 0.0,0.06 0.12,0.18 0.24,0.30 0.37,0.45 0.53,0.60 0.66,0.72 0.78,0.84 0.90,0.955; do fa gonfia g$i 1120x1400 12 pose=$q cx=8; i=$((i+1)); done
fa altri altri 1400x700 14

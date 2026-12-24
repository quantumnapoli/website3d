D=/tmp/claude-0/s/628897985262/scratchpad/v6/filabianca
for b in 0-9 10-19 20-29 30-39; do $D/../rend.sh finale $D/treccia.py $D/seq 500 1160 16 seq $b | grep ^RESO; done
$D/../rend.sh finale $D/treccia.py $D/seq 500 1160 16 seq 0-39 | grep ^RESO; echo FINITO

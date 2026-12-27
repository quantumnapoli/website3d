#!/bin/bash
# finali a turni di durata simile a quelli degli altri siti; i file già fatti si saltano
cd "$(dirname "$0")"; export LC_ALL=C; Q=../rend.sh
while kill -0 $1 2>/dev/null; do sleep 3; done
f(){ $Q finale gruppo.py "$@" 2>&1 | grep -E "RESO|Error" >> log/coda.txt; }
f "film.py g 1280x720 10 fin/g 0,1,2,3,4,5,6,7,8,$(seq -s, 10 4 54),56,58,60,62,63,64" "opere.py 1280 12 fin/o -1,0,1,2,3"
f "giro.py eroe 1100x1100 12 fin/e giallo-diamante 13,16,19,25,28,31,37,40,43,49,52,55" "film.py p 608x1080 10 fin/p $(seq -s, 1 3 46)"
f "film.py g 1280x720 10 fin/g $(seq -s, 9 2 61)"
f "film.py p 608x1080 10 fin/p $(seq -s, 2 3 44)"
echo FINE >> log/coda.txt

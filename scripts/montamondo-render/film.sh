cd "$(dirname "$0")"
for p in "2 4" "1 2" "0 4"; do set -- $p; for i in eiffel colosseo towerbridge tajmahal sydney; do
 l=$(seq -s, -f %03g $1 $2 63); [ "$1" = 0 ] && l=063,$l
 ../bpyenv/bin/python -I film.py $i film 1400x1120 16 $l 2>&1 | grep -E "RESO|Error" >> film.log; done; done; echo FINE >> film.log

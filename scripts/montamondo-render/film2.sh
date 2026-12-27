# come film.sh, ma passa dalla coda comune: un lavoro finale alla volta. Riprende da dove si era fermato.
cd "$(dirname "$0")"
for p in "0 4" "2 4" "1 2"; do set -- $p; for i in colosseo sydney tajmahal eiffel towerbridge; do
 l=$(seq -s, -f %03g $1 $2 63); [ "$1" = 0 ] && l=063,$l
 ../v6/rend.sh finale film.py $i film 1400x1120 16 $l 2>&1 | grep -E "RESO|Error" >> film.log; done; done; echo FINE >> film.log

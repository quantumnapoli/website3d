cd "$(dirname "$0")"; B=$PWD; R=$B/../rend.sh
for p in "0 20" "10 20"; do set -- $p; for i in luppolata chiara rossa scura; do $R finale $B/scena.py lattina $i $B/lat 600x994 14 $(seq -s, $1 $2 179); done; done; echo FINE

#!/bin/bash
# coda dei finali: prima un fotogramma ogni tre, poi gli oggetti fermi, poi il resto della sequenza
B=/tmp/claude-0/s/628897985262/scratchpad/v6/cerachiara; R=$B/../rend.sh
$R finale $B/arnia.py $B/fin/g 1400x875 16 0,3,6,9,12,15,18,21,24,27,30,33,36,39
$R finale $B/vaso.py $B/fin/vasi 900x1146 28 vuoto,trifoglio,lavanda,millefiori,bosco,nudo-trifoglio,nudo-lavanda,nudo-millefiori,nudo-bosco,maschera
$R finale $B/arnia.py $B/fin/g 1400x875 16 1,4,7,10,13,16,19,22,25,28,31,34,37
for c in 7fa765 d9573c 5b7fc7 f0b23a; do $R finale $B/arnia.py $B/fin/adoz$c 960x960 18 0 e9e6de-$c; done
$R finale $B/arnia.py $B/fin/g 1400x875 16 2,5,8,11,14,17,20,23,26,29,32,35,38
echo FATTO

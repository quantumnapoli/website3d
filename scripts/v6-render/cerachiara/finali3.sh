#!/bin/bash
# dopo la sequenza grande: la sequenza verticale per il telefono
B=/tmp/claude-0/s/628897985262/scratchpad/v6/cerachiara
until grep -q FATTO $B/finali.log; do sleep 20; done
$B/../rend.sh finale $B/arnia.py $B/fin/p 720x1120 16 0,3,6,9,12,15,18,21,24,27,30,33,36,39
$B/../rend.sh finale $B/arnia.py $B/fin/p 720x1120 16 1,4,7,10,13,16,19,22,25,28,31,34,37
$B/../rend.sh finale $B/arnia.py $B/fin/p 720x1120 16 2,5,8,11,14,17,20,23,26,29,32,35,38
echo FATTO3

B=/tmp/claude-0/s/628897985262/scratchpad/v6/rossacampagna; R=$B/../rend.sh; f(){ $R finale $B/scena.py "$@" 2>&1 | grep -E 'RESO|Error|Trace'; }
f bottiglia $B/fin 540x1350 20 0
f vuota $B/fin 540x1350 24 0
f piena $B/fin 540x1350 20 0
f vaso-vuoto $B/fin 1000x1000 24 0
f vaso-pieno $B/fin 1000x1000 20 0
f vaso-tuo $B/fin 1000x1000 20 0
f datterini $B/fin 1000x1000 22 0
f pelati $B/fin 960x1100 20 0
f tubo $B/fin 640x1300 20 0
f bottiglia $B/fin 540x1350 16 10,20,30,40,50,60,70,80,90
f bottiglia $B/fin 540x1350 16 100,110,120,130,140,150,160,170
echo FINE

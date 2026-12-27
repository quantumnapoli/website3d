cd /tmp/claude-0/s/628897985262/scratchpad/v6/criniera
while pgrep -f "bash script/fila.sh" >/dev/null; do sleep 3; done
for g in 1 2 3 4 5 6 7 8 9 10; do
python3 -I script/finale.py v2/passo.mov out/p 0 140 321 4 'lambda f:(3.2*565,3.2*325,3.2*1065,3.2*600)' && python3 -I script/finale.py v3/trotto.mov out/t 0 156 240 3 'lambda f:(0,3.2*250,3.2*np.interp(f,[156,177,192,213,234],[760,760,770,780,790]),3.2*655)' && bash script/gal.sh && [ -f f2/torna.png ] && break
[ -f script/persone.py ] && python3 -I script/persone.py; sleep 10; done; echo FINE2

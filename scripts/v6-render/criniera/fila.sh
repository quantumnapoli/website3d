cd /tmp/claude-0/s/628897985262/scratchpad/v6/criniera
while kill -0 15718 2>/dev/null; do sleep 3; done
for g in 1 2 3 4 5 6 7 8; do
python3 -I script/finale.py v2/passo.mov out/p 0 140 300 4 'lambda f:(3.2*565,3.2*325,3.2*1065,3.2*600)' && 
python3 -I script/finale.py v3/trotto.mov out/t 0 156 234 3 'lambda f:(0,3.2*250,3.2*np.interp(f,[156,177,192,213,234],[760,760,770,780,790]),3.2*655)' &&
bash script/gal.sh && break
sleep 15; done
sed -n '/<<.P/,/^P/p' script/coda.sh | sed '1d;$d' > script/persone.py
for g in 1 2 3; do python3 -I script/persone.py && break; sleep 10; done; echo FINE

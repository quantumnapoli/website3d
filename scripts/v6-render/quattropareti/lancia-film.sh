while kill -0 5064 2>/dev/null; do sleep 2; done
R=/tmp/claude-0/s/628897985262/scratchpad/v6/rend.sh; D=/tmp/claude-0/s/628897985262/scratchpad/v6/quattropareti; C=$D/campo.py; F=$D/film
s(){ seq -s, $1 4 47; }
$R finale $D/gruppo.py "$C g $F 900x900 10 alto-giorno" "$C g $F 900x900 10 alto-notte" "$C p $F 700x1307 10 gioco" "$C p $F 700x1307 10 rete" "$C g $F 1600x1028 12 rete"
$R finale $D/gruppo.py "$C g $F 1200x771 8 $(s 2),47"
$R finale $D/gruppo.py "$C p $F 480x896 8 $(s 2),47" "$D/palla.py $D/out/B 420 8 80000 0,2,4,6,8,10,12,14,16,18,20,22 24"
$R finale $D/gruppo.py "$C g $F 1200x771 8 $(s 1)"
$R finale $D/gruppo.py "$C p $F 480x896 8 $(s 1)"
$R finale $D/gruppo.py "$C g $F 1200x771 8 $(s 3)"
$R finale $D/gruppo.py "$C p $F 480x896 8 $(s 3)"
echo TUTTO

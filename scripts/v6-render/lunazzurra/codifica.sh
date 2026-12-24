# codifica.sh [pv|seq]: fotogrammi e immagini ferme → sites/lunazzurra/media
D=/tmp/claude-0/s/628897985262/scratchpad/v6/lunazzurra; S=/home/user/website3d/sites/lunazzurra/media; Q=${1:-seq}; mkdir -p $S/g $S/p
w(){ [ -s "$2" ] && [ "$2" -nt "$1" ] && return; ffmpeg -v error -y -i "$1" -c:v libwebp -quality ${3:-76} -compression_level 5 -pix_fmt yuva420p "$2"; }
for v in g p; do for k in $(seq 0 47); do t=$(python3 -c "print(f'{$k/47:.4f}')"); f=$D/$Q/${v}_azzurro_$t.png; [ -s $f ] && w $f $S/$v/$(printf %03d $k).webp 72; done
F=$D/fissi; [ $Q = pv ] && F=$D/pv
for r in azzurro verde sabbia pietra; do [ -s $F/${v}_${r}_1.0000.png ] && w $F/${v}_${r}_1.0000.png $S/$v/fine-$r.webp 80; [ -s $F/${v}_${r}_n_1.0000.png ] && w $F/${v}_${r}_n_1.0000.png $S/$v/fine-$r-n.webp 80; done; done
A=$D/alto; [ $Q = pv ] && A=$D/pva; for v in g p; do [ -s $A/alto_$v.png ] && convert $A/alto_$v.png -quality 84 -define webp:method=5 $S/vasca-$v.webp; [ -s $A/alto_${v}_m.png ] && convert $A/alto_${v}_m.png -resize 50% -depth 8 $S/mappa-$v.png; done
for n in ciambella materassino palla; do [ -s $A/alto_$n.png ] && w $A/alto_$n.png $S/$n.webp 84; done; [ -s $D/alto/luna.png ] && w $D/alto/luna.png $S/luna.webp 84; ls $S/g $S/p | wc -l; du -sh $S

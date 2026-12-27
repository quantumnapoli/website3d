# fotogrammi pronti → webp per la pagina (salta i già fatti)
D=/tmp/claude-0/s/628897985262/scratchpad/v6/quattropareti; M=/home/user/website3d/sites/quattropareti/media
mkdir -p $M/g $M/p $M/r $M/b
c(){ [ -f "$1" ] && { [ "$2" -nt "$1" ] || convert "$1" $3 -define webp:method=5 -define webp:alpha-quality=88 "$2"; }; }
for k in $(seq -f %03g 0 47); do c $D/film/g_$k.png $M/g/$k.webp "-quality 74"; c $D/film/p_$k.png $M/p/$k.webp "-quality 72"; done
for v in g p; do cp $M/$v/045.webp $M/$v/044.webp; done   # il 44 attraversa la rete metallica: da fermi sembrerebbe un difetto
i=0; for a in -24 -20 -16 -12 -8 -4 0 4 8 12 16 20 24; do c $D/out/R_$a.png $M/r/$i.webp "-channel RGB -sigmoidal-contrast 3.4x52% +channel -quality 76"; i=$((i+1)); done
c $D/out/R_16.png $M/racchetta.webp "-channel RGB -sigmoidal-contrast 3.4x52% +channel -quality 82"; c $D/out/BG_02.png $M/palla.webp "-quality 84"
for j in $(seq 0 11); do k=$(printf %02d $((j*2))); c $D/out/B_$k.png $M/b/$(printf %02d $j).webp "-resize 420x420 -quality 74"; done
for v in g p; do c $D/film/gioco-$v.png $M/gioco-$v.webp "-quality 80"; c $D/film/rete-$v.png $M/rete-$v.webp "-quality 74"; done
c $D/film/alto-giorno.png $M/alto-giorno.webp "-quality 78"; c $D/film/alto-notte.png $M/alto-notte.webp "-quality 78"
c $D/env1/a16.jpg $M/maestro.webp "-resize 1500x -quality 78"; c $D/env2/b20.jpg $M/famiglia.webp "-quality 72"

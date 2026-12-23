# codifica i fotogrammi pronti: g (schermo grande) e p (telefono); il quasi bianco diventa bianco puro
cd "$(dirname "$0")"; D=/home/user/website3d/sites/montamondo/media
for i in eiffel colosseo towerbridge tajmahal sydney; do mkdir -p $D/g/$i $D/p/$i; done
one(){ f=$1; b=$(basename $f .png); i=${b%_*}; n=${b#*_}; D=/home/user/website3d/sites/montamondo/media; [ $D/g/$i/$n.webp -nt $f ] && return
 convert $f -level 0,98.4% -quality 74 -define webp:method=5 $D/g/$i/$n.webp; convert $f -level 0,98.4% -resize 860x -unsharp 0x0.6+0.5 -quality 70 -define webp:method=5 $D/p/$i/$n.webp; }
export -f one; find film -name '*.png' -mmin +0.2 | xargs -P 3 -I{} bash -c 'one {}'

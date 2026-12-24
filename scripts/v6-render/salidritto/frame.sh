W=/tmp/claude-0/s/628897985262/scratchpad/v6/salidritto; S=/home/user/website3d/sites/salidritto
G="eq=contrast=1.05:brightness=0.02:saturation=1.22"
rm -f $S/media/{cond,tetto,hotel}/{g,p}/*.webp
f(){ ffmpeg -v error -y -ss $3 -t $4 -i $2 -vf "fps=$5/$4,$6,scale=1600:-2" -frames:v $5 -c:v libwebp -quality $8 -compression_level 6 $S/media/$1/g/%02d.webp
 ffmpeg -v error -y -ss $3 -t $4 -i $2 -vf "fps=$5/$4,$6,$7,scale=620:-2" -frames:v $5 -c:v libwebp -quality 66 -compression_level 6 $S/media/$1/p/%02d.webp; }
f cond $W/cond/m.mp4 8 13 36 "$G" "crop=640:1080" 74 &
f tetto $W/cond/m.mp4 21 11 44 "$G" "crop=640:1080" 74 &
f hotel $W/hotel/m.mp4 0.6 10.2 60 "eq=contrast=1.08:brightness=0.09:saturation=1.3:gamma=1.12" "crop=620:1012" 74 &
wait
for d in cond tetto hotel; do for k in g p; do echo $d $k $(ls $S/media/$d/$k | wc -l) $(du -sk $S/media/$d/$k | cut -f1); done; done

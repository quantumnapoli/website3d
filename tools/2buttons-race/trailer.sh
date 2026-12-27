# trailer: cinque riprese del gioco, cartello finale, colonna sonora. Uso: mont.sh CARTELLA_RIPRESE CARTELLA_MEDIA
cd "$1"; M="$2"
in=(); for d in s1 s2 s3 s4 s5; do in+=(-framerate 30 -i "$d/%03d.jpg"); done
f='format=yuv420p,setsar=1'
ffmpeg -v error -y "${in[@]}" -loop 1 -framerate 30 -t 2.2 -i "$M/thumb.jpg" -ss 2 -i "$M/audio/soundtrack.mp3" -filter_complex "[0:v]$f[a];[1:v]$f[b];[2:v]$f[c];[3:v]$f[d];[4:v]$f[e];[5:v]scale=960:540:force_original_aspect_ratio=increase,crop=960:540,$f,fade=in:0:8[g];[a][b][c][d][e][g]concat=n=6:v=1[v];[6:a]atrim=0:11.4,asetpts=PTS-STARTPTS,afade=t=in:d=0.1,afade=t=out:st=10.2:d=1.2[s]" -map "[v]" -map "[s]" -c:v libx264 -crf 21 -preset slow -movflags +faststart -c:a aac -b:a 128k -t 11.4 "$M/trailer.mp4"

# resa completa e montaggio. uso: fai.sh <cartella fotogrammi> <uscita.mp4>
P=""; for i in 0 1 2 3; do node rendi.js $1 $i:4 6 & P="$P $!"; done; wait $P
ffmpeg -v error -y -framerate 30 -i $1/%04d.jpg -i musica.wav -map 0:v -map 1:a -shortest -vf "scale=1080:1920:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset medium -crf 17 -maxrate 14M -bufsize 28M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -af "volume=-6.4dB,alimiter=limit=0.86:level=false" -c:a aac -b:a 256k -movflags +faststart $2

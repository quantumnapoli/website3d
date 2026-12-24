# fotogrammi dalla ripresa Envato: 64 per lo schermo grande, 64 verticali per il telefono (il ritaglio segue il sole)
W=$1; mkdir -p $W/seq/g $W/seq/p
ffmpeg -loglevel error -y -i $W/dl/volo/v.mov -an -vf "fps=2,scale=1440:-2:flags=lanczos,format=rgb24" $W/seq/g/%03d.png
ffmpeg -loglevel error -y -i $W/dl/volo/v.mov -an -vf "fps=2,crop=1240:2160:'clip((0.93-0.90*n/64)*iw*0.86-iw*0.12,0,iw-ow)':0,scale=720:-2:flags=lanczos,format=rgb24" $W/seq/p/%03d.png

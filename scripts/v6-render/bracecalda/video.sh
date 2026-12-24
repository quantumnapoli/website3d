cd /tmp/claude-0/s/628897985262/scratchpad/v6/bracecalda; M=/home/user/website3d/sites/bracecalda/media
# fuoco: solo la bocca della stufa (niente giardino), 9 s, giunta morbida per ripetere
for v in "g 1000 910 30" "p 640 582 28"; do set -- $v
ffmpeg -v error -y -ss 1 -t 10 -i dl/fuoco/f.mov -an -filter_complex "[0:v]crop=1530:1392:800:560,scale=$2:$3,fps=30,split[a][b];[a]trim=1:10,setpts=PTS-STARTPTS[x];[b]trim=0:1,setpts=PTS-STARTPTS[y];[x][y]xfade=transition=fade:duration=1:offset=8,format=yuv420p[o]" -map "[o]" -c:v libx264 -preset slow -crf $4 -g 60 -movflags +faststart $M/fuoco-$1.mp4; done
ffmpeg -v error -y -i dl/camino/c.mov -an -vf "scale=1280:720,format=yuv420p" -c:v libx264 -preset slow -crf 24 -movflags +faststart $M/camino-g.mp4
ffmpeg -v error -y -i dl/camino/c.mov -an -vf "crop=810:1080:x='300+t*20':y=0,scale=640:-2,format=yuv420p" -c:v libx264 -preset slow -crf 26 -movflags +faststart $M/camino-p.mp4
ffmpeg -v error -y -i $M/fuoco-g.mp4 -frames:v 1 -q:v 4 $M/fuoco.jpg; ffmpeg -v error -y -ss 9 -i dl/camino/c.mov -frames:v 1 -vf scale=1280:-1 -q:v 4 $M/camino.jpg
ls -la $M

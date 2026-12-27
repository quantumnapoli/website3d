W=/tmp/claude-0/s/628897985262/scratchpad/v6/cordalunga
S=$W/dl/suono2/x/Violin_String_Pluck_Single_Notes_Strums_ODY-1244-030.wav
f(){ # nome inizio hz_vera hz_voluta durata
 r=$(python3 -I -c "print(round(44100*$4/$3))"); d=$(python3 -I -c "print($5*$4/$3)")
 ffmpeg -v error -y -ss $2 -t $d -i "$S" -ac 1 -af "asetrate=$r,aresample=44100,silenceremove=start_periods=1:start_threshold=-38dB,loudnorm=I=-18:TP=-2,afade=t=out:st=$(python3 -I -c "print($5*.45)"):d=$(python3 -I -c "print($5*.5)")" -ar 44100 -b:a 96k $W/media/$1.mp3
 ffprobe -v error -show_entries format=duration,size -of csv $W/media/$1.mp3; }
f sol 3.60 465 196 3.4; f re 3.60 465 293.7 3.0; f la 3.60 465 440 2.8; f mi 47.36 677 659.3 2.4

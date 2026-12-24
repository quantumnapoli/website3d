B=/tmp/claude-0/s/628897985262/scratchpad/v6/scatolone; O=/home/user/website3d/sites/scatolone/media
G="eq=saturation=1.12:contrast=1.04:brightness=0.03"
ffmpeg -v error -y -i $B/scala/o.mov -vf "fps=56/14.28,$G,split=2[a][b];[a]scale=1440:810[g];[b]crop=1700:2160:in_w*0.485-850:0,scale=700:-2[p]" -map "[g]" -start_number 0 $B/f/sg/%02d.png -map "[p]" -start_number 0 $B/f/sp/%02d.png 2>/dev/null || {
ffmpeg -v error -y -i $B/scala/o.mov -filter_complex "[0:v]fps=56/14.28,$G,split=2[a][b];[a]scale=1440:810[g];[b]crop=1700:2160:1010:0,scale=700:-2[p]" -map "[g]" -start_number 0 $B/f/sg/%02d.png -map "[p]" -start_number 0 $B/f/sp/%02d.png; }
ffmpeg -v error -y -ss 3.4 -t 13 -i $B/divano/o.mov -filter_complex "[0:v]fps=60/13,eq=saturation=1.15:contrast=1.02:brightness=0.05,split=2[a][b];[a]scale=1440:810[g];[b]transpose=2,scale=620:-2[p]" -map "[g]" -start_number 0 $B/f/dg/%02d.png -map "[p]" -start_number 0 $B/f/dp/%02d.png
python3 -I - <<'P'
from PIL import Image; import glob,os
B='/tmp/claude-0/s/628897985262/scratchpad/v6/scatolone/f/'; O='/home/user/website3d/sites/scatolone/media/'
for d,o in(('sg','scala/g'),('sp','scala/p'),('dg','divano/g'),('dp','divano/p')):
    os.makedirs(O+o,exist_ok=True); t=0
    for f in sorted(glob.glob(B+d+'/*.png')):
        q=O+o+'/'+os.path.basename(f)[:-4]+'.webp'; Image.open(f).save(q,quality=62,method=5); t+=os.path.getsize(q)
    print(d,len(os.listdir(O+o)),t)
P

import sys,json; from PIL import Image
f,stag,out=sys.argv[1:4]; import numpy as np; from PIL import ImageFilter; exec(open('vetrata.py').read()); im=pulisci(Image.open(f+'.png')); W,H=im.size; j=json.load(open(f+'.json')) if f.split('/')[-1][0]!='c' else dict(f=[(0,0),(1,1)]); W,H=im.size
b=Image.open(f'paes/{stag}.png').convert('RGB'); (x0,y0),(x1,y1)=j['f']; mac=f.split("/")[-1][0]=="m" and int(f[-3:])<(26 if W>H else 22)
OZ=float(sys.argv[4]) if len(sys.argv)>4 else .69
if mac: w=int(W*1.5); b=b.resize((w,int(w*b.height/b.width)));  from PIL import ImageFilter; b=b.filter(ImageFilter.GaussianBlur(W/40)); px,py=-(w-W)//2,H-b.height
else:
    l=(x1-x0)*W*1.2; b=b.resize((int(l),int(l*b.height/b.width))); cx=(x0+(x1-x0)*.56)*W; hy=(y0+(y1-y0)*.70)*H; px,py=int(cx-l/2),int(hy-b.height*OZ)
c=Image.new('RGB',(W,H),(120,160,220)); c.paste(b,(px,py)); c.paste(im,(0,0),im); c.save(out)

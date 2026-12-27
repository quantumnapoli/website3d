import sys,glob
from PIL import Image,ImageDraw
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fs=sys.argv[4:]
ims=[]
for f in fs:
    im=Image.open(f).convert('RGB'); im=im.resize((w,int(im.height*w/im.width))); ims.append((f,im))
h=max(i.height for _,i in ims); r=-(-len(ims)//cols)
S=Image.new('RGB',(cols*w,r*(h+18)),'white'); d=ImageDraw.Draw(S)
for k,(f,i) in enumerate(ims):
    x,y=(k%cols)*w,(k//cols)*(h+18); d.text((x+4,y+3),f.split('/')[-1],fill='black'); S.paste(i,(x,y+18))
S.save(out,quality=82)

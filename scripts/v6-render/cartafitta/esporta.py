import sys,numpy as np,cv2; from PIL import Image
sys.path.insert(0,sys.argv[1]+'/s'); W,S=sys.argv[1:3]; sys.argv=['x',W]
import tinta as T
R=lambda o,al=None:Image.fromarray(np.dstack([o[...,::-1]]+([al] if al is not None else [])).clip(0,255).astype(np.uint8))
x0,x1,y0,y1=350,2800,80,2330
def sc(im,w): return im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
o,A=T.monta('#2338c8'); im=R(o,A*255).crop((x0,y0,x1,y1)); print(im.size)
sc(im,1700).save(f'{S}/media/libro.webp',quality=84,method=6); sc(im,1000).save(f'{S}/media/libro-p.webp',quality=82,method=6)
b=R(T.F,A*255).crop((x0,y0,x1,y1)); sc(b,1500).save(f'{S}/media/base.webp',quality=84,method=6)
m=np.dstack([T.carta*255,T.filo*255,T.SH/1.2*255]); sc(R(m).crop((x0,y0,x1,y1)),1500).save(f'{S}/media/tinte.webp',quality=88,method=6)
Image.MAX_IMAGE_PIXELS=None
f1=Image.open(f'{W}/f1/a.jpg').convert('RGB'); f2=Image.open(f'{W}/f2/a.jpg').convert('RGB')
c=lambda im,a:im.crop(tuple(int(v*4) for v in a))
sc(c(f1,(500,360,800,600)),1500).save(f'{S}/media/piega.webp',quality=78,method=6)
sc(c(f2,(620,0,1490,930)),1100).save(f'{S}/media/quaderni.webp',quality=80,method=6)
sc(c(f1,(520,170,1090,790)),1100).save(f'{S}/media/dorso.webp',quality=80,method=6)
f3=cv2.imread(f'{W}/f3/w.png').astype(np.float32); a=cv2.imread(f'{W}/f3/a0.png',0).astype(np.float32)/255

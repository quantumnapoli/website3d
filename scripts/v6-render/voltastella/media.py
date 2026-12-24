import numpy as np, os
from PIL import Image, ImageFilter
from scipy import ndimage as nd
M='/home/user/website3d/sites/voltastella/media/'
def sfera(n,out,L,soglia=14,q=86,margine=1.5):
    im=Image.open('wm/'+n).convert('RGB'); a=np.asarray(im).astype(float); m=a.max(2)>soglia; lb,k=nd.label(m); sz=nd.sum(m,lb,range(1,k+1)); b=lb==(1+int(np.argmax(sz))); ys,xs=np.where(b); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max()
    cx,cy,rx,ry=(x0+x1)/2,(y0+y1)/2,(x1-x0)/2,(y1-y0)/2; return im,cx,cy,rx,ry
for n,o,L in (('Jupiter_and_its_shrunken_Great_Red_Spot.jpg','giove',760),('Mars_Valles_Marineris.jpeg','marte',620),('Titan_in_true_color.jpg','titano',420),('Moon_nearside_LRO.jpg','luna',1000),('Dione_in_natural_light.jpg','dione',760)):
    im,cx,cy,rx,ry=sfera(n,o,L); r=max(rx,ry) if o in('luna','marte','titano','dione') else None
    if o=='marte': r=776; cx=cy=776
    RX=r or rx; RY=r or ry; h,w=np.asarray(im).shape[:2]; yy,xx=np.mgrid[0:h,0:w]; d=np.hypot((xx-cx)/RX,(yy-cy)/RY); al=np.clip((0.992-d)*RX/2.0,0,1)
    a=np.asarray(im).astype(float)
    if o=='marte':
        # il mosaico ha un angolo mancante in basso: ombra del terminatore, morbida
        s=np.clip(1.02-((xx-cx)*.34+(yy-cy)*.62)/776*1.0,0.05,1); a*= (np.clip(s,0,1)**1.5)[...,None]
    P=np.dstack([a,al*255]).clip(0,255).astype('uint8'); R=max(RX,RY)*1.01; I=Image.fromarray(P,'RGBA').crop((int(cx-R),int(cy-R),int(cx+R),int(cy+R))).resize((L,L),Image.LANCZOS); I.save(M+o+'.webp',quality=84,method=6); print(o,RX,RY,os.path.getsize(M+o+'.webp'))
s=Image.open('wm/Saturn_during_Equinox.jpg').convert('RGB'); a=np.asarray(s).astype(float); m=a.max(2)>16; lb,k=nd.label(nd.binary_dilation(m,iterations=2)); b=lb==(1+int(np.argmax(nd.sum(m,lb,range(1,k+1))))); ys,xs=np.where(b); print('saturno',xs.min(),xs.max(),ys.min(),ys.max(),a.shape)

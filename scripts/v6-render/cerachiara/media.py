# esporta gli elementi fermi: telaio vuoto/pieno, primo piano del favo, mappa di riempimento, ritagli
from PIL import Image
import numpy as np, cv2, json, shutil
from scipy.spatial import cKDTree
Image.MAX_IMAGE_PIXELS=None
B='/tmp/claude-0/s/628897985262/scratchpad/v6/cerachiara/'; M='/home/user/website3d/sites/cerachiara/media/'; rng=np.random.default_rng(2)
v=Image.open(B+'img/telaio_vuoto.png'); p=Image.open(B+'img/telaio_pieno.png'); W,H=v.size
for im,n in((v,'telaio-vuoto'),(p,'telaio-pieno')): im.resize((2048,round(2048*H/W)),Image.LANCZOS).save(M+n+'.webp',quality=80,method=6)
a=Image.open(B+'dl/telaio/t.jpg').convert('RGB'); fx,fy,fw,fh=240,560,8380,2740; x0,y0,x1,y1=2450,1430,4990,2990
c=a.crop((x0,y0,x1,y1)).rotate(180).resize((2048,round(2048*(y1-y0)/(x1-x0))),Image.LANCZOS); c.save(M+'favo.webp',quality=72,method=6)
r=[1-(x1-fx)/fw,1-(y1-fy)/fh,(x1-x0)/fw,(y1-y0)/fh]; print('favo uv',[round(q,5) for q in r],'rapporto telaio',round(H/W,5))
# mappa: ogni celletta si riempie per intero, partendo dal basso al centro (come fanno le api, a macchia)
w=1024; h=round(w*H/W); s=w*97/fw*1.0; pts=[]
for j,y in enumerate(np.arange(-s,h+s,s*.866)):
    for x in np.arange(-s,w+s,s): pts.append((x+(s/2 if j%2 else 0)+rng.normal()*.4,y+rng.normal()*.4))
pts=np.array(pts); t=cKDTree(pts); Y,X=np.mgrid[0:h,0:w]; d,i=t.query(np.dstack([X,Y]).reshape(-1,2)); d=d.reshape(h,w); i=i.reshape(h,w)
u=(pts[:,0]/w-.5)*2; q=(pts[:,1]/h-.55)*2; val=np.sqrt(u**2*.75+q**2*.35)+rng.normal(size=len(pts))*.05+.13*np.sin(pts[:,0]*.013+1)*np.cos(pts[:,1]*.017+.6)+.07*np.sin(pts[:,0]*.031+pts[:,1]*.02); val=(val-val.min())/(val.max()-val.min())
m=val[i]*.94+np.clip(1-d/(s*.5),0,1)*.06; Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).save(M+'ordine.webp',quality=90)
for n in('cucchiaio','cucchiaio-m'): shutil.copy(B+f'img/{n}.webp',M)
for n,L in(('lavanda',1300),('fiordaliso',620),('foglia',680),('margherite',1100),('trifoglio',1200)):
    im=Image.open(B+f'img/{n}.webp'); q=min(1,L/max(im.size)); im.resize((round(im.width*q),round(im.height*q)),Image.LANCZOS).save(M+n+'.webp',quality=82,method=6); print(n,im.size,q)

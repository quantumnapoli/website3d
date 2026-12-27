from PIL import Image, ImageDraw
import numpy as np, cv2
from scipy import ndimage as nd
B='/tmp/claude-0/s/628897985262/scratchpad/v6/cerachiara/'
def lisc(a,s): return cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
# --- cucchiaio
a=np.asarray(Image.open(B+'dl/cucchiaio/c.jpg').convert('RGB')).astype(np.float32); H,W=a.shape[:2]; k=W/1994
mn=a.min(2); al=np.clip((252-mn)/46,0,1); solid=mn<215
lab,n=nd.label(nd.binary_closing(solid,iterations=3)); big=lab==(1+int(np.argmax(nd.sum(solid,lab,range(1,n+1)))))
pieno=nd.binary_fill_holes(big); dentro=lisc(nd.binary_erosion(pieno,iterations=4),1.6)
al=np.maximum(al*lisc(nd.binary_dilation(pieno,iterations=5),1),np.clip(dentro,0,1))
al[nd.binary_erosion(pieno,iterations=8)]=1
col=np.clip((a-(1-al[...,None])*255)/np.maximum(al[...,None],.12),0,255)
def poli(p,s):
    m=Image.new('L',(W,H)); ImageDraw.Draw(m).polygon([(x*k,y*k) for x,y in p],fill=255); return np.clip(lisc(np.asarray(m)/255.,s),0,1)
miele=poli([(930,640),(985,640),(1060,560),(1100,480),(1100,-20),(1140,-20),(1145,480),(1180,600),(1245,715),(1350,790),(1480,800),(1700,845),(1835,925),(1890,1040),(1850,1155),(1800,1250),(1785,1350),(1770,1480),(1735,1580),(1650,1625),(1575,1580),(1547,1480),(1540,1330),(1540,1180),(1512,1040),(1475,960),(1420,925),(1300,870),(1180,800),(1080,748),(1000,705)],5)
tra=poli([(1545,1190),(1690,1225),(1830,1165),(1800,1250),(1790,1350),(1775,1480),(1740,1590),(1650,1630),(1560,1580),(1540,1480),(1530,1330)],16)
tra=np.maximum(tra,poli([(1040,610),(1190,610),(1170,520),(1150,-20),(1090,-20),(1090,480)],10))
R=1500; hh=round(H*R/W); rs=lambda z:cv2.resize(z,(R,hh),interpolation=cv2.INTER_AREA)
pm=rs(col*al[...,None]/255); A=rs(al); C=np.clip(pm/np.maximum(A[...,None],1e-3),0,1)
Image.fromarray((np.dstack([C,A])*255).round().astype(np.uint8),'RGBA').save(B+'img/cucchiaio.webp',quality=86,method=6)
m=np.dstack([rs(tra),rs(miele),np.zeros((hh,R))]); Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).resize((750,hh//2)).save(B+'img/cucchiaio-m.webp',quality=80)
print('cucchiaio',R,hh)
# --- fiori: riquadri in px dell'anteprima 500x587
f=np.asarray(Image.open(B+'dl/fiori/f.jpg').convert('RGB')).astype(np.float32); s=f.shape[1]/500
R_={'lavanda':(25,85,125,565),'fiordaliso':(66,18,166,118),'foglia':(142,52,292,190),'margherite':(112,148,392,552),'trifoglio':(300,232,470,565)}
for n,(x0,y0,x1,y1) in R_.items():
    z=f[int(y0*s):int(y1*s),int(x0*s):int(x1*s)]; h,w=z.shape[:2]; mn=z.min(2)
    al=np.clip((254-mn)/26,0,1); sol=mn<246; lab,c=nd.label(nd.binary_dilation(sol,iterations=6)); ar=nd.sum(sol,lab,range(1,c+1)); kp=lab==1+int(np.argmax(ar))
    al*=kp; g=nd.binary_closing(np.pad(sol&kp,8),iterations=3)[8:-8,8:-8]; h1,c1=nd.label(~g); 
    if c1: 
        a1=nd.sum(~g,h1,range(1,c1+1)); bu=np.isin(h1,[i+1 for i,v in enumerate(a1) if v<(1200 if n=='margherite' else 60)]); g|=bu
    al=np.maximum(al,np.clip(lisc(nd.binary_erosion(g,iterations=2),1),0,1))
    co=np.clip((z-(1-al[...,None])*255)/np.maximum(al[...,None],.1),0,255)
    ys,xs=np.where(al>.2); y0_,y1_,x0_,x1_=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    im=Image.fromarray(np.dstack([co,al*255]).astype(np.uint8),'RGBA').crop((x0_,y0_,x1_,y1_)); L=1500 if n in('lavanda','trifoglio','margherite') else 760
    if max(im.size)>L: q=L/max(im.size); im=im.resize((round(im.width*q),round(im.height*q)),Image.LANCZOS)
    im.save(B+f'img/{n}.webp',quality=84,method=6); print(n,im.size)
o=Image.new('RGB',(2000,1100),(201,195,238)); x=0
for n in ('cucchiaio',*R_):
    t=Image.open(B+f'img/{n}.webp'); q=min(1100/t.height,(800 if n=='cucchiaio' else 330)/t.width); t=t.resize((int(t.width*q),int(t.height*q))); o.paste(t,(x,0),t); x+=t.width+10
o.save(B+'lav/r.jpg',quality=92)

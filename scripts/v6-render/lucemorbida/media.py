import cv2, numpy as np, subprocess, os, glob
from PIL import Image
from scipy.ndimage import gaussian_filter
B='/tmp/claude-0/s/628897985262/scratchpad/v6/lucemorbida'; L=B+'/lav/'; M='/home/user/website3d/sites/lucemorbida/media/'
def sv(src,dst,q=86,size=None):
    i=Image.open(L+src) if isinstance(src,str) else src
    if size: i=i.resize(size,Image.LANCZOS)
    i.save(M+dst,quality=q,method=6,alpha_quality=92); print(dst,i.size,os.path.getsize(M+dst)//1024)
sv('atlante.png','lampade.webp',88)
sv('oggetti.png','poltrona.webp',84); sv('normali.png','poltrona-n.webp',80); sv('piano.png','pavimento.webp',80)
sv('scrivania.png','scrivania.webp',84); sv('scrivania-n.png','scrivania-n.webp',78)
at=Image.open(L+'atlante.png')
for i,n in enumerate(['zafferano','corallo','sabbia','laguna']): sv(at.crop((560*i,0,560*i+560,1000)),n+'.webp',88)
# pomello della cordicella: il collo in ceramica delle lampade, capovolto
p=at.crop((1120+170,14,1120+390,112)); a=np.array(p); 
sv(p.transpose(Image.FLIP_TOP_BOTTOM),'pomello.webp',86,(110,49))
d=Image.open(L+'scrivania.png')
for n,(x0,x1) in dict(nera=(24,276),blu=(286,541),bianca=(545,791),treppiede=(821,1016),gialla=(1028,1256),ottone=(1280,1480)).items(): sv(d.crop((x0*2,30,x1*2,772)),'t-'+n+'.webp',84)
Image.MAX_IMAGE_PIXELS=None
c=Image.open(B+'/ceramica/o.jpg').convert('RGB'); s=Image.open(B+'/scrivania/o.jpg').convert('RGB'); st=Image.open(B+'/stanza/o.jpg').convert('RGB')
K=4096/1500
def cr(i,x,y,w,h,n,k): sv(i.crop((int(x*k),int(y*k),int((x+w)*k),int((y+h)*k))),'m-'+n+'.webp',82)
cr(c,1255,770,190,370,'smalto',K); cr(c,120,770,190,370,'smalto2',K)
k=7531/1500
cr(s,1384,62,56,110,'ottone',k); cr(s,1158,36,54,64,'metallo',k); cr(s,576,60,74,120,'legno',k)
# catena: dal buio alla luce, sempre in avanti
def seq(src,ts,w,h,cart,q,f=None):
    os.makedirs(M+cart,exist_ok=True); v=cv2.VideoCapture(src); fps=v.get(5); tot=0
    for j,t in enumerate(ts):
        v.set(1,int(round(t*fps))); ok,i=v.read()
        if not ok: print('manca',t); continue
        a=w/h; H,W=i.shape[:2]
        if f: i=f(i,j/(len(ts)-1))
        H,W=i.shape[:2]
        if W/H>a: n=int(H*a); o=int((W-n)*.5); i=i[:,o:o+n]
        else: n=int(W/a); o=(H-n)//2; i=i[o:o+n]
        i=cv2.resize(i,(w,h),interpolation=cv2.INTER_AREA); Image.fromarray(i[...,::-1]).save(f'{M}{cart}/{j:02d}.webp',quality=q,method=5); tot+=os.path.getsize(f'{M}{cart}/{j:02d}.webp')
    print(cart,len(ts),tot//1024,'KB')
def terra(i,p):  # il buio diventa blu notte leggibile, il resto e' la ripresa
    f=i.astype(np.float32)/255; lum=f.mean(2,keepdims=True); f=f+np.array([.20,.085,.075])*np.clip(1-lum*3.2,0,1)
    return (f.clip(0,1)*255).astype(np.uint8)
v=L+'catena.mp4'
ts=list(np.linspace(.9,2.2,10))+list(np.linspace(2.28,4.4,18))+list(np.linspace(4.6,7.6,8))
seq(v,ts,1600,844,'terra',76,terra); seq(v,ts,900,1100,'terra-p',72,lambda i,p:terra(i[:, int(i.shape[1]*.40):],p))
def col(i,p):
    f=i.astype(np.float32)/255; f=np.power(f,.88); m=f.mean(2,keepdims=True); f=m+(f-m)*1.35; f=f*np.array([.97,1.0,1.05]); return (f.clip(0,1)*255).astype(np.uint8)
ts=np.linspace(.3,20.2,48); seq(L+'colata.mp4',ts,1440,810,'colata',66,col); seq(L+'colata.mp4',ts[::1],760,860,'colata-p',60,lambda i,p:col(i[:, :int(i.shape[1]*.80)],p))

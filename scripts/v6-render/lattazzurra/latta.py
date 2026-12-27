import sys,cv2,numpy as np
from scipy.interpolate import splprep,splev
from scipy.ndimage import gaussian_filter as gf, distance_transform_edt as edt
W=sys.argv[1]
im=cv2.imread(W+'/dl/latta/a.jpg').astype(np.float32); H,Wd=im.shape[:2]
def sm(p,n=600,s=6):
    p=np.array(p+[p[0]],float); t,u=splprep(p.T,s=s*len(p),per=True); x,y=splev(np.linspace(0,1,n),t); return np.stack([x,y],1)
def poly(p,ss=4):
    m=np.zeros((H*2,Wd*2),np.uint8); cv2.fillPoly(m,[np.round(p*2*16).astype(np.int32)],255,cv2.LINE_AA,4); return cv2.resize(m,(Wd,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
z=lambda P:[(640+(x-200)/1.6667,760+(y-750)/1.6667) for x,y in P]
est=sm(z([(243,1140),(268,1100),(290,1010),(330,950),(385,915),(560,875),(720,840),(880,815),(1010,817),(1080,838),(1140,868),(1190,915),(1225,1000),(1240,1110),(1240,1230),(1215,1330),(1180,1395),(1130,1440),(1050,1470),(950,1482),(850,1482),(700,1450),(540,1412),(380,1380),(320,1330),(285,1260),(270,1180)]),s=1)
buco=sm(z([(705,1060),(725,1000),(770,935),(830,900),(900,885),(990,887),(1060,905),(1110,945),(1145,990),(1165,1050),(1168,1200),(1155,1290),(1120,1360),(1060,1405),(990,1420),(900,1418),(830,1398),(770,1350),(730,1290),(705,1200)]),s=1)
anello=np.clip(poly(est)-poly(buco),0,1)
# contorno esterno della latta: soglia sul bianco lungo i raggi
g=im.min(2); x0,y0,x1,y1=591,468,2396,1536
cx,cy=(x0+x1)/2,(y0+y1)/2
pts=[]
for a in np.linspace(0,2*np.pi,360,endpoint=False):
    d=np.array([np.cos(a),np.sin(a)]); 
    # dal superellissoide verso dentro: primo gradiente forte
    best=None
    rs=np.arange(1100,430,-.5); xs=cx+d[0]*rs; ys=cy+d[1]*rs; ok=(xs>2)&(xs<Wd-3)&(ys>2)&(ys<H-3)
    v=cv2.remap(g,xs.astype(np.float32)[None],ys.astype(np.float32)[None],1)[0]; v[~ok]=255
    dv=v[:-8]-v[8:]; lim=(np.maximum(np.abs(xs-cx)-(x1-x0)/2,np.abs(ys-cy)-(y1-y0)/2)<10)[:-8]
    i=np.flatnonzero((dv>28)&lim); i=i[0]+4 if len(i) else len(rs)//2; pts.append((xs[i],ys[i]))
P=np.array(pts); 
from scipy.signal import medfilt
r=np.hypot(P[:,0]-cx,P[:,1]-cy); r=medfilt(np.r_[r[-9:],r,r[:9]],9)[9:-9]; a=np.linspace(0,2*np.pi,360,endpoint=False)
P=np.stack([cx+np.cos(a)*r,cy+np.sin(a)*r],1); out=poly(sm([tuple(p) for p in P],2000,s=.4)); out=np.clip((edt(out>.5)-3)/2+.5,0,1)
sd=edt(out>.5)
D=62 # spessore del bordo fino al piano del coperchio
cop=np.clip((sd-D)/2+.5,0,1)
print('bbox',P.min(0),P.max(0))
# coperchio senza anello: si specchia la meta' destra
fl=cv2.flip(im,1); off=int(round(2*cx-Wd)); fl=np.roll(fl,off+1,1)
mb=gf(cv2.dilate((anello>.02).astype(np.float32),np.ones((31,31))),9)[...,None]; mb=np.clip(mb*1.6,0,1)
# le sbavature attorno alla bocca dell'anello
mb2=np.zeros((H,Wd),np.float32); cv2.rectangle(mb2,(655,770),(1300,1240),1,-1); mb=np.maximum(mb,gf(mb2,12)[...,None]*cop[...,None])
kl=gf(im,(40,40,0)); kf=gf(fl,(40,40,0)); fl2=fl
piano=im*(1-mb)+fl2*mb
X0,Y0,X1,Y1=560,440,2428,1564; S=1536/(X1-X0); sz=(1536,round((Y1-Y0)*S)); print(sz)
def cut(a): return cv2.resize(a[Y0:Y1,X0:X1],sz,interpolation=cv2.INTER_AREA)
def rgba(c,al,n):
    o=np.dstack([cut(c),cut(al)*255]); cv2.imwrite(W+'/out/'+n,np.clip(o,0,255).astype(np.uint8))
rgba(im,out,'chiusa.png'); rgba(piano,cop,'coperchio.png')
np.save(W+'/out/geo.npy',{'S':S,'X0':X0,'Y0':Y0,'sz':sz},allow_pickle=True)
# anello: ritaglio
ax0,ay0,ax1,ay1=648,780,1272,1212; o=np.dstack([im,anello*255])[ay0:ay1,ax0:ax1]; cv2.imwrite(W+'/out/anello.png',cv2.resize(o,None,fx=S,fy=S,interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8))
print('anello',[(v-X0)*S/sz[0] for v in(ax0,ax1)],[(v-Y0)*S/sz[1] for v in(ay0,ay1)])
# interno vuoto: fondo in metallo + pareti
met=piano; ins=np.clip((sd-D),0,None)
fondo=met*.62; shade=np.ones((H,Wd),np.float32)
# parete: 46 px, chiara in basso e scura in alto
yy,xx=np.mgrid[0:H,0:Wd].astype(np.float32); gy,gx=np.gradient(gf(sd.astype(np.float32),6)); nn=np.hypot(gx,gy)+1e-6; ny=gy/nn; nx=gx/nn
par=np.clip(1-ins/58,0,1); cost=.5+.5*np.sin(np.where(np.abs(ny)>np.abs(nx),xx,yy)/5.2)
luce=np.clip(.42-.36*ny-.12*nx,0.05,1)
muro=(70+150*luce)*(.86+.14*cost)
w=np.clip((58-ins)/3,0,1)[...,None]
occ=np.clip(ins/ 210,0,1)**.6; so=np.clip(1-(np.clip(cy-yy,0,None)/520)**2*.45,0,1)
# ombra del bordo superiore
sh=gf((cv2.warpAffine(1-cop,np.float32([[1,0,6],[0,1,70]]),(Wd,H))),26); 
f=fondo*(.55+.45*occ)[...,None]*(1-.6*sh)[...,None]
m3=np.dstack([muro*.93,muro*.99,muro])*(1-.35*sh)[...,None]*(.55+.45*np.clip(ins/30,0,1))[...,None]
v=f*(1-w)+m3*w; rgba(v,np.clip((sd-D+3)/2+.5,0,1),'vuota.png')
# bordo solo
rgba(im,np.clip(out-np.clip((sd-D-1)/2+.5,0,1),0,1),'bordo.png')
# anteprime
def su(n,bg):
    q=cv2.imread(W+'/out/'+n,-1).astype(np.float32); a=q[...,3:]/255; return q[...,:3]*a+np.array(bg)*(1-a)
A=[su('chiusa.png',(58,91,255)),su('coperchio.png',(200,90,20)),su('vuota.png',(58,91,255))]
b=cv2.imread(W+'/out/bordo.png',-1).astype(np.float32); A[2]=A[2]*(1-b[...,3:]/255)+b[...,:3]*b[...,3:]/255
an=su('anello.png',(60,200,255)); an=cv2.copyMakeBorder(an,0,sz[1]-an.shape[0],0,sz[0]-an.shape[1],0,value=(60,200,255))
cv2.imwrite(W+'/v2.jpg',cv2.resize(np.vstack([np.hstack(A[:2]),np.hstack([A[2],an])]),None,fx=.55,fy=.55,interpolation=3))

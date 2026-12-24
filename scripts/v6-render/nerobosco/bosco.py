# sfondo dell'apertura: verde sfocato, tronco con muschio e sottobosco presi dalla ripresa, senza persone né cane
import cv2, numpy as np
W='/tmp/claude-0/s/628897985262/scratchpad/v6/nerobosco/'; a,b,c=[cv2.imread(W+f'hf/{k}.jpg').astype(np.float32) for k in 'abc']
S=(1920,1080); v=np.rot90(b[0:760,1840:2050]); v=cv2.resize(cv2.GaussianBlur(v,(0,0),7),S,interpolation=cv2.INTER_CUBIC); v=cv2.GaussianBlur(v,(0,0),26)
yy,xx=np.mgrid[0:1080,0:1920].astype(np.float32); v*=(1.18-.55*(yy/1080)**1.5)[...,None]
def posa(v,src,x0,x1,larg,dx,flip,blur,bordo,y0=0,y1=2160):
    p=src[y0:y1,x0:x1]; 
    if flip: p=p[:,::-1]
    k=larg/p.shape[1]; p=cv2.resize(p,(larg,int(p.shape[0]*k)),interpolation=cv2.INTER_AREA)
    if blur: p=cv2.GaussianBlur(p,(0,0),blur)
    m=np.zeros(p.shape[:2],np.float32); xs=np.arange(larg,dtype=np.float32); rnd=cv2.GaussianBlur(np.random.default_rng(3).normal(size=(p.shape[0],1)).astype(np.float32),(0,0),40)*bordo*3
    m=np.clip(((larg-xs)[None] if flip else xs[None])/bordo-.1+rnd/bordo*.6,0,1); m=m*m*(3-2*m)
    h=min(p.shape[0],1080); p=p[-h:] ; m=m[-h:]; Y=1080-h; v[Y:,dx:dx+larg]=v[Y:,dx:dx+larg]*(1-m[...,None])+p*m[...,None]
np.random.seed(1)
posa(v,a,2830,3840,760,1160,False,1.2,260,0,1436)
v=np.clip((v/255)**.86*1.08,0,1); hsv=cv2.cvtColor(v.astype(np.float32),cv2.COLOR_BGR2HSV); hsv[...,1]=np.clip(hsv[...,1]*1.12,0,1); v=cv2.cvtColor(hsv,cv2.COLOR_HSV2BGR)
cv2.imwrite(W+'out/bosco.png',v*255)


# foglie del sottobosco, staccate dalle piante già scontornate; zolle ricavate dall'humus
t=cv2.imread(W+'out/terra.png',-1)
def foglia(nome,l,dst=520):
    p=np.array([(x*2.048,y*2.048-455) for x,y in l],np.float32); x0,y0=p.min(0).astype(int)-4; x1,y1=p.max(0).astype(int)+4; y0=max(y0,0); c=t[y0:y1,x0:x1].astype(np.float32); m=np.zeros(c.shape[:2],np.float32); q=((p-[x0,y0])*8).astype(np.int32); cv2.fillPoly(m,[q],1,cv2.LINE_AA,3); m=cv2.GaussianBlur(m,(0,0),1); c[...,3]*=m; k=dst/max(c.shape[:2]); cv2.imwrite(W+f'out/{nome}.png',cv2.resize(c,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC).clip(0,255).astype(np.uint8))
foglia('foglia1',[(268,280),(275,250),(300,236),(340,236),(356,250),(360,285),(352,312),(335,325),(316,329),(298,325),(277,310)])
foglia('foglia2',[(714,302),(722,276),(750,265),(790,266),(808,285),(803,315),(785,340),(750,351),(728,344),(710,325)])
foglia('foglia3',[(614,350),(650,348),(678,333),(712,340),(741,378),(732,402),(700,418),(668,417),(668,392),(640,370)])
rng=np.random.default_rng(5)
for i,(x,y) in enumerate(((300,1010),(1500,1010),(900,1120))):
    n=260; c=t[y-400:y-400+n,x:x+n].astype(np.float32).copy(); yy,xx=np.mgrid[0:n,0:n]; r=np.hypot(xx-n/2,yy-n/2); an=np.arctan2(yy-n/2,xx-n/2); b=n*.33*(1+.16*np.sin(an*2+i)+.10*np.sin(an*5+i*2)+.05*np.sin(an*11+i)); nz=cv2.GaussianBlur(rng.normal(size=(n,n)).astype(np.float32),(0,0),4)*60
    a=np.clip((b+nz-r)/3,0,1); sh=np.clip(1.35-.9*((xx-n*.3)+(yy-n*.25))/n,.35,1.4); c[...,:3]*=(sh*1.3)[...,None]; c[...,3]=a*255; cv2.imwrite(W+f'out/zolla{i+1}.png',c.clip(0,255).astype(np.uint8))

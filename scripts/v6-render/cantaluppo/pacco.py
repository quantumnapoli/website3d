# due passate: superficie della schiuma per colonna e per fotogramma (sale soltanto), poi fotogrammi impacchettati: colore a sinistra, maschera a destra
import numpy as np,json,os,sys,subprocess
from PIL import Image
from scipy import ndimage as nd
from multiprocessing import Pool
B='/tmp/claude-0/s/628897985262/scratchpad/v6/cantaluppo'; W,H=1216,1440; N=362; X=np.arange(W)/W; Yf=np.arange(H)[:,None]/H
P=np.asarray(Image.open(B+'/piatto.png')).astype('f4'); cxs=lambda y:.443+.105*y
def leggi(k): return np.asarray(Image.open(f'{B}/fr/{k:03d}.png')).astype('f4')
def forza(f): d=np.abs(f-P).max(2); chi=(P[...,2]-f[...,2])-(P[...,0]-f[...,0]); return d,nd.gaussian_filter(np.maximum(d*.6,chi*1.3),2.2)
def uno(k):
    d,s=forza(leggi(k)); o=X[None]-cxs(Yf); band=(o>-.07)&(o<.10)
    on=(s>(7.5 if k<200 else 5.5))&~(band&(k<235)); on=nd.binary_closing(np.pad(on,20),iterations=7)[20:-20,20:-20]
    lb,n=nd.label(on); c0=np.isin(lb,[i for i in np.unique(lb[-6:]) if i]); return np.where(c0.any(0),c0.argmax(0),H).astype('f4')
def due(a):
    k,ys=a; f=leggi(k); d,s=forza(f)
    yc=float(np.median(ys[int(.2*W):int(.8*W)]))
    if k<235:
        for _ in range(3):
            c=cxs(min(1,yc/H)); bnd=(X-c>-.085)&(X-c<.115); yi=ys.copy(); ysm=nd.median_filter(ys,61) if k<205 else ys; yi[bnd]=np.interp(X[bnd],X[~bnd],ysm[~bnd]); yc=float(np.interp(c,X,yi))
        if k>=150: # dove la schiuma si vede anche dietro il getto si usa la misura vera
            v=nd.gaussian_filter(np.where(s>6,1.,0),3)>.7; ru=nd.uniform_filter1d(v.astype('f4'),31,axis=0,origin=-15)>.93; yv=np.where(ru.any(0),ru.argmax(0),H).astype('f4'); g=bnd&(np.abs(X-cxs(yc/H))>.035)&(yv<yi)&(yv>yi-.06*H); yi[g]=yv[g]
    else: yi=ys; yc=float(np.interp(.45,X,yi))
    if k<186: yi=np.where((X>.2)&(X<.84),np.maximum(yi,nd.gaussian_filter1d(yi,60)-9),yi)
    if k<190: # niente picchi intorno al getto: la schiuma non sale sopra la sua curva
        m=(X>.13)&(X<.87)&(yi<H-4)
        if m.sum()>300:
            for _ in range(4): c3=np.polyfit(X[m],yi[m],3); r=np.polyval(c3,X)-yi; m2=m&(r<9); m=m2 if m2.sum()>250 else m
            q=(X>.13)&(X<.87); yi[q]=np.maximum(yi[q],np.polyval(c3,X[q])-11)
    yi=nd.median_filter(yi,41); yi=nd.gaussian_filter1d(yi,3)
    Y=np.arange(H)[:,None]; M=np.clip((Y-yi[None])/2+.5,0,1)
    fill=nd.binary_fill_holes(nd.binary_closing(np.pad(s>4,40),iterations=14)[40:-40,40:-40]); est=(X<.07)|(X>.93); M[:,est]=np.minimum(M[:,est],fill[:,est]); M=nd.gaussian_filter(M,1.3)
    o=X[None]-cxs(Yf); g=np.where((o>-.09)&(o<.11)&(Y<yi[None]+4),np.clip((d-5)/22,0,.8),0); M=np.clip(np.maximum(M,nd.gaussian_filter(g,1.5)),0,1)
    return f,M,yc/H
def impacca(f,M,w,h):
    c=Image.fromarray(np.clip(f,0,255).astype('u1')).resize((w,h),Image.LANCZOS); m=Image.fromarray((M*255).astype('u1')).resize((w//2,h//2),Image.LANCZOS); o=Image.new('RGB',(w+w//2,h),(0,0,0)); o.paste(c,(0,0)); o.paste(Image.merge('RGB',(m,m,m)),(w,0)); return o
S='/home/user/website3d/sites/cantaluppo/media'; SEQ=[round(8+i*(361-8)/119) for i in range(120)]
def tre(a):
    k,ys=a; f,M,y=due(a); impacca(f,M,800,948).save(f'{B}/vid/{k:03d}.png',compress_level=1)
    if k in SEQ:
        n=SEQ.index(k); impacca(f,M,1104,1308).save(f'{S}/g/{n:03d}.webp',quality=72,method=5); impacca(f,M,640,758).save(f'{S}/p/{n:03d}.webp',quality=68,method=5)
    if k==361: impacca(f,M,1216,1440).save(f'{B}/ultimo.png')
    r=np.abs(f-P).max(2)[12:70].clip(6)-6; r[:,(X<.30)|(X>.62)]=0; w=r.sum(0); g=float((w*X).sum()/w.sum()) if w.sum()>1500 else 0
    return round(y,4),round(g,4)
if __name__=='__main__':
    for d in (B+'/vid',S+'/g',S+'/p'): os.makedirs(d,exist_ok=True)
    with Pool(3) as p:
        if os.path.exists(B+'/ys.npy') and 'rifai' not in sys.argv: R=np.load(B+'/ys.npy')
        else: R=np.array(p.map(uno,range(N),chunksize=6)); np.save(B+'/ys.npy',R)
        A=R.copy(); K=205; env=np.maximum.accumulate(A[:K+1][::-1],axis=0)[::-1]; A[:K+1]=np.where(A[:K+1]<env-.025*H,env,A[:K+1]); A=nd.median_filter(A,(5,1))
        np.save(B+'/A.npy',A)
        if 'prova' in sys.argv:
            t=[]
            for k in [44,52,60,70,90,110,150,170,185,205]:
                f,M,y=due((k,A[k])); o=f*M[...,None]+(1-M[...,None])*f*np.array([.70,.88,.95]); t.append(np.asarray(Image.fromarray(o.astype('u1')).resize((400,474)))); print(k,round(y,3))
            Image.fromarray(np.hstack(t)).save(B+'/mat.jpg',quality=88)
        else:
            Y=p.map(tre,[(k,A[k]) for k in range(N)],chunksize=4); json.dump({'y':[a for a,_ in Y],'x':[b for _,b in Y],'seq':SEQ},open(B+'/schiuma.json','w')); print('FATTO')

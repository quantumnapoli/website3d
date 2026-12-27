# Mappe della pagnotta vista dall'alto: altezze e colori, cruda e cotta. Cerchi di farina del cestino di lievitazione.
import cv2,numpy as np
from scipy.spatial import cKDTree
W='/tmp/claude-0/s/628897985262/scratchpad/v6/crostanera/'; N=2048; rng=np.random.default_rng(11)
def rum(s,seed,ott=3):
    r=np.random.default_rng(seed); o=np.zeros((N,N),np.float32); a=1
    for i in range(ott):
        q=max(int(N/(s/2**i))+3,4); g=r.standard_normal((q,q)).astype(np.float32); o+=a*cv2.resize(g,(N,N),interpolation=cv2.INTER_CUBIC); a*=.5
    return (o-o.mean())/o.std()
y,x=np.mgrid[-1:1:N*1j,-1:1:N*1j].astype(np.float32); th=np.arctan2(y,x)
def bordo(t): return 1+.012*np.cos(2*t+.6)+.008*np.cos(3*t-1.1)+.004*np.cos(5*t+2)
r=np.hypot(x,y)+.006*rum(420,1)+.0016*rum(90,2)
giri=11.4; arco=np.arcsin(np.clip(r/.93,0,1))/(np.pi/2); fas=np.clip((.97-r/.9)/.12,0,1); ph=(arco*giri-th/(2*np.pi))%1; cre=.5+.5*np.cos(2*np.pi*(ph-.5)); attivo=np.clip((r-.04)/.06,0,1)*(.25+.75*fas)
trama=.5+.5*np.sin(th*np.maximum(np.round(r*70),8)+rum(200,3)*.5)       # segni del giunco lungo il cerchio
n1,n2,n3,g=rum(260,4),rum(60,5),rum(14,6),rum(4,7)
far=np.clip(.66+.62*(cre-.5)*attivo+.09*n2+.07*n1+.06*n3,0,1); far*=np.clip(1.2-np.clip(r-.70,0,1)*2.6+.15*n1,0,1)
# cruda
ruga=rum(150,8,4); hz=.0105*cre**1.6*attivo*(1+.10*trama)+.0030*n1+.0006*ruga+.0004*n3+.0011*far*g*.3; base=np.array([172,206,228],np.float32); fw=np.array([238,245,249],np.float32)
f=np.clip(far*1.0+.05*g,0,1)[...,None]; punt=np.clip((rum(9,9)-2.1)*1.2,0,1)[...,None]
c=base*(1+.035*n1+.02*n3)[...,None]*(1-f)+fw*(1+.012*g)[...,None]*f; c=c*(1-punt*.42)+np.array([60,92,130])*punt*.42; cv2.imwrite(W+'cruda_c.png',c.clip(0,255).astype(np.uint8)); np.save(W+'cruda_h.npy',hz.astype(np.float32))
# cotta
T=lambda n,k: np.tile(cv2.resize(cv2.imread(W+f'tex_{n}.png'),(k,k),interpolation=cv2.INTER_AREA),(N//k+1,N//k+1,1))[:N,:N].astype(np.float32)
cr=T('crosta',1024); fa=T('farina',1024); fa=fa/fa.mean()*np.array([196,214,226]).mean()*np.array([.93,1.0,1.06]); lum=cv2.cvtColor(cr.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32); hb=lum-cv2.GaussianBlur(lum,(0,0),14)
pts=rng.random((3000,2))*N; d,_=cKDTree(pts).query(np.dstack([x*N/2+N/2+7*n2,y*N/2+N/2+7*rum(60,12)]).reshape(-1,2),k=2,workers=2); cre2=(d[:,1]-d[:,0]).reshape(N,N).astype(np.float32); lar=1.2+2.3*np.clip(rum(300,13)-.25,-1.2,1.7); crepa=np.clip((lar-cre2)/1.4+.5,0,1)
fb=np.clip(.68+.80*(cre-.5)*attivo+.17*n2+.20*n1+.12*n3+.05*g,0,1); fb*=np.clip(1.25-np.clip(r-.50,0,1)*2.9+.28*n1,0,1); fb=fb*(1-crepa*.85); fb=np.clip(fb+.12*g*fb,0,1)
bruc=np.clip(.92+.10*n1-.05*n2,.6,1.15)[...,None]; cr=cr*bruc*np.array([.80,.90,1.05]); c=cr*(1-fb[...,None])+fa*fb[...,None]; cv2.imwrite(W+'cotta_c.png',c.clip(0,255).astype(np.uint8))
hz=.0085*cre**1.4*attivo+.007*n1+.0022*ruga+np.clip(hb,-30,40)*.00004*(1-fb)+.0011*fb-.0022*crepa*np.clip(fb+.35,0,1); np.save(W+'cotta_h.npy',hz.astype(np.float32)); print('ok')

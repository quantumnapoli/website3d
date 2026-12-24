# Porta nel sito render e fotogrammi della ripresa in webp. Uso: python3 -I confeziona.py <cartella di lavoro> <media del sito> [video]
import cv2, numpy as np, sys, os
W,S=sys.argv[1]+'/',sys.argv[2]+'/'; F,P=W+'render/f/',W+'render/'
def w(n,im,q): cv2.imwrite(S+n,im,[cv2.IMWRITE_WEBP_QUALITY,q])
def sc(im,l,h):
    f=im.astype('f4'); a=f[...,3:]/255; f[...,:3]*=a; f=cv2.resize(f,(l,h),interpolation=cv2.INTER_AREA if im.shape[1]>=l else cv2.INTER_CUBIC); f[...,:3]/=np.maximum(f[...,3:]/255,1e-3); return f.clip(0,255).astype('u1')
def leggi(*n):
    for x in n:
        if os.path.exists(x):
            i=cv2.imread(x,-1)
            if i is not None: return i,x
    raise SystemExit('manca '+n[0])
for n in ('giorno','controluce','fuoco'):
    i,x=leggi(F+n+'.png',P+'a_'+n+'.png'); w(n+'.webp',sc(i,1000,1400),84); print(n,x)
i,x=leggi(F+'altri.png',P+'al.png'); i=sc(i,1400,700); a=(i[...,3]>20).any(0); xs=np.where(a)[0]; tagli=np.split(xs,np.where(np.diff(xs)>8)[0]+1); print('altri',x,[(t[0],t[-1]) for t in tagli])
for k,t in enumerate(tagli[:3]):
    c=(t[0]+t[-1])//2; o=np.zeros((700,500,4),'u1'); a0=max(0,c-250); b0=min(1400,c+250); q=i[:,a0:b0].copy(); q[:,(np.arange(a0,b0)<t[0]-2)|(np.arange(a0,b0)>t[-1]+2)]=0; o[:,a0-(c-250):a0-(c-250)+q.shape[1]]=q; w(f'altro{k+1}.webp',sc(o,360,504),82)
finali=all(os.path.exists(F+f'g{k}.png') for k in range(8))
for k in range(8):
    i,x=leggi(F+f'g{k}.png',P+f'p{k//2+1}.png'); h=i.shape[0]//2
    for j in (0,1):
        q=(i[:h] if (j if finali else k%2)==0 else i[h:]).copy()
        n,lab,st,_=cv2.connectedComponentsWithStats((q[...,3]>0).astype('u1')); [q.__setitem__(lab==c,0) for c in range(1,n) if (st[c,1]==0 or st[c,1]+st[c,3]==len(q)) and st[c,3]<h*.1]  # spigolo della cesta che sborda dalla posa sopra
        w(f'gonfia/{2*k+j:02d}.webp',sc(q,1120,700),80)
    print(k,x)
if len(sys.argv)>3:
    for d,q in (('g',82),('p',80)):
        for k in range(64):
            I=cv2.imread(W+f'seq/{d}/{k+1:03d}.png').astype('f4')/255
            I=I**.86; L=I.mean(-1,keepdims=True); I=I+(1-np.clip(L/.35,0,1))*np.array([.055,.035,.03])  # ombre appena più chiare e fredde
            w(f'{d}/{k:02d}.webp',(I*255).clip(0,255).astype('u1'),q)

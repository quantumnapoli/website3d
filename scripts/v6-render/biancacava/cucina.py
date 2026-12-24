# Cucina: foto, maschera (rosso = fianco dell'isola, verde = piano) e luce della foto senza le vene.
import numpy as np, sys, cv2
W,OUT=sys.argv[1:3]
a=cv2.imread(f'{W}/dl/cucina/s.jpg'); a=cv2.resize(a,(2100,1400),interpolation=cv2.INTER_AREA)
c=lambda P:np.array([[1100+x/3,730+y/3] for x,y in P])
def poly(m,P,v=255): cv2.fillPoly(m,[np.round(np.array(P)*16).astype(np.int32)],v,cv2.LINE_AA,4)
fr=np.zeros((1400,2100),np.uint8); tp=fr.copy(); oc=fr.copy()
poly(fr,[(1151,844),(1560,844),(1562.5,1267),(1151,1267)])
poly(tp,[(1151,844),(1560,844),(1308.5,754),(1124,754),(1124,769.5)])
poly(oc,c([(470,68),(486,89),(529,89),(545,68)]))
poly(oc,c([(224,174),(250,165),(303,158),(320,154),(360,151),(375,131),(410,122),(435,143),(465,137),(497,151),(525,153),(552,163),(600,171),(615,184),(590,200),(540,216),(490,233),(478,249),(420,251),(340,246),(308,236),(298,222),(260,204)]))
poly(oc,c([(774,228),(804,217),(805,177),(890,175),(917,189),(918,214),(896,226),(928,233),(920,241),(860,249),(800,244)]))
tp=(tp.astype(float)*(1-oc/255.)).astype(np.uint8)
f=a.astype(np.float32)/255
def media(m,s):
    k=cv2.erode(m,np.ones((5,5)))/255.; k=k.astype(np.float32); n=cv2.GaussianBlur(f*k[...,None],(0,0),s); d=cv2.GaussianBlur(k,(0,0),s); return n/np.maximum(d,1e-3)[...,None]
L=np.where((fr>0)[...,None],media(fr,60),media(tp,16))
g=L.mean(2,keepdims=True); L=g+(L-g)*.55
L=np.where(((fr>0)|(cv2.dilate(tp,np.ones((7,7)))>0))[...,None],L,1)
cv2.imwrite(f'{OUT}/cucina.webp',a,[cv2.IMWRITE_WEBP_QUALITY,74])
x=slice(1060,1620);y=slice(730,1300)   # solo la zona dell'isola
cv2.imwrite(f'{OUT}/isola-m.png',cv2.merge([np.zeros_like(fr),tp,fr])[y,x]); cv2.imwrite(f'{OUT}/isola-l.webp',cv2.resize(np.clip(L[y,x]*255,0,255).astype('uint8'),(280,285)),[cv2.IMWRITE_WEBP_QUALITY,85])

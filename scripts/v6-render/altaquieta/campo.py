# ALTAQUIETA ─ dalla foto (licenza Envato) ai piani: campo in primo piano scontornato e raddrizzato, colline nella nebbia senza campo
import cv2, numpy as np, sys
I=cv2.imread(sys.argv[1]+'/dl/campo/f.jpg'); O=sys.argv[1]+'/img/'
S=3600; k=S/I.shape[1]; I=cv2.resize(I,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); H=I.shape[0]; q=S/1500
xs=np.arange(S); cr=np.interp(xs/q,[0,200,420,620,830,1000,1270,1500],[638,683,722,775,838,880,940,980])*q
lab=cv2.cvtColor(I,cv2.COLOR_BGR2LAB).astype('f4'); b=lab[...,2]-128; L=lab[...,0]
key=np.clip((b-9)/12,0,1); scuro=np.clip((118-L)/30,0,1)*np.clip((b-3)/5,0,1); key=np.maximum(key,scuro)
yy=np.arange(H)[:,None]; d=(yy-cr[None,:])/q    # px (scala 1500) sotto la cresta
a=np.where(d>16,1,np.where(d<-42,0,key)); g=np.clip((d-2)/12,0,1); a=np.maximum(a,g*(d>2)); a=a.astype('f4')
# colore del campo: togli il velo di nebbia dai bordi
F=I.astype('f4')/255; m=(a>.97).astype('f4'); den=cv2.blur(m,(41,41))+1e-4; med=cv2.blur(F*m[...,None],(41,41))/den[...,None]; F=np.where((a[...,None]<.97)&(den[...,None]>.02),F*.55+med*.45,F)
# raddrizza: taglio verticale, gli steli restano dritti
res=.085; sh=(cr-cr[0])-res*xs; X=int(1080*q); out=np.zeros((H+400,X,4),'f4')
for x in range(X):
    s=int(round(sh[x])); c=np.r_[F[:,x],np.repeat(F[-1:,x],400,0)]; al=np.r_[a[:,x],np.ones(400)]
    if s>0: c=np.r_[c[s:],np.repeat(c[-1:],s,0)]; al=np.r_[al[s:],np.ones(s)]
    out[:,x,:3]=c; out[:,x,3]=al
top=int(cr[0]-60*q); bot=int((1124-(880-638)+.085*1000)*q); out=out[top:bot]; print('campo',out.shape,'cresta y',60*q)
f=2600/X; out=cv2.resize(out,None,fx=f,fy=f,interpolation=cv2.INTER_AREA); cv2.imwrite(O+'campo.png',(np.clip(out,0,1)*255).astype('u1'))
# colline: sotto la cresta si riempie di nebbia
B=cv2.resize(I,(2000,int(H*2000/S)),interpolation=cv2.INTER_AREA).astype('f4')/255; h=B.shape[0]; c2=np.interp(np.arange(2000)*1.8,xs,cr)/1.8-60; y=np.arange(h)[:,None]
neb=np.array([.905,.888,.878]); lim=np.minimum(c2,980)
t=np.clip((y-(lim[None,:]-230))/230,0,1); t=t*t*(3-2*t); G=np.where((y>lim[None,:])[...,None],neb,B); G=B*(1-t[...,None])+neb*t[...,None]
G=G[:1180]; al=np.ones(G.shape[:2],'f4'); al*=np.clip(np.arange(1180)/300,0,1)[:,None]**1.2; al*=np.clip((1180-np.arange(1180))/160,0,1)[:,None]
cv2.imwrite(O+'colline.png',(np.dstack([G,al])*255).clip(0,255).astype('u1'))

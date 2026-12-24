# ALTAQUIETA ─ banchi di nebbia ripetibili in orizzontale e fiamma scontornata dalla foto
import numpy as np, cv2, sys
O=sys.argv[1]+'/img/'; R=np.random.default_rng(11)
def fbm(w,h,fx,fy,ott,ro=.52,seme=0):
    r=np.random.default_rng(seme); o=np.zeros((h,w),'f4'); a=1; t=0
    for i in range(ott):
        gx,gy=fx*2**i,fy*2**i; g=r.random((gy+4,gx)).astype('f4'); g=np.c_[g[:,-2:],g,g[:,:3]]; x=np.arange(w)/w*gx+2; y=np.arange(h)/h*gy+1
        X,Y=np.meshgrid(x.astype('f4'),y.astype('f4')); o+=a*cv2.remap(g,X,Y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); t+=a; a*=ro
    return o/t
def warp(im,dx,dy):
    h,w=im.shape; X,Y=np.meshgrid(np.arange(w,dtype='f4'),np.arange(h,dtype='f4')); P=np.c_[im,im]; return cv2.remap(P,((X+dx)%w).astype('f4'),np.clip(Y+dy,0,h-1).astype('f4'),cv2.INTER_LINEAR)
def ss(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def banco(n,w,h,seme,bassa,alta,fx=3,fy=3):
    n1=fbm(w,h,fx,fy,7,.55,seme); q1=fbm(w,h,fx,fy,5,.5,seme+1)-.5; q2=fbm(w,h,fx,fy,5,.5,seme+2)-.5; d=warp(n1,q1*520,q2*300); d2=warp(fbm(w,h,fx*2,fy*2,6,.55,seme+5),q2*260,q1*160); d=d*.72+d2*.28
    y=np.linspace(0,1,h)[:,None]; inv=ss(y,.0,.42)*(1-ss(y,.62,1.)); a=ss(d+(inv-1)*.38,bassa,alta)*ss(y,0,.12)*(1-ss(y,.86,1))
    # luce dall'alto: differenza di densità
    l=cv2.GaussianBlur(d,(0,0),9); luce=np.clip((l-np.roll(l,-16,0))*9+.5,0,1); c=np.stack([.965+.035*luce,.945+.05*luce,.93+.065*luce],-1); c=np.clip(c-(1-luce)[...,None]*np.array([.03,.055,.075]),0,1)
    cv2.imwrite(O+n+'.png',(np.dstack([c,a*.96])*255).clip(0,255).astype('u1'))
banco('nebbia1',1800,900,3,.36,.60); banco('nebbia2',1800,760,21,.42,.62,4,3)
# fiamma: dalla foto della coppia, su stoffa gialla e arancione (poco blu): il canale blu fa da maschera
I=cv2.imread(sys.argv[1]+'/dl/coppia/f.jpg').astype('f4')/255; k=I.shape[1]/900; I=I[int(172*k):int(566*k),int(335*k):int(460*k)]
B,G,Rr=I[...,0],I[...,1],I[...,2]; h,w=B.shape; y=np.arange(h)[:,None]/h
a=np.maximum(ss(B,.50,.78),ss(Rr,.90,.985)*ss(G,.52,.72)); n,lab,st,_=cv2.connectedComponentsWithStats((a>.3).astype('u1')); big=1+np.argmax(st[1:,4])
m=cv2.GaussianBlur(cv2.dilate((lab==big).astype('u1'),np.ones((45,45))).astype('f4'),(0,0),8); a=cv2.GaussianBlur(a*m,(0,0),1.2)*(1-ss(y,.85,.93)); xx=np.arange(w)[None,:]/w; a=a*(1-(xx>.845)*(np.abs(y-.565)<.03))*np.where((y>.845)&(xx<.24+ (y-.845)*2.),0,1)
g=cv2.GaussianBlur(a,(0,0),26)*.55; al=np.maximum(a,g*.8); c=np.where(a[...,None]>.35,I,np.array([.12,.50,1.])); t=ss(a,.1,.6)[...,None]; c=I*t+np.array([.16,.56,1.])*(1-t)
L=c.min(-1,keepdims=True); c=c*(1-(1-ss(L,.75,1.))*np.array([.45,.10,0]))*np.array([.90,.975,1.]); vv=(a.max(1)>0); al*=(1-ss(y,.86,.93)); c=c[:int(h*.93)]; al=al[:int(h*.93)]; f=900/c.shape[0]; c=cv2.resize(c,None,fx=f,fy=f,interpolation=cv2.INTER_AREA); al=cv2.resize(al,None,fx=f,fy=f,interpolation=cv2.INTER_AREA)
cv2.imwrite(O+'fiamma.png',(np.dstack([c,al])*255).clip(0,255).astype('u1')); print(h,w,st[big])

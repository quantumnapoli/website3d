import sys,numpy as np,cv2
W=sys.argv[1]
im=cv2.imread(f'{W}/f1/fg.png',-1).astype(np.float32); F=im[...,:3]; A=im[...,3]/255; H,Wd=A.shape
V=F.max(2); S=(V-F.min(2))/np.maximum(V,1)
yy,xx=np.mgrid[0:H,0:Wd].astype(np.float32); X=xx/2;Y=yy/2
# confini delle 17 segnature lette sulla foto (x -> y)
C={220:[350,393,431,465,500,535,563,603,637,670,702,735,765,800,835,862,900,945],
 430:[313,352,389,420,449,482,512,545,580,610,645,679,712,746,784,808,848,890],
 560:[287,320,352,387,418,449,480,515,550,583,613,645,677,710,745,768,806,840],
 720:[253,289,322,353,385,417,444,476,509,538,574,602,635,667,701,722,764,800],
 850:[225,257,288,322,350,383,410,441,474,503,536,567,599,630,658,685,722,753],
 1000:[198,232,262,290,315,347,372,405,434,462,493,524,553,583,615,640,685,718],
 1080:[190,213,240,265,290,322,347,378,408,434,465,495,522,548,580,603,652,688],
 1150:[180,205,225,250,275,307,330,362,395,415,440,475,500,527,560,587,632,668]}
xs=sorted(C); bd=[]
for i in range(18):
    p=np.polyfit(xs,[C[k][i] for k in xs],3 if i not in(0,17) else 2); bd.append(np.polyval(p,np.clip(np.arange(Wd)/2,150,1215)))
bd=np.array(bd); idx=np.zeros((H,Wd),np.int32)-1
for i in range(18): idx[Y>=bd[i][None]]=i
carta=((idx>=0)&(idx<17)&(X<1219)).astype(np.float32)
carta=np.maximum(carta,((Y>bd[0][None]-14)&(Y<bd[1][None])&(S>.45)&(F[...,2]>95)&(X<1140)).astype(np.float32))
carta=np.maximum(carta,((Y<bd[17][None]+12)&(Y>bd[16][None])&(S>.4)&(V>95)).astype(np.float32))
fine=np.clip((X-1130)/20,0,1)*np.clip((Y-np.interp(X,[1080,1150,1300],[690,669,624])+16)/3,0,1); carta=carta*(1-fine*(1-np.clip((S-.42)/.15,0,1))); carta=carta.astype(np.float32)
# filo: maschera della rete sui due intrecci a fuoco + terzo intreccio a mano + code
a0=cv2.imread(f'{W}/f1/a0.png',0).astype(np.float32)/255; a0=np.vstack([a0,np.zeros((H-a0.shape[0],Wd),np.float32)])
cop=1-carta
sat=np.clip((S-.36)/.12,0,1)*np.clip((V-62)/25,0,1)
filo=np.where((X<900)&(X>440),a0,0)*np.where(cop>.5,sat,1)
m=np.zeros((H,Wd),np.uint8)
def tubo(pts):
    pts=np.array(pts,np.float32); n=400; t=np.linspace(0,len(pts)-1,n); q=np.array([np.interp(t,range(len(pts)),pts[:,k]) for k in range(3)]).T
    for x,y,r in q: cv2.circle(m,(int(x*2),int(y*2)),int(r*2),255,-1)
tubo([(985,212,30),(988,245,24),(988,280,15),(993,320,13),(1003,360,12),(1010,400,12),(1017,440,12),(1026,500,11),(1035,560,12),(1041,610,14),(1043,655,17)])
tubo([(815,113,4),(880,111,6),(950,112,6),(1000,118,9),(1022,133,17),(1026,155,17),(1012,185,18),(990,212,24)]); terzo=cv2.GaussianBlur(m,(0,0),5).astype(np.float32)/255
lime=np.clip((F[...,1]-F[...,0]*1.35-45)/35,0,1)*np.clip((F[...,1]-F[...,2]-4)/22,0,1)*(F[...,1]>105)
z=((Y>bd[16][None]-26)&(X>480)&(X<1125)).astype(np.float32); code=lime*z*np.where(carta>.5,((X>490)&(X<600)|(X>780)&(X<850)|(X>1005)&(X<1095)),1)
sopra=sat*(cop>.5)*(X>265)*(X<1060)*(Y<bd[0][None]+10)*((np.abs(X-1010)<75)|(X<800))
filo=np.clip(np.maximum.reduce([filo,terzo,code,sopra]),0,1); filo=cv2.morphologyEx(filo.astype(np.float32),cv2.MORPH_OPEN,np.ones((3,3)))
ff=cv2.morphologyEx((filo>.45).astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(27,27))).astype(np.float32); ff*=(X>440)&(Y>240)
filo=np.maximum(filo,cv2.GaussianBlur(ff,(0,0),1.5)); coda3=(X>1005)&(X<1110)&(Y>640)&(Y<875)
dl=cv2.GaussianBlur(cv2.dilate((filo>.5).astype(np.float32),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11))),(0,0),2.5); filo=np.where(coda3,np.maximum(filo,dl),filo)
filo=np.clip(cv2.GaussianBlur(filo,(0,0),1.0),0,1); carta=np.clip(cv2.GaussianBlur(carta,(0,0),1.2),0,1)
# ombre normalizzate
sh=np.zeros((H,Wd),np.float32); wbl=1-filo
for i in range(17):
    b=(idx==i)&(filo<.2)&(A>.8)
    if i==0: b&=(F[...,2]>90)
    ref=[]; cx=np.arange(200,1210,40)
    for c in cx:
        q=V[b&(np.abs(X-c)<30)]; ref.append(np.percentile(q,86) if q.size>200 else np.nan)
    ref=np.array(ref); ok=~np.isnan(ref); r=np.interp(np.arange(Wd)/2,cx[ok],ref[ok]); r=cv2.GaussianBlur(r[None].astype(np.float32),(0,0),40)[0]
    sel=(idx==i)|((i==0)&(idx<0)); sh=np.where(sel,V/r[None],sh)
sh=np.where(idx>=17,V/np.maximum(170,1),sh)
sat_l=1-.0; shC=np.clip(sh,0,1.12)
g=lambda m,s:cv2.GaussianBlur(m,(0,0),s)
vf=V*filo; mf=g(vf,26)/np.maximum(g(filo,26),.02); shF=np.clip((V/np.maximum(mf,30))**1.15*.74,0,1.2)
larga=np.clip(cv2.GaussianBlur(cv2.dilate(filo,np.ones((21,21))),(0,0),3),0,1); w=(1-carta)*(1-larga)*A; mk=g(V*w,60)/np.maximum(g(w,60),.02); Vk=np.minimum(V,mk*np.where(larga>.3,1.15,2.4)); shK=np.clip((Vk/np.maximum(mk,14))**.8*np.clip(mk/52,.45,1.25)**.55*.84,0,1.2)
# tela: niente aloni chiari vicino alla carta ne' pelucchi abbaglianti
kw=((carta<.5)&(filo<.4)&(A>.9)).astype(np.float32); md=g(np.minimum(shK,.9)*kw,45)/np.maximum(g(kw,45),.02); dist=cv2.distanceTransform((carta<.5).astype(np.uint8),cv2.DIST_L2,5); da=cv2.distanceTransform((A>.5).astype(np.uint8),cv2.DIST_L2,5)
vic=np.clip(1-dist/46,0,1); bor=np.clip(1-da/26,0,1); cap=md*(1.3-.42*vic-.3*bor); shK=np.where(shK>cap,cap+(shK-cap)*.12,shK)
# trama vera della zona a fuoco (x 612..778) portata verso il fondo e sfocata come la foto
top=np.interp(X,[560,720,850,1000,1080,1150,1300],[846,804,762,719,690,669,624]).astype(np.float32)+10; giu=(Y>top)|((X>800)&(Y>top-16)&(carta<.6))
hp=shK/np.maximum(g(shK*kw,16)/np.maximum(g(kw,16),.05),.05)-1; hp=np.clip(hp,-.5,.55)
tx=np.abs((X-778)%300-150)+624; ty=np.interp(tx,np.arange(Wd)/2,bd[17]).astype(np.float32)+10+np.clip(Y-top,4,150)
def campo(m): return cv2.remap(m.astype(np.float32),(tx*2).astype(np.float32),(ty*2).astype(np.float32),cv2.INTER_LINEAR)
tr=campo(hp); l=[tr,g(tr,1.6)*1.5,g(tr,3.4)*2.0]; u=np.clip((X-860)/330,0,1)*2; tr=np.where(u<1,l[0]*(1-u)+l[1]*u,l[1]*(2-u)+l[2]*(u-1))
ko=((carta<.3)&(filo<.15)&(A>.97)).astype(np.float32); base=g(shK*ko,34)/np.maximum(g(ko,34),.02); base=np.clip(base,.42,.8)
prof=np.clip((Y-top)/np.maximum(1003-.375*(X-640)-top,1),0,1); q0=shK[(kw>0)&(X>690)&(X<780)&(Y>top+25)&(Y<top+120)].mean(); base=q0*(1.12-.34*prof)*(1-.2*np.clip((X-860)/390,0,1))
base*=1-(.5-.38*np.clip((X-1205)/20,0,1))*np.clip(1-(Y-top+4)/15,0,1)**1.3-.2*np.clip((X-1238)/14,0,1)
mz=giu*np.clip((X-800)/70,0,1); mz=np.clip(mz,0,1); nuovo=base*(1+.62*tr); shK=shK*(1-mz)+nuovo*mz
out=np.dstack([shK,shF,shC]); SH=shK*(1-carta)+shC*carta; SH=SH*(1-filo)+shF*filo
np.savez_compressed(f'{W}/f1/t.npz',SH=SH.astype(np.float16),carta=carta.astype(np.float16),filo=filo.astype(np.float16),A=A.astype(np.float16),F=F.astype(np.uint8))
def hexc(h): return np.array([int(h[i:i+2],16) for i in(5,3,1)],np.float32)
def monta(cov=None,car=None,thr=None):
    o=F.copy(); sh=SH[...,None]
    def tin(c): c=hexc(c)/255; b=c*sh; return 255*np.where(sh>1,c+(sh-1)*.9*(1-c)*2,c*np.power(np.clip(sh,0,1),1+.25*(1-c)))
    if car: o=o*(1-carta[...,None])+tin(car)*carta[...,None]
    if not cov: q=(mz*np.clip(1-carta,0,1)*(1-filo))[...,None]; o=o*(1-q)+(np.array([46,43,44],np.float32)*sh*1.25)*q
    if cov: k=np.clip(1-carta,0,1)[...,None]; o=o*(1-k)+tin(cov)*k
    f=filo[...,None]; o=o*(1-f)+(tin(thr) if thr else F)*f
    return o.clip(0,255),A
if __name__=='__main__':
    def V2(o,bg): c=o*A[...,None]+hexc(bg)*(1-A[...,None]); return cv2.resize(c.astype(np.uint8),(1000,787),interpolation=cv2.INTER_AREA)
    r=[V2(*[monta(*a)[0],b]) for a,b in(((('#2338c8'),None,None),'#ffb08a'),((None,None,None),'#ffb08a'),(('#f0386b','#f6f4ee','#1d4fd8'),'#bfe3ff'),(('#ffc21a','#8fd3ff','#e8262f'),'#f4f4f2'))]
    cv2.imwrite(f'{W}/f1/t1.jpg',np.vstack([np.hstack(r[:2]),np.hstack(r[2:])]))
    r=monta('#2338c8')[0]*A[...,None]+hexc('#ffb08a')*(1-A[...,None]); cv2.imwrite(f'{W}/f1/pz.jpg',r[1100:2050,1500:2700].astype(np.uint8)); cv2.imwrite(f'{W}/f1/sh.jpg',cv2.resize(np.hstack([SH*200,filo*255,carta*255]).clip(0,255).astype(np.uint8),None,fx=.25,fy=.25))
    cols=['#2338c8','#e6235f','#ffbe0b','#0d8a55','#f1f0ec',None]; r=[]
    for c in cols: o=monta(c)[0]*A[...,None]+hexc('#ffb08a')*(1-A[...,None]); r.append(cv2.resize(o[1100:1850,1900:2650].astype(np.uint8),(660,660),interpolation=cv2.INTER_AREA))
    cv2.imwrite(f'{W}/f1/t6.jpg',np.vstack([np.hstack(r[:3]),np.hstack(r[3:])]))

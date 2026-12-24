# Tavolo, bagno, scala (foto vere): per ognuna foto, maschera (rosso = quanto marmo, verde = quale piano),
# luce della foto senza vene, e le omografie pixel -> metri sulla lastra. Prima: misure.py (contorno del tavolo e prospettiva dei gradini).
import numpy as np, sys, cv2, json, os
W,OUT,JS=sys.argv[1:4]; QUI=os.path.dirname(os.path.abspath(__file__)); os.chdir(W); w,h=2100,1400
yy,xx=np.mgrid[0:h,0:w].astype(np.float32); G={}
def foto(n,wb):
    a=cv2.imread(f'dl/{n}.png').astype(np.float32)/255; a=a**2.2*np.array(wb[::-1],np.float32); a=np.clip(a,0,1)**(1/2.2); return a
def vuota(): return np.zeros((h,w),np.uint8)
def poly(P,m=None):
    m=vuota() if m is None else m; cv2.fillPoly(m,[np.round(np.array(P)*16).astype(np.int32)],255,cv2.LINE_AA,4); return m
def norm(f,k,sx,sy):
    k=k.astype(np.float32); return cv2.GaussianBlur(f*k[...,None],(0,0),sx,sigmaY=sy)/np.maximum(cv2.GaussianBlur(k,(0,0),sx,sigmaY=sy),1e-3)[...,None]
def chiusa(f,m,n,s):              # toglie le vene (piu' scure) e tiene le ombre larghe
    k=(cv2.erode(m,np.ones((5,5)))>250); e=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n)); g=np.where(k[...,None],f,0); g=cv2.dilate(g,e); g=np.where(cv2.dilate(k.astype(np.uint8),e)[...,None]>0,g,1); g=cv2.erode(g,e); return norm(np.minimum(g,1),k,s,s)
def liscia(f,m,g=3):              # luce regolare: superficie polinomiale sui punti chiari
    k=cv2.erode(m,np.ones((9,9)))>250; X=(xx-w/2)/w;Y=(yy-h/2)/h; B=np.stack([X**i*Y**j for i in range(g+1) for j in range(g+1-i)],-1); A=B[k][::7]; o=np.zeros_like(f); q=np.ones(len(A)); v=f[k][::7]
    for _ in range(14):
        c=np.linalg.lstsq(A*q[:,None],v*q[:,None],rcond=None)[0]; r=(v-A@c).mean(1); q=np.where(r>-.012,1,.03)
    return np.clip(B@c,0,1).astype(np.float32)
def salva(n,f,cop,idm,L,H,extra):
    g=L.mean(2,keepdims=True); L=g+(L-g)*.6
    pi=np.zeros((h,w),np.uint8); lontano=np.full((h,w),1e9,np.float32)     # ogni pixel appartiene al piano piu' vicino: niente bordi incerti
    LL=np.zeros_like(L)
    for i,m in enumerate(idm):
        d=cv2.distanceTransform((m<128).astype(np.uint8),cv2.DIST_L2,5); q=d<lontano; pi[q]=i; lontano=np.where(q,d,lontano)
    k=(cop>240).astype(np.float32); D=norm(L,k,4,4); D=np.where((cv2.GaussianBlur(k,(0,0),4)>.02)[...,None],D,norm(L,k,60,60)); L=np.where(k[...,None]>0,L,D)
    cv2.imwrite(f'{OUT}/{n}.webp',(f*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,extra.pop('q',74)])
    cv2.imwrite(f'{OUT}/{n}-m.png',cv2.merge([vuota(),pi*30,cop]),[cv2.IMWRITE_PNG_COMPRESSION,9])
    cv2.imwrite(f'{OUT}/{n}-l.webp',cv2.resize((np.clip(L,0,1)*255).astype(np.uint8),(1050,700),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,82])
    G[n]={'H':[(x/abs(x[2,2])).round(9).tolist() for x in H],**extra}
def omo(P,Q): return cv2.findHomography(np.array(P,float),np.array(Q,float))[0]

# ---------------- tavolo
from numpy.linalg import inv
f=foto('tav',(.93,1.0,1.22)); x=np.load('tav.npy'); A=x[8]
src=open(os.path.join(QUI,'misure.py')).read(); exec(src[src.index('def curva'):src.index('def res')])
c=pr(x[:8],curva(A,1400)); lab=cv2.GaussianBlur(cv2.cvtColor(f,cv2.COLOR_BGR2LAB),(0,0),1.0)
n=np.roll(c,-3,0)-np.roll(c,3,0); n=np.c_[-n[:,1],n[:,0]]; n/=np.linalg.norm(n,axis=1)[:,None]
if ((c[0]-c.mean(0))*n[0]).sum()<0:n=-n
t=np.arange(-9,9.1,.5); P=c[:,None]+n[:,None]*t[None,:,None]; s=cv2.remap(lab,P[...,0].astype(np.float32),P[...,1].astype(np.float32),cv2.INTER_LINEAR); g=np.linalg.norm(s[:,2:]-s[:,:-2],axis=2); g=g*np.exp(-(t[1:-1]/5)**2); o=t[1:-1][g.argmax(1)]
o[(c[:,1]<640)&(c[:,0]>955)&(c[:,0]<1100)]=0
from scipy.ndimage import median_filter,gaussian_filter1d
o=gaussian_filter1d(median_filter(o,61,mode='wrap'),14,mode='wrap'); print('tavolo, correzione del bordo',o.min(),o.max()); c=c+n*(o+.3)[:,None]
top=poly(c); giu=vuota()
for d in np.arange(0,15.6,.5): poly(c+[0,d],giu)
vaso=poly([(1000,512),(1078,512),(1074,540),(1062,552),(1072,560),(1084,578),(1086,592),(1084,606),(1072,622),(1068,628),(1080,638),(1090,652),(1091,664),(1086,676),(1074,684),(1065,687),(1065,700),(1055,706),(1035,708.5),(1012,707),(998,700),(995,686),(980,678),(968,666),(966,652),(971,640),(985,630),(972,618),(969,604),(971,588),(985,574),(995,568),(975,560),(972,545),(978,530)])
sed=poly([(2100,1400),(2100,1401)])
filo=cv2.subtract(giu,top); piano=top.copy()
cop=cv2.max(top,giu); cop=cv2.min(cop,255-vaso)
L=np.where((top>128)[...,None],chiusa(f,cv2.min(top,255-vaso),61,12),norm(f,cv2.erode(filo,np.ones((3,1)))>200,45,1.3))
U,V=2.25/2,2.25/2/A; Hm=np.linalg.inv(np.append(x[:8],1).reshape(3,3)); H=np.diag([U,-V,1])@Hm
q=pr(x[:8],np.array([(-A,-1),(A,-1),(A,1),(-A,1)],float)) if 0 else pr(x[:8],np.array([(-A,-1),(A,-1),(A,1),(-A,1)]))
H=np.diag([U/A,-V,1])@Hm
salva('tavolo',f,cop,[cop],L,[H],{'quad':q.round(2).tolist(),'q':78})

# ---------------- bagno
f=foto('bag',(1,1,1)); S=lambda P,sx=2.6,ox=1000:[(ox+a/sx,340+b/sx) for a,b in P]
fr=poly([(172.5,821),(2040.5,821),(2025,972.5),(188,972.5)]); tp=poly([(172.5,822),(172,815.5),(489.5,696),(1738,696),(2040,812.5),(2041,822)]); al=poly([(468.5,370),(471,366.5),(1759,365),(1762,368.5),(1737,698),(490.5,698)])
oc=poly([(495,575),(497,600),(503,650),(510,700),(514,745),(516,763),(525,773),(550,784.5),(590,791),(640,794),(700,795.5),(760,795.5),(820,793),(870,787),(920,779),(960,770),(985,760),(1001,748),(1005,730),(1007,690),(1009.5,600),(1008.5,565),(1000,558),(960,552.5),(900,550),(800,549.5),(700,550.5),(600,555),(550,559),(510,567)])
poly([(556.5,383.5),(562,382),(610,382),(630,384),(675,393),(672,396.5),(640,394.5),(624.5,392),(624,411),(610,413),(612,418),(650,420.5),(682,424.5),(700,436),(711.5,450.5),(708,452.5),(652,452),(644,437),(632,426),(628,425),(632.5,553),(562.5,558),(555.5,425),(542,423),(542,418.5),(571,418),(568,410),(556.5,400)],oc)
poly(S([(537,572),(545,800),(550,950),(552,1045),(575,1072),(650,1105),(780,1144),(910,1167),(1040,1182),(1200,1190),(1350,1190),(1500,1181),(1650,1163),(1760,1139),(1820,1111),(1837,1080),(1843,1000),(1863,930),(1881,800),(1893,600),(1886,582),(1830,566),(1700,549),(1500,537),(1300,532),(1100,532),(900,534),(700,542),(590,553)]),oc)
poly(S([(1440,132),(1490,117),(1590,106),(1728,109),(1730,156),(1695,182),(1700,203),(1767,205),(1767,217),(1734,218),(1723,380),(1714,556),(1530,550),(1538,430),(1546,235),(1522,255),(1492,290),(1337,290),(1349,262),(1379,225),(1408,205),(1560,203),(1602,190),(1600,183),(1557,183),(1557,136),(1500,137)]),oc)
poly(S([(259,484),(305,483),(312,490),(357,489),(388,496),(387,510),(350,508),(307,515),(307,570),(306,596),(343,597),(346,668),(377,678),(392,700),(405,688),(408,700),(398,740),(420,750),(449,725),(430,775),(408,800),(440,807),(441,875),(436,885),(438,960),(430,975),(452,1085),(455,1100),(445,1182),(104,1182),(83,1100),(98,1020),(128,930),(162,915),(162,880),(175,860),(160,830),(168,803),(190,798),(188,690),(205,680),(238,673),(238,600),(270,597),(270,570),(260,562)]),oc)
oc=cv2.GaussianBlur(oc,(0,0),.7); cop=cv2.max(cv2.max(fr,tp),al); cop=cv2.min(cop,255-oc)
no=lambda m:cv2.min(m,255-oc)
L=np.zeros_like(f)+.8; La=liscia(f,no(al)); Lf=liscia(f,fr,2); Lt=chiusa(f,no(tp),45,7)
L=np.where((al>0)[...,None],La,L); L=np.where((tp>128)[...,None],Lt,L); L=np.where((fr>128)[...,None],Lf,L)
sp=np.clip(1-abs(yy-820.5)/3,0,1)*(fr>0); L=L+(1-L)*(.35*sp)[...,None]
w0=.7
H=[omo([(172.5,820),(2040.5,820),(2025,972.5),(188,972.5)],[(-w0,-.3625),(w0,-.3625),(w0,-.4775),(-w0,-.4775)]),omo([(172.5,820),(2040.5,820),(1737,697.5),(490.5,697.5)],[(-w0,-.3625),(w0,-.3625),(w0,.1175),(-w0,.1175)]),omo([(468.5,366),(1762,365),(1737,697.5),(490.5,697.5)],[(-w0,.4775),(w0,.4775),(w0,.1175),(-w0,.1175)])]
salva('lavabo',f,cop,[fr,tp,al],L,H,{'q':78})

# ---------------- scala
f=foto('sca',(.95,1,1.10)); p=np.load('sca.npy'); src=open(os.path.join(QUI,'misure.py')).read(); exec(src[src.index('def cam'):src.index('def rs')])
n=p[11]; gr=cv2.GaussianBlur(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY),(0,0),1.1); X=np.arange(w); cop=vuota(); ids=[];H=[]; L=np.zeros_like(f)+.8
def linea(M0,M1):
    q=cam(p,np.array([[M0[i]+(M1[i]-M0[i])*t for i in range(3)] for t in (0,.6)])); m=(q[1,1]-q[0,1])/(q[1,0]-q[0,0]); return q[0,1]+m*(X-q[0,0]),q[0,0]
def scatta(y,x0,a,b,segno,x1=w-3):   # cerca il bordo vicino alla riga prevista e ne prende una curva dolce
    u=np.arange(int(x0)+6,x1,3); t=np.arange(a,b,.5); s=cv2.remap(gr,np.repeat(u[:,None],len(t),1).astype(np.float32),(y[u][:,None]+t).astype(np.float32),cv2.INTER_LINEAR); d=(s[:,4:]-s[:,:-4])*segno; ok=(y[u]<h-12); o=t[2:-2][d.argmax(1)]; u,o=u[ok],o[ok]; k=np.ones(len(u),bool)
    for _ in range(8):
        c=np.polyfit((u[k]-1300)/800,o[k],2); r=abs(np.polyval(c,(u-1300)/800)-o); k=r<max(1.2,np.median(r)*1.5)
    print('  bordo',np.polyval(c,[(x0-1300)/800,0,.95]).round(1),'buoni',k.mean().round(2)); return y+np.polyval(c,(X-1300)/800)
for k in range(6):
    yf,xl=linea((0,k,k),(1,k,k)); yb,xb=linea((0,k,k+1+n),(1,k,k+1+n)); print('gradino',k+1); 
    fine=2057 if k==5 else w
    ys=scatta(yf,xl,8,16+18*(6-k)/5+4,-1,min(fine,w-3))        # sotto il toro comincia l'ombra
    ys=ys+1.6 if k<5 else np.maximum(ys,yf+23)
    A0=cam(p,np.array([[0,k,k],[0,k,k+1+n]],float)); cosn=np.clip((yy-yf[None])/1+.5,0,1); sotto=np.clip(ys[None]-yy+.5,0,1); sin=np.clip(xx-xl+1,0,1)*np.clip(fine+1-xx,0,1); naso=cosn*sotto*sin
    if k<5:
        m=(A0[1,1]-A0[0,1])/(A0[1,0]-A0[0,0]); lato=np.clip((yy-(A0[0,1]+m*(xx-A0[0,0])))*.9+.5,0,1); ped=np.clip(yf[None]-yy+.5,0,1)*np.clip(yy-yb[None]+.5,0,1)*lato
    else: ped=np.zeros((h,w),np.float32)
    m=np.clip(naso+ped,0,1); M=(m*255).astype(np.uint8); cop=cv2.max(cop,M); ids.append(M)
    # luce: si liscia lungo il bordo, non di traverso
    for (y0,y1,q,nr,st) in ((yf,ys,naso,24,1.0),(yb,yf,ped,60,1.6)):
        if q.max()<=0: continue
        t=(np.arange(nr)+.5)/nr; my=(y0[None]+(y1-y0)[None]*t[:,None]).astype(np.float32); mx=np.repeat(xx[:1],nr,0); s=cv2.remap(f,mx,my,cv2.INTER_LINEAR); kk=(cv2.remap(q.astype(np.float32),mx,my,cv2.INTER_LINEAR)>.95).astype(np.float32); s=norm(s,kk,110,st)
        tt=((yy-y0[None])/np.maximum(y1-y0,1)[None]*nr-.5).astype(np.float32); z=cv2.remap(s,xx,np.clip(tt,0,nr-1),cv2.INTER_LINEAR); L=np.where((q>.3)[...,None],z,L)
    d=.33/(1+n); a=cam(p,np.array([(0,k,k),(1,k,k),(1,k,k+1+n),(0,k,k+1+n)],float)); y=(k-2)*.33-.165; H.append(omo(a,[(-1.15,y),(1.15,y),(1.15,y+.33),(-1.15,y+.33)]))
salva('scala',f,cop,ids,L,H,{'q':70})

# ---------------- cucina (foto, maschera e luce gia' fatte da cucina.py)
a=cv2.imread(f'{OUT}/isola-m.png'); l=cv2.imread(f'{OUT}/isola-l.webp').astype(np.float32)/255; cop=vuota();fr=vuota();tp=vuota(); s=(slice(730,1300),slice(1060,1620)); fr[s]=a[...,2]; tp[s]=a[...,1]; cop=cv2.max(fr,tp); L=np.ones((h,w,3),np.float32); L[s]=cv2.resize(l,(560,570),interpolation=cv2.INTER_CUBIC)
g=lambda P:[(x+1060,y+730) for x,y in P]
H=[omo(g([(91,114),(502,114),(502,537),(91,537)]),[(-.475,.205),(.475,.205),(.475,-.775),(-.475,-.775)]),omo(g([(91,114.5),(500,114.5),(248.5,24),(59,24)]),[(-.475,.205),(.475,.205),(.475,1.555),(-.475,1.555)])]
cv2.imwrite(f'{OUT}/cucina-m.png',cv2.merge([vuota(),((tp>fr)*30).astype(np.uint8) if 0 else np.where(cv2.dilate(tp,np.ones((5,5)))>cv2.dilate(fr,np.ones((5,5))),30,0).astype(np.uint8),cop]),[cv2.IMWRITE_PNG_COMPRESSION,9]); cv2.imwrite(f'{OUT}/cucina-l.webp',cv2.resize((np.clip(L,0,1)*255).astype(np.uint8),(1050,700),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,82]); G['cucina']={'H':[(x/abs(x[2,2])).round(9).tolist() for x in H]}
open(JS,'w').write('// Generato da scripts/v6-render/biancacava/ambienti.py: omografie pixel della foto (2100 x 1400) -> metri sulla lastra.\nexport const misure = '+json.dumps(G)+';\n')

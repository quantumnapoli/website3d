import cv2,numpy as np
from PIL import Image
B='/tmp/claude-0/s/628897985262/scratchpad/v6/lumecera/'; M='/home/user/website3d/sites/lumecera/media/'
def sv(a,n,q=82,**k):
    a=np.clip(a,0,255).astype(np.uint8)
    if a.ndim==3: a=a[...,[2,1,0]+([3] if a.shape[2]==4 else [])]
    Image.fromarray(a).save(M+n,quality=q,method=6,**k)
s=cv2.imread(B+'stanza_spenta.png')
sv(cv2.resize(s,(2100,1400),interpolation=cv2.INTER_AREA),'stanza.webp',84)
sv(cv2.resize(s,(1350,900),interpolation=cv2.INTER_AREA),'stanza-p.webp',82)
o=cv2.imread(B+'dl/stanza/a.jpg')
# muro in rilievo: luminanza meno bassa frequenza
w=cv2.cvtColor(s[0:1000,0:1230],cv2.COLOR_BGR2GRAY).astype(np.float32)
w=w-cv2.GaussianBlur(w,(0,0),45); w=128+w*2.6
sv(cv2.resize(w,(1024,832),interpolation=cv2.INTER_AREA),'muro.webp',74)
# cera: corpo del cero rosa grande
k=3.333
c=o[int(405*k):int(905*k),int(1224*k):int(1386*k)].astype(np.float32)
g=c.mean(2); g=g-cv2.GaussianBlur(g,(0,0),40); g=128+g*3
sv(cv2.resize(g,(512,1580),interpolation=cv2.INTER_AREA),'cera.webp',70)
# candele appese dal cero lilla
x0,x1,y0,y1=994,1106,118,680
t=o[int(y0*k):int(y1*k),int(x0*k):int(x1*k)].astype(np.float32)
sp=cv2.resize(s,(4999,3333),interpolation=cv2.INTER_CUBIC)[int(y0*k):int(y1*k),int(x0*k):int(x1*k)].astype(np.float32)
H,W=t.shape[:2]
def X(x): return (x-x0)*k
def Y(y): return (y-y0)*k
S=4
m=np.zeros((H,W),np.uint8)
poly=np.array([[X(1010),Y(184)],[X(1012.5),Y(175)],[X(1018),Y(169.5)],[X(1030),Y(167.5)],[X(1060),Y(167.5)],[X(1070),Y(169.5)],[X(1076),Y(175)],[X(1079),Y(186)],[X(1090.5),Y(655)],[X(1090),Y(666)],[X(1087),Y(671)],[X(1081),Y(675)],[X(1071),Y(678)],[X(1056),Y(679)],[X(1041),Y(678)],[X(1031),Y(675)],[X(1025),Y(671)],[X(1022),Y(666)],[X(1020.5),Y(655)]])
big=np.zeros((H*2,W*2),np.uint8); cv2.fillPoly(big,[(poly*2).astype(np.int32)],255,cv2.LINE_AA)
m=cv2.GaussianBlur(cv2.resize(big,(W,H),interpolation=cv2.INTER_AREA),(0,0),1.6)
wk=(sp.max(2)<120); wk[int(Y(171)):]=False
wk=cv2.GaussianBlur((wk*255).astype(np.uint8),(0,0),1.2)
A=np.maximum(m,wk)
lum=sp.mean(2); L=lum/np.percentile(lum[m>200],55)
cols={'indaco':(168,86,52),'burro':(120,214,255),'lilla':(236,166,196),'corallo':(84,104,240),'avorio':(222,240,252),'pistacchio':(118,206,196)}
body=(m>10)&(~(wk>60))
for n,cc in cols.items():
    q=np.ones_like(sp)*np.array(cc,np.float32)*np.power(L,1.25)[...,None]
    hi=np.clip((L-1.02)/.25,0,1)[...,None]; q=q*(1-hi*.45)+255*hi*.45
    q=np.where(body[...,None],q,sp*.6)
    # base arrotondata un po' piu' scura
    yy=np.arange(H)[:,None,None]; q=q*(1-.35*np.clip((yy-Y(655))/(20*k),0,1))
    r=np.dstack([q,A.astype(np.float32)])
    # raddrizza (inclinata di ~1.2 gradi)
    R=cv2.getRotationMatrix2D((W/2,H/2),-1.1,1); r=cv2.warpAffine(np.clip(r,0,255).astype(np.uint8),R,(W,H),flags=cv2.INTER_CUBIC)
    r=cv2.resize(r,(186,int(H*186/W)),interpolation=cv2.INTER_AREA); sv(r,'filo-'+n+'.webp',86)
# vasetti dall'alto
v=cv2.imread(B+'dl/vasi/a.jpg'); f=2; v=cv2.resize(v,(1500*f,1001*f),interpolation=cv2.INTER_AREA)
V={'azzurro':((386,294),150,'poly',[(273,197),(379,163),(484,208),(525,297),(497,375),(379,425),(275,388),(247,291)]),
 'terracotta':((1154,250),152,'poly',[(1084,147),(1187,119),(1279,163),(1296,268),(1248,362),(1141,382),(1036,324),(1012,232),(1040,170)]),
 'latta':((735,555),192,'ell',(735,555,180.5,182.5)),
 'ambra':((361,714),122,'gc',None),'fumo':((1213,704),188,'gc',None)}
for n,(c,r,kind,g) in V.items():
    x0,y0=(c[0]-r)*f,(c[1]-r)*f; z=2*r*f
    p=v[y0:y0+z,x0:x0+z]
    m=np.zeros((z,z),np.uint8)
    if kind=='poly': cv2.fillPoly(m,[np.array([((a*f-x0)*8,(b*f-y0)*8) for a,b in g],np.int32)],255,cv2.LINE_AA,3)
    elif kind=='ell': cv2.ellipse(m,(int((g[0]*f-x0)*8),int((g[1]*f-y0)*8)),(int(g[2]*f*8),int(g[3]*f*8)),0,0,360,255,-1,cv2.LINE_AA,3)
    elif n=='ambra': cv2.circle(m,(z//2*8,z//2*8),int(107*f*8),255,-1,cv2.LINE_AA,3)
    else: cv2.ellipse(m,(int((1229.5*f-x0)*8),int((704.5*f-y0)*8)),(int(162.5*f*8),int(164*f*8)),0,0,360,255,-1,cv2.LINE_AA,3)
    if kind=='poly':
        P=cv2.GaussianBlur(p,(0,0),1.5).astype(int); ok=(P[...,1]-P[...,2]>26) if n=='azzurro' else (P[...,2]-P[...,0]>-22)
        e=cv2.dilate(m,np.ones((13,13),np.uint8)); mm=((ok&(e>0))*255).astype(np.uint8)
        cc,_=cv2.findContours(mm,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cc=max(cc,key=cv2.contourArea); h=cv2.convexHull(cc)
        m=np.zeros_like(m); cv2.fillPoly(m,[h],255); m=cv2.erode(m,np.ones((5,5),np.uint8)); m=cv2.GaussianBlur(m,(0,0),1.3)
    q=p.astype(np.float32)*np.array([.86,.99,1.07]) if n!='azzurro' else p.astype(np.float32)*np.array([.92,1.0,1.06])
    if n!='azzurro': q[...,0]=np.minimum(q[...,0],(q[...,1]+q[...,2])/2*1.0); q[...,1]=np.minimum(q[...,1],q[...,2]*1.02)
    q=255*np.power(np.clip(q/255,0,1),.8)
    r4=cv2.resize(np.dstack([q,m.astype(np.float32)]).clip(0,255).astype(np.uint8),(620,620),interpolation=cv2.INTER_AREA)
    sv(r4,'vaso-'+n+'.webp',84)
t=cv2.imread(B+'dl/tavola/a.jpg'); sv(cv2.resize(t,(2000,1331),interpolation=cv2.INTER_AREA),'tavola.webp',76); sv(cv2.resize(t,(1200,798),interpolation=cv2.INTER_AREA)[:, 100:1100],'tavola-p.webp',74)

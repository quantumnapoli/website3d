import sys,numpy as np,cv2
W=sys.argv[1]; B=np.array([.114,.587,.299],np.float32)
im=cv2.imread(f'{W}/f1/w.png'); H,Wd=im.shape[:2]; f=im.astype(np.float32); L=f@B
def P(p,h=H,s=2,feather=0):
    m=np.zeros((h,Wd),np.uint8); cv2.fillPoly(m,[(np.array(p,np.float32)*s*8).astype(int)],255,cv2.LINE_AA,3); m=m.astype(np.float32)/255
    return cv2.GaussianBlur(m,(0,0),feather) if feather else m
# --- alpha
fuori=P([[-20,55],[600,50],[1100,45],[1320,38],[1385,60],[1390,120],[1300,165],[1142,200],[1150,205],[1160,250],[1180,300],[1190,350],[1195,420],[1210,480],[1212,540],[1222,590],[1222,612],[1250,620],[1345,632],[1395,680],[1392,740],[1330,800],[1240,828],[1115,862],[1045,874],[1000,892],[940,913],[880,932],[800,953],[740,973],[680,998],[650,1010],[-20,1010]])
dentro=P([[-20,115],[300,98],[600,92],[900,92],[1200,82],[1320,72],[1340,95],[1240,140],[1120,175],[1118,205],[1126,250],[1140,300],[1150,350],[1165,390],[1168,430],[1176,480],[1184,540],[1190,590],[1192,632],[1240,645],[1330,665],[1362,700],[1345,740],[1290,780],[1180,812],[1090,846],[1040,858],[1000,872],[940,894],[880,914],[800,935],[740,955],[680,980],[630,1000],[630,1010],[-20,1010]])
bgm=fuori<.01; w=bgm.astype(np.float32); sm=cv2.resize(f*w[...,None],(300,200),interpolation=cv2.INTER_AREA); sw=cv2.resize(w,(300,200),interpolation=cv2.INTER_AREA)
num=np.zeros_like(sm); den=np.zeros_like(sw)
for s,k in((3,1),(8,.02),(20,.0005),(60,.00001)): num+=k*cv2.GaussianBlur(sm,(0,0),s); den+=k*cv2.GaussianBlur(sw,(0,0),s)
bg=cv2.resize(num/np.maximum(den,1e-12)[...,None],(Wd,H),interpolation=cv2.INTER_CUBIC); Lb=bg@B
d=np.linalg.norm(f-bg,axis=2)
# riferimento interno: colore medio dentro, propagato fuori
w=(dentro>.99).astype(np.float32); num=np.zeros_like(f); den=np.zeros_like(L)
for s,k in((8,1),(20,.01),(45,.0001)): num+=k*cv2.GaussianBlur(f*w[...,None],(0,0),s); den+=k*cv2.GaussianBlur(w,(0,0),s)
fgr=num/np.maximum(den,1e-9)[...,None]
v=fgr-bg; a=((f-bg)*v).sum(2)/np.maximum((v*v).sum(2),400); a=np.clip((a-.12)/.76,0,1)
a=np.maximum(a*fuori,dentro); a=cv2.GaussianBlur(a,(0,0),1.3)
k=np.clip((a-.25)/.6,0,1); 
fg=np.where((a<.97)[...,None],(f-bg*(1-a[...,None]))/np.maximum(a,.3)[...,None],f); lim=np.maximum(fgr*1.25+12,0); fg=np.where((a<.6)[...,None],np.minimum(fg,lim),fg).clip(0,255)
a=k
# --- allunga il piatto in basso a sinistra (la foto lo taglia)
E=360; H2=H+E; F=np.zeros((H2,Wd,3),np.float32); A=np.zeros((H2,Wd),np.float32); F[:H]=fg; A[:H]=a

bx=np.array([-40,170,450,640,680,740,800,880,940,1000,1100])*2.; by=np.array([1194,1135,1056,1003,990,965,945,925,905,885,858])*2.
ed=lambda x:np.interp(x,bx,by)
yy,xx=np.mgrid[0:H2,0:Wd].astype(np.float32)
t=np.abs((xx-1240)%640-320)+1220; ys=yy+ed(t)-ed(xx)+0; pat=cv2.remap(F[:H],t.astype(np.float32),ys.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
bl=np.clip((700-xx)/500,0,1); pat=pat*(1-bl[...,None])+cv2.GaussianBlur(pat,(0,0),5)*bl[...,None]
m=np.clip((yy-(H-50))/44,0,1)*(xx<1300); m[H:]=(xx[H:]<1700)
lime0=np.clip((F[...,1]-F[...,0]-50)/40,0,1); m[:H]*=1-cv2.GaussianBlur(lime0,(0,0),2)[:H]
F=F*(1-m[...,None])+pat*m[...,None]
dist=ed(xx)-yy; al=np.clip((dist+1)/9,0,1); A[H:]=(al*(xx<1700))[H:]; q=(xx<1290)&(yy>H-60)&(yy<H); A[q]=al[q]
F*=(1-.45*np.clip((46-dist)/46,0,1)*(xx<1290)*(yy>H-80))[...,None]
lime=lambda q:(np.clip((q[...,1]-q[...,0]-60)/50,0,1))
q=F[840*2:948*2,790*2:866*2].copy(); m=cv2.GaussianBlur(lime(q),(0,0),1.2); oy,ox=(840+87)*2,(790-268)*2; hh,ww=m.shape; m*=np.clip((np.arange(hh)-128)/14,0,1)[:,None]
F[oy:oy+hh,ox:ox+ww]=F[oy:oy+hh,ox:ox+ww]*(1-m[...,None])+q*m[...,None]
# --- piatto inferiore: finisce poco oltre i fascicoli, spigolo dritto, spessore che cala con la prospettiva (solo pixel veri della foto)
X=xx/2; Y=yy/2; cx=[520,560,720,850,1000,1080,1150,1300]; yt=np.interp(X,cx,[857,846,804,762,719,690,669,624]).astype(np.float32)+10
b0=np.interp(X,[400,500,560,600,680,740,800,880,940,1000,1045,1115,1240,1330],[1068,1040,1024,1012,994,969,949,924,906,884,868,856,822,792]).astype(np.float32)-7
b1=np.where(X>640,1003-.375*(X-640),1003+(640-X)*.29).astype(np.float32); mx=np.clip((X-520)/180,0,1)
dentro_y=yt+(Y-yt)*(b0-yt)/np.maximum(b1-yt,1); ys=np.where((Y>yt)&(X>520),Y+(dentro_y-Y)*mx,Y)
G=cv2.remap(F,xx,(ys*2).astype(np.float32),cv2.INTER_CUBIC); SS=4
def Q(p):
    m=np.zeros((H2,Wd),np.uint8); cv2.fillPoly(m,[(np.array(p,np.float32)*16).astype(int)],255,cv2.LINE_AA,3); return m.astype(np.float32)/255
tl=lambda x:float(np.interp(x,cx,[857,846,804,762,719,690,669,624]))+3-5*float(np.clip((x-1100)/60,0,1))
piatto=Q([(x,tl(x)) for x in(520,560,640,720,850,1000,1080,1150,1200,1246)]+[(1251,634),(1253,639),(1247,766),(1244,772),(1238,777),(640,1003),(600,1013.6),(560,1024.4),(520,1035.5)])
pf=cv2.GaussianBlur(piatto,(0,0),3.2)*(X>1000)+cv2.GaussianBlur(piatto,(0,0),1.8)*(X<=1000)
sat=(G.max(2)-G.min(2))/np.maximum(G.max(2),1); vivo=np.clip((cv2.GaussianBlur(sat,(0,0),2.5)-.34)/.2,0,1); vivo=1-(1-vivo)*np.clip((X-1168)/14,0,1)*np.clip((Y-594)/8,0,1)
sopra=(1-np.clip((Y-yt-4)/3,0,1))*np.clip((1222-X)/4,0,1)*(Y>560)*vivo+(Y<=560); sin=(X<=560)
A=np.where(sin,A,np.maximum(A*sopra,pf)); F=np.where((X>520)[...,None],G,F)
cv2.imwrite(f'{W}/f1/fg.png',np.dstack([F,A*255]).clip(0,255).astype(np.uint8))
c=F*A[...,None]+np.array([125,165,255.])*(1-A[...,None]); cv2.imwrite(f'{W}/f1/c1.jpg',cv2.resize(c.astype(np.uint8),(1500,1180),interpolation=cv2.INTER_AREA))

import numpy as np,json
from PIL import Image
from scipy import ndimage as nd
D='/tmp/claude-0/s/628897985262/scratchpad/v6/terramossa/ritagli/';M='/home/user/website3d/sites/terramossa/media/';H=980;info={}
for n in ['goccia','bottiglia','torre']:
  im=np.asarray(Image.open(D+n+'-src.png').convert('RGB'),np.float32)/255;m=np.asarray(Image.open(D+n+'-m.png'),np.float32)/255
  L=im@[.3,.59,.11]; h,w=L.shape
  if n=='torre': m[int(h*.888):]=0   # via la base di vetro
  lab,k=nd.label(m>.5);s=nd.sum(m>.5,lab,range(1,k+1));m=np.where(nd.binary_dilation(lab==1+int(np.argmax(s)),iterations=3),m,0)
  B=m>.5;ys=np.where(B.any(1))[0]
  l=np.array([np.argmax(B[y]) for y in ys],float);r=np.array([w-np.argmax(B[y][::-1]) for y in ys],float)
  if n=='bottiglia':
    q=int(len(ys)*.35);xc=np.median((l+r)[20:q]/2);r=2*xc-l
  else: 
    p=np.polyfit(ys[20:-40],((l+r)/2)[20:-40],1);xc=np.median((l+r)[20:-40]/2);print(n,'inclinazione',p[0])
  hw=(r-l)/2; hw=nd.median_filter(hw,9); hw=nd.gaussian_filter1d(hw,5 if n!='x' else 1,mode='nearest'); 
  if n=='torre':
    # fondo leggermente curvo
    pass
  # mezzo asse per il bordo inferiore: ellisse
  y0,y1=ys[0],ys[-1]+1
  if n=='bottiglia':
    yy,xx=np.mgrid[0:h,0:w];mir=np.clip((2*xc-xx).round().astype(int),0,w-1)
    occ=(yy>h*.585)&(xx>xc+(r.max()-xc)*.12)
    mL=L[yy,mir];g=nd.gaussian_filter(occ.astype(np.float32),14);
    # la luce viene da sinistra: lato destro piu' scuro, misurato sopra l'occlusione
    y2=slice(int(h*.42),int(h*.56));off=np.arange(0,int(hw.max()*.93));ra=np.array([np.median(L[y2,int(xc+o)])/max(np.median(L[y2,int(xc-o)]),.01) for o in off]);ra=nd.gaussian_filter1d(ra,30)
    R=np.interp(np.abs(xx-xc),off,ra);L=L*(1-g)+mL*np.where(xx>xc,R,1)*g
    mm=np.maximum(m,m[yy,mir]);m=np.where(xx>xc,m[yy,mir],m)
  c=int(round(xc));W=int(hw.max()*1.06)+4;W=min(W,c,w-c) if n!='bottiglia' else W
  def crop(A,fill=0):
    o=np.full((y1-y0+24,2*W),fill,np.float32);a=max(0,c-W);b=min(w,c+W);t=A[max(0,y0-12):y1+12,a:b];o[12-min(12,y0):12-min(12,y0)+t.shape[0],a-(c-W):a-(c-W)+t.shape[1]]=t;return o
  L=crop(L);m=crop(m)
  f=H/L.shape[0];sz=(int(round(L.shape[1]*f/2)*2),H)
  rs=lambda A:np.asarray(Image.fromarray(A).resize(sz,Image.LANCZOS),np.float32)
  # riempio fuori dal vaso per non sporcare i bordi
  bad=m<.985;idx=nd.distance_transform_edt(bad,return_distances=False,return_indices=True);L=L[tuple(idx)]
  L=rs(L);m=np.clip((rs(m)-.12)/.76,0,1)
  op=nd.grey_opening(nd.gaussian_filter(L,1.2),size=(61,61) if n!='torre' else (81,41));sh=nd.gaussian_filter(op,14)
  gl=np.clip(L-sh,0,1)
  Y,X=np.mgrid[0:H,0:sz[0]];U=(X/sz[0]-.5)*2;V=Y/H
  if n=='bottiglia':
    P=np.interp(V,(np.arange(len(hw))+12)*f/H,nd.gaussian_filter1d(hw,40)*f/(sz[0]/2));u=np.clip(U/P,-1,1)
    # ombreggiatura dal fianco sinistro vero, nella fascia bianca uniforme, estesa a tutta l'altezza
    rows=slice(int(H*.62),int(H*.86));uu=np.linspace(-.97,0,60);src=np.array([np.median(L[rows][np.abs(u[rows]-q)<.012]) for q in uu]);src=nd.gaussian_filter1d(src,3)
    sh=np.interp(-np.abs(u),uu,src);sh=sh*(1-.13*np.clip(u,0,1)**1.5);sh=sh*(1-.10*np.exp(-((V-.155)/.02)**2))*(1-.25*np.clip((V-.90)/.07,0,1)**2)
    win=np.exp(-((U+.17)/.12)**4)*np.clip((V-.27)/.05,0,1)*np.clip((.585-V)/.05,0,1)
    base=nd.gaussian_filter(nd.grey_opening(L,size=(1,121)),8);gl=np.clip(L-base-.035,0,1)*win
    gl=nd.gaussian_filter(gl,1.6)
    gl+= .16*np.exp(-((u+.86)/.06)**2)*np.clip((V-.3)/.2,0,1)*np.clip((.9-V)/.2,0,1)*gl.max()+.35*gl.max()*np.exp(-((U+.12)/.035)**2)*np.exp(-((V-.075)/.04)**2)
  if n=='torre': 
    k0=np.exp(-(U/.3)**4);gl=gl*(1-k0*(1-np.clip((.80-V)/.14,0,1)))
    cur=.965+.012*np.sqrt(np.clip(1-U**2,0,1));m=m*np.clip((cur-V)*H/2,0,1)
  det=L-nd.gaussian_filter(L,2)
  k=np.percentile(sh[m>.9],92);sh=sh/k*.86
  gl=gl/ max(np.percentile(gl[m>.9],99.7),.05)
  print(n,sz,sh[m>.9].min(),sh[m>.9].max(),gl[m>.9].mean())
  out=np.concatenate([sh,gl*.9,m],1);Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save(M+f'vaso-{n}.webp',quality=93,method=6)
  prof=np.interp((np.arange(128)+.5)/128*L.shape[0],(np.arange(len(hw))+12)*f,hw*f)/(sz[0]/2)
  a=np.where((m>.5).any(1))[0];info[n]=dict(w=sz[0],h=H,top=round(a[0]/H,4),fondo=round(a[-1]/H,4),p=[round(float(v),4) for v in prof])
  t=np.dstack([np.clip(sh*np.array([.1,.35,.95])[i]*1.0+gl*.75,0,1)*m+(1-m)*[.98,.75,.1][i] for i in range(3)]);Image.fromarray((t*255).astype(np.uint8)).save(D+f'prova-{n}.png')
open('/home/user/website3d/sites/terramossa/vasi.json','w').write(json.dumps(info,separators=(',',':')))
W=Image.new('RGB',(1500,980));x=0
for n in info: i=Image.open(D+f'prova-{n}.png');W.paste(i,(x,0));x+=i.width+10
W.save(D+'prova.jpg')

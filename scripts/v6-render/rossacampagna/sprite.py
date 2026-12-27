# scontorni → webp leggeri, versioni sfocate per i piani vicini, pomodoro verde e che vira
import numpy as np,os
from PIL import Image,ImageFilter,ImageEnhance
from scipy import ndimage as nd
B='/tmp/claude-0/s/628897985262/scratchpad/v6/rossacampagna/rit/'; S='/home/user/website3d/sites/rossacampagna/media/pom/'; os.makedirs(S,exist_ok=True)
def ap(n): return Image.open(B+n+'.png')
def premult_resize(im,k):
    a=np.asarray(im).astype('f4')/255; p=np.dstack([a[...,:3]*a[...,3:],a[...,3]]); w,h=int(im.width*k),int(im.height*k)
    q=np.dstack([np.asarray(Image.fromarray(p[...,c]).resize((w,h),Image.LANCZOS)) for c in range(4)]).clip(0,1); return q
def salva(q,n,quality=84):
    A=q[...,3:]; c=np.where(A>.004,q[...,:3]/np.maximum(A,.004),0); im=Image.fromarray((np.dstack([c,A]).clip(0,1)*255).astype('u1'),'RGBA')
    rgb=ImageEnhance.Contrast(ImageEnhance.Color(im.convert('RGB')).enhance(1.12)).enhance(1.05); im=Image.merge('RGBA',(*rgb.split(),im.split()[3])); im.save(S+n+'.webp',quality=quality,method=6); print(n,im.size,os.path.getsize(S+n+'.webp')//1024)
def sfoca(q,s): m=int(s*3); q=np.pad(q,((m,m),(m,m),(0,0))); return nd.gaussian_filter(q,(s,s,0))
for src,n,w in (('pom0','mezzo',560),('pom1','a',620),('pom2','b',620),('pom3','c',620),('pom4','d',620),('pom5','spicchio',460),('spl0','scoppio',760),('spl1','calotta',520),('spl2','basilico1',420),('spl3','basilico2',360),('spl4','basilico3',360),('dat0','dat1',300),('dat1','dat2',270),('dat2','dat3',360),('spl5','goccia1',60),('spl6','goccia2',60)):
    im=ap(src); salva(premult_resize(im,w/im.width),n)
for src,n,w,s in (('pom2','b-vicino',560,9),('pom1','a-vicino',420,6),('spl2','basilico-vicino',360,6),('dat0','dat-vicino',240,5)): im=ap(src); salva(sfoca(premult_resize(im,w/im.width),s),n,76)
# stagione: stesso pomodoro, buccia verde → aranciata → rossa; il picciolo resta com'è
im=ap('pom4'); q=premult_resize(im,1); salva(q,'maturo',80); A=q[...,3:]; c=np.where(A>.004,q[...,:3]/np.maximum(A,.004),0)
m=nd.gaussian_filter(((c[...,0]>c[...,1]*1.25)).astype('f4'),1.2)[...,None]; L=(c[...,0:1]*.62+c[...,1:2]*.38); L=(L-L.min())/(1-L.min())
def tinta(st): xs=[s[0] for s in st]; return np.dstack([np.interp(L[...,0],xs,[s[1][k]/255 for s in st]) for k in range(3)])
for n,st in (('verde',[(0,(28,58,14)),(.35,(84,128,34)),(.6,(139,178,62)),(.8,(186,211,112)),(1,(244,250,214))]),('vira',[(0,(110,44,4)),(.35,(196,96,14)),(.6,(238,146,34)),(.8,(250,190,92)),(1,(255,244,214))])):
    k=tinta(st)*m+c*(1-m); salva(np.dstack([k*A,A]),n,78)

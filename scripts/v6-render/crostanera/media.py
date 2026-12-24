# Immagini per la pagina: webp con trasparenza, ombre, fronte di farina, briciole
import cv2,numpy as np,os
from PIL import Image
from scipy import ndimage as nd
W='/tmp/claude-0/s/628897985262/scratchpad/v6/crostanera/'; D='/home/user/website3d/sites/crostanera/media/'
def sv(o,n,w=None,q=82):
    im=Image.fromarray(o[...,[2,1,0,3]] if o.shape[2]==4 else o[...,::-1]); 
    if w and w<im.width: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(D+n+'.webp',quality=q,method=6,alpha_quality=90); print(n,im.size,os.path.getsize(D+n+'.webp')//1024)
R=lambda n: cv2.imread(W+'cut/'+n+'.png',-1)
e=R('eroe'); sv(e,'eroe',1700,80); sv(e,'eroe-p',1000,78)
for n in 'quadra bastone dorata nera chiara'.split(): sv(R(n),n,900 if n!='bastone' else 1050,80)
r,f=R('resto'),R('fetta'); sv(r,'resto',1500,80); sv(f,'fetta',1500,80); sv(cv2.imread(W+'cut/macro.png'),'macro',None,78)
# ombre morbide (stessa inquadratura della foto: 3341 x 2227, qui a un quarto)
def ombra(parti,n,w,h,dx,dy,s1,s2):
    a=np.zeros((h,w),np.float32)
    for o,x,y in parti: z=o[...,3]/255.; a[y:y+z.shape[0],x:x+z.shape[1]]=np.maximum(a[y:y+z.shape[0],x:x+z.shape[1]],z[:h-y,:w-x])
    a=cv2.resize(a,(w//4,h//4),interpolation=cv2.INTER_AREA); m=lambda dx,dy,s: cv2.GaussianBlur(nd.shift(a,(dy,dx),order=1),(0,0),s)
    b=np.clip(.62*m(dx*.35,dy*.35,s1)+.42*m(dx,dy,s2),0,.8); o=np.zeros(b.shape+(4,),np.uint8); o[...,0:3]=(14,16,44); o[...,3]=(b*255).astype(np.uint8); sv(o,n,None,60)
ombra([(r,565,218),(f,334,1000)],'ombra-fette',3341,2227,16,20,5,22)
for n in ('cruda','cotta'):
    if os.path.exists(W+f'r/{n}.png'): sv(cv2.imread(W+f'r/{n}.png',-1),n,1100,84)
sv(cv2.imread(W+'tex_taglio.png'),'taglio',512,82)
# fronte di farina: granelli sempre piu' fitti, ripetibile in orizzontale
rng=np.random.default_rng(3); w,h=1600,300
for k,n in ((0,'farina1'),(1,'farina2')):
    a=np.zeros((h,w),np.float32); g=lambda s,sd: (lambda q:(q-q.mean())/q.std())(nd.gaussian_filter(np.random.default_rng(sd).standard_normal(w),s,mode='wrap')); lin=150+34*g(120,k+5)+9*g(26,k+7)+3*g(6,k+9)
    Y=np.arange(h)[:,None]; d=(Y-lin[None])/70; den=1/(1+np.exp(-d*5.2)); 
    for s,p in ((.55,.9),(1.0,.5),(1.7,.16)):
        z=rng.random((h,w))<den**2.2*p*.30; z=nd.gaussian_filter(z.astype(np.float32),s,mode=('constant','wrap')); a=np.maximum(a,np.clip(z/(.16/s**1.4),0,1))
    pieno=np.clip((den-.80)/.12,0,1); a=np.maximum(a*np.clip(den*1.6,0,1),pieno); a[-6:]=1
    gr=nd.gaussian_filter(rng.standard_normal((h,w)),.8,mode=('constant','wrap')); L=250-(6*k)+gr*7-np.clip(1-d*1.1,0,1)*12*(pieno); o=np.dstack([np.clip(L*1.0,0,255),np.clip(L,0,255),np.clip(L*1.0+1,0,255),a*255]).astype(np.uint8); t=np.clip((Y-h+70)/60.,0,1)[...,None]; o[...,:3]=(o[...,:3]*(1-t)+(255 if k==0 else 238)*t).astype(np.uint8); sv(o,n,None,74)
# briciole di crosta: sagome irregolari con la texture vera
cr=cv2.imread(W+'tex_crosta.png').astype(np.float32)*1.25; tg=cv2.imread(W+'tex_taglio.png').astype(np.float32)*1.15; A=np.zeros((160,960,4),np.uint8)
for i in range(6):
    r2=np.random.default_rng(40+i); y,x=np.mgrid[-1:1:160j,-1:1:160j]; t=np.arctan2(y,x*(1+.35*r2.random())); q=np.hypot(x,y*(1+.5*r2.random())); b=.55+sum(r2.normal(0,.10/(j**.55))*np.cos(j*t+r2.random()*7) for j in range(1,15)); s=(b-q); al=np.clip(s/.03,0,1); z=np.clip(s/.3,0,1)**.6*.3+gauss*.08 if False else np.clip(s/.3,0,1)**.6*.3+nd.gaussian_filter(r2.standard_normal((160,160)),5)*.7; gy,gx=np.gradient(z,2/160); nn=1/np.sqrt(1+gx**2+gy**2); l=np.clip((gx*.6+gy*.6+.62)*nn,0.12,1.5); T=(cr if i%2 else tg)[i*90:i*90+160,60:220]; A[:,i*160:(i+1)*160,:3]=(T*l[...,None]*1.25).clip(0,255); A[:,i*160:(i+1)*160,3]=al*255
sv(A,'briciole',None,82)

# ritaglia il telaio dalla foto, lo raddrizza (orecchie in alto) e ricostruisce lo stato «favo vuoto» per quilting dalle celle vuote vere
from PIL import Image, ImageFilter
import numpy as np, cv2
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS=None
B='/tmp/claude-0/s/628897985262/scratchpad/v6/cerachiara/'; rng=np.random.default_rng(5)
a=Image.open(B+'dl/telaio/t.jpg').convert('RGB').crop((240,560,8620,3300)); W=3000; S=W/a.width; H=round(a.height*S)
f=np.asarray(a.resize((W,H),Image.LANCZOS)).astype(np.float32)
# sorgente: celle vuote in alto a destra e in alto a sinistra
ox=lambda x,y:(int((x-240)*S),int((y-560)*S))
def pez(x0,y0,x1,y1): (u,v),(p,q)=ox(x0,y0),ox(x1,y1); return f[v:q,u:p]
src=[pez(6720,880,7830,1200)]; src+=[src[0][:,::-1]]; print([s.shape for s in src])
def quilt(h,w,bl=66,ov=26):
    st=bl-ov; out=np.zeros((h+bl,w+bl,3),np.float32); 
    for y in range(0,h,st):
        for x in range(0,w,st):
            best=None
            T=out[y:y+bl,x:x+bl]; m=np.zeros((bl,bl),bool)
            if y: m[:ov]=1
            if x: m[:,:ov]=1
            c=[]
            for s in src:
                if m.any():
                    e=cv2.matchTemplate(s,T,cv2.TM_SQDIFF,mask=np.repeat(m[...,None],3,2).astype(np.float32))
                else: e=rng.random((s.shape[0]-bl+1,s.shape[1]-bl+1)).astype(np.float32)
                k=np.argsort(e.ravel())[:3]
                for i in k: c.append((e.ravel()[i],s,divmod(int(i),e.shape[1])))
            c.sort(key=lambda t:t[0]); e,s,(sy,sx)=c[min(rng.integers(0,2),len(c)-1)]; P=s[sy:sy+bl,sx:sx+bl]
            M=np.ones((bl,bl),np.float32); D=((T-P)**2).sum(2)
            def taglio(D):
                C=D.copy()
                for i in range(1,len(C)): C[i]+=np.minimum(np.minimum(np.roll(C[i-1],1),np.roll(C[i-1],-1)),C[i-1])
                j=int(C[-1].argmin()); r=np.zeros_like(D)
                for i in range(len(C)-1,-1,-1):
                    r[i,j:]=1
                    if i: lo=max(0,j-1); j=lo+int(C[i-1,lo:j+2].argmin())
                return r
            if x: M[:,:ov]*=taglio(D[:,:ov])
            if y: M[:ov]*=taglio(D[:ov].T).T
            M=cv2.GaussianBlur(M,(3,3),0)[...,None]
            if not x and not y: M[:]=1
            if not x: pass
            out[y:y+bl,x:x+bl]=T*(1-M)+P*M
    return out[:h,:w]
q=quilt(H,W)
# maschera del favo da svuotare: la parte interna, bordo irregolare
Y,X=np.mgrid[0:H,0:W]; x0,y0=ox(700,820); x1,y1=ox(8190,3050)
n=cv2.GaussianBlur(rng.standard_normal((H,W)).astype(np.float32),(0,0),30); n/=n.std()
u=(X-(x0+x1)/2)/((x1-x0)/2); v=(Y-(y0+y1)/2)/((y1-y0)/2); d=(np.abs(u)**5+np.abs(v)**5)**(1/5)+n*.012
m=np.clip((.955-d)/.02,0,1)[...,None]
lum=1-.10*np.exp(-(u**2*1.2+v**2*1.6))[...,None]; tin=np.array([1,.985,.95],np.float32)
e=f*(1-m)+np.clip(q*lum*tin,0,255)*m
# alfa: il bianco del fondo, fuori e nei buchi grandi
sat=f.max(2)-f.min(2); w=(f.min(2)>236)&(sat<14); lab,k=nd.label(nd.binary_opening(w,iterations=2)); ar=nd.sum(w,lab,range(1,k+1)); keep=np.isin(lab,[i+1 for i,z in enumerate(ar) if z>1500])
yb=int((3222-560)*S); keep|=(Y>yb)
keep=nd.binary_dilation(keep,iterations=2); al=cv2.GaussianBlur((~keep).astype(np.float32),(0,0),1.1); al=np.clip((al-.35)/.6,0,1)
def salva(z,n): Image.fromarray(np.dstack([np.clip(z,0,255),al*255]).astype(np.uint8),'RGBA').rotate(180).save(B+'img/'+n)
salva(f,'telaio_pieno.png'); salva(e,'telaio_vuoto.png')
c=Image.new('RGB',(1500,1000),(190,184,235))
for i,n in enumerate(('telaio_vuoto.png','telaio_pieno.png')): t=Image.open(B+'img/'+n).resize((1500,int(1500*H/W))); c.paste(t,(0,i*500),t)
c.save(B+'lav/t3.jpg'); t=Image.open(B+'img/telaio_vuoto.png').crop((900,200,1900,800)); c=Image.new('RGB',t.size,(190,184,235)); c.paste(t,(0,0),t); c.save(B+'lav/t4.jpg')

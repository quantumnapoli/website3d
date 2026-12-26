# npz -> luce.webp (grigio), tinta.webp (grigio), moto.webp (velocità nel piano dell'immagine)
import numpy as np, sys
from PIL import Image
from scipy import ndimage as nd
src,n,out,passo,flip,esp=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]),float(sys.argv[6])
f=np.load(src); L,T,C=(np.nan_to_num(f[k]) for k in 'LTC'); a=1-T
s=max(.35,L.shape[0]/1400*.75); L,a2,C=(nd.gaussian_filter(q,s) for q in (L,a,C))
hue=C/np.maximum(a2,1e-3); luce=L/np.maximum(a2,1e-3)
# le tinte devono continuare anche dentro ai buchi neri, altrimenti i bordi si sporcano
w=nd.gaussian_filter(a2,L.shape[0]*.02)+1e-4; largo=nd.gaussian_filter(C,L.shape[0]*.02)/w; hue=hue*np.clip(a2*4,0,1)+largo*(1-np.clip(a2*4,0,1))
x=np.clip((luce*esp)**1.55,0,1.32); l=np.where(x<.62,x,.62+(x-.62)*.38/.7)*np.clip(a2*1.05,0,1)**1.25
if flip&1: l,hue=l[:,::-1],hue[:,::-1]
W,H=1920,1418
def img(q,w,h): return Image.fromarray((np.clip(q,0,1)*255+.5).astype(np.uint8)).resize((w,h),Image.LANCZOS)
img(l,W,H).convert('RGB').save(f'{out}/luce-{n}.webp',quality=int(sys.argv[7]) if len(sys.argv)>7 else 84,method=6)
img(hue,W//2,H//2).convert('RGB').save(f'{out}/tinta-{n}.webp',quality=82,method=6)
nome=src.split('_')[0]; I=np.load(nome+'_info.npz'); V=np.load(nome+'.npy',mmap_mode='r')[passo-1].astype(np.float32)/float(I['sc']); h=float(I['h']); ox,oy,_=I['O']; ASP=1920/1418
m=V[:,:,8:-8].mean(2); alza=.05
jj,ii=np.mgrid[0:160,0:216]; X=(ii+.5)/216*ASP; Y=1+alza-(jj+.5)/160
c=[(X+ox)/h,(Y+oy)/h]; vx=nd.map_coordinates(m[...,0],c,order=1)/ASP; vy=-nd.map_coordinates(m[...,1],c,order=1)
vx,vy=nd.gaussian_filter(vx,2.5),nd.gaussian_filter(vy,2.5); q=np.hypot(vx,vy); k=np.percentile(q,97); vx,vy=vx/k,vy/k
if flip&1: vx,vy=-vx[:,::-1],vy[:,::-1]
z=np.stack([vx,vy,np.zeros_like(vx)],-1); Image.fromarray((np.clip(z*.5+.5,0,1)*255).astype(np.uint8)).save(f'{out}/moto-{n}.webp',lossless=True,method=6)

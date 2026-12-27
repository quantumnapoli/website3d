# Prepara le quattro lastre: bianca e verde dalle foto, rossa e nera come varianti di colore dichiarate.
import numpy as np, sys
from PIL import Image
W,OUT=sys.argv[1:3]
def load(n,s): return np.asarray(Image.open(f'{W}/dl/{n}/s.jpg').convert('RGB').resize(s,Image.LANCZOS)).astype(np.float32)/255
def flat(a,k=.75):   # toglie la caduta di luce larga della foto
    h,w,_=a.shape; L=a.mean(2); s=np.asarray(Image.fromarray((L*255).astype('uint8')).resize((6,4),Image.BOX).resize((w,h),Image.BICUBIC)).astype(np.float32)/255
    return a*(1+k*(s.mean()/np.maximum(s,.05)-1))[...,None]
def save(a,n,q): 
    i=Image.fromarray((np.clip(a,0,1)*255).astype('uint8')); i.save(f'{OUT}/{n}.webp',quality=q,method=6); i.resize((1024,int(1024*i.height/i.width)),Image.LANCZOS).save(f'{OUT}/{n}-p.webp',quality=q,method=6)
S=(2048,1365)
b=load('bianco',S); L=b.mean(2,keepdims=True)
b=L+(b-L)*.42; b=np.clip((b-.22)/.74,0,1)**1.12; b=b*np.array([.985,.99,1.0])      # bianco freddo, vena piena
save(b,'bianca',74)
v=flat(load('verde',S),.5); save(np.clip(v*1.12,0,1),'verde',50)
l=v.mean(2); l=(l-l.min())/(np.percentile(l,99.7)-l.min()); l=np.clip(l,0,1)
def ramp(l,st):
    x=[s[0] for s in st]; return np.stack([np.interp(l,x,[s[1][k]/255 for s in st]) for k in range(3)],2)
save(ramp(l[:,::-1],[(0,(22,6,10)),(.25,(84,18,28)),(.5,(138,40,44)),(.75,(196,112,100)),(1,(244,226,214))]),'rossa',50)
n=1-b.mean(2)[::-1]; n=np.clip((n-.02)/.72,0,1)
save(ramp(n**1.25,[(0,(14,15,20)),(.3,(34,36,44)),(.6,(120,124,132)),(1,(238,238,236))]),'nera',70)

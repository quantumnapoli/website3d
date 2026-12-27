from PIL import Image, ImageFilter
import numpy as np
R='/tmp/claude-0/s/628897985262/scratchpad/v6/terramossa/ritagli/';S='/home/user/website3d/sites/terramossa/media/'
P=Image.open('/tmp/claude-0/s/628897985262/scratchpad/v6/terramossa/piatti/a.jpg');k=7360/1400
q=lambda n,x,y,s:Image.open(R+n+'-src.png').convert('RGB').crop((x-s,y-s,x+s,y+s))
import json
def c(n,f,dx=0,dy=0):
  im=Image.open(R+n+'-src.png').convert('RGB');m=np.asarray(Image.open(R+n+'-m.png'))
  from scipy import ndimage as nd
  dt=nd.distance_transform_edt(np.pad(m[::8,::8]>128,1));i=np.unravel_index(np.argmax(dt),dt.shape);y,x=(i[0]-1)*8,(i[1]-1)*8;r=dt.max()*8;s=int(r*f);x+=int(dx*r);y+=int(dy*r);return im.crop((x-s,y-s,x+s,y+s))
T=[c('cobalto',.44,.1,0),c('nuvola',.46,.1,.05),c('celadon',.46,-.05,0),c('senape',.48),c('rosso',.30,0,.36),c('lampone',.5,.05,.1),c('sabbia',.46),c('muschio',.44,.15,.1)]
N=260;W=Image.new('RGB',(N*8,N))
for i,t in enumerate(T):
  t=t.resize((N,N),Image.LANCZOS);a=np.asarray(t).astype(float);g=a.mean(2,keepdims=True);a=np.clip((g+(a-g)*1.2-128)*1.06+134,0,255);W.paste(Image.fromarray(a.astype('uint8')),(i*N,0))
W.save(S+'smalti.webp',quality=84,method=6)
from scipy import ndimage as nd
A=np.asarray(W).astype(float)
for i in range(8):
  t=A[:,i*N:(i+1)*N];bl=np.dstack([nd.gaussian_filter(t[...,j],34,mode='nearest') for j in range(3)]);me=np.median(t.reshape(-1,3),0);A[:,i*N:(i+1)*N]=t/np.maximum(bl,8)*me;print(i,me.astype(int))
W=Image.fromarray(np.clip(A,0,255).astype('uint8'));W.save(S+'smalti.webp',quality=86,method=6)
p=P.convert('RGB');p.resize((1500,1001),Image.LANCZOS).save(S+'tavola.webp',quality=78,method=6)
from scipy import ndimage as nd

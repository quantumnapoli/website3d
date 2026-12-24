import glob,numpy as np,os
from PIL import Image
D='/tmp/claude-0/s/628897985262/scratchpad/v6/terramossa/disco/';fs=sorted(glob.glob(D+'full/*.jpg'))[24:];c=np.load(D+'c.npy');os.makedirs(D+'o',exist_ok=True)
Z=880;R=497;F=[]
for i,f in enumerate(fs):
  x,y,_=c[i];F.append(np.asarray(Image.open(f).transform((Z,Z),Image.AFFINE,(2*R/Z,0,x-R,0,2*R/Z,y-R),Image.BICUBIC),np.float32))
n=len(F);k=16
for i in range(n-k):
  a=F[i]
  if i<k: w=(i+.5)/k;a=a*w+F[n-k+i]*(1-w)
  Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(D+f'o/{i:03d}.jpg',quality=95)
print(n-k)

import glob,numpy as np,os
from PIL import Image
fs=sorted(glob.glob('/tmp/claude-0/s/628897985262/scratchpad/v6/terramossa/disco/k*.jpg'));F=[np.asarray(Image.open(f),np.float32) for f in fs];n=len(F);k=20;os.makedirs('/tmp/claude-0/s/628897985262/scratchpad/v6/terramossa/disco/k',exist_ok=True)
for i in range(n-k):
  a=F[i]
  if i<k: w=(i+.5)/k;a=a*w+F[n-k+i]*(1-w)
  Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(f'/tmp/claude-0/s/628897985262/scratchpad/v6/terramossa/disco/k/{i:03d}.jpg',quality=95)
Image.fromarray(F[40].astype(np.uint8)).save('/home/user/website3d/sites/terramossa/media/mani.webp',quality=78,method=6)

import glob
from PIL import Image
S='/home/user/website3d/sites/terramossa/media/'
fs=sorted(glob.glob('/tmp/claude-0/s/628897985262/scratchpad/v6/terramossa/seq/*.jpg'))[:108];a=b=0
import os
for i,f in enumerate(fs):
  im=Image.open(f);im.resize((1360,765),Image.LANCZOS).save(S+f'cresce/{i:03d}.webp',quality=58,method=5)
  im.crop((390,0,890,810)).save(S+f'cresce-p/{i:03d}.webp',quality=58,method=5)

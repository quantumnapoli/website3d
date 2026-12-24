import os; from PIL import Image
import sys; D=(sys.argv[1] if len(sys.argv)>1 else '/tmp/claude-0/s/628897985262/scratchpad/v6/filabianca/seq/'); S='/home/user/website3d/sites/filabianca/media/tr/'
for i in range(40):
    f=f'{D}seq_{i:03d}.png'
    if os.path.exists(f): Image.open(f).save(S+f'{i:02d}.webp',quality=86,method=6,alpha_quality=92)

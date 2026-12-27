import sys
from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); I=[Image.open(f).convert('RGB') for f in sys.argv[4:]]; I=[i.resize((w,round(i.height*w/i.width))) for i in I]; h=I[0].height
g=Image.new('RGB',(c*(w+8),-(-len(I)//c)*(h+8)),'white')
for k,i in enumerate(I): g.paste(i,(k%c*(w+8),k//c*(h+8)))
g.save(o,quality=86)

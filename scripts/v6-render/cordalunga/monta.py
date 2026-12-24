import sys,glob
from PIL import Image
O='/tmp/claude-0/s/628897985262/scratchpad/v6/cordalunga/occhio/'
pat,out,cols,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); a,b=(int(x) for x in (sys.argv[5] if len(sys.argv)>5 else '0:99').split(':'))
fs=sorted(glob.glob(O+pat),key=lambda f:(len(f),f))[a:b]; ims=[Image.open(f).convert('RGB') for f in fs]; ims=[i.resize((w,round(i.height*w/i.width))) for i in ims]
h=ims[0].height; r=-(-len(ims)//cols); m=Image.new('RGB',(cols*(w+8),r*(h+8)),'black')
for k,i in enumerate(ims): m.paste(i,((k%cols)*(w+8),(k//cols)*(h+8)))
m.save(O+out,quality=88); print(m.size,len(ims))

import sys,glob; from PIL import Image
d,w,col,tw,out=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]; L=[Image.open(f).convert('RGB') for f in sorted(glob.glob(f'{d}/{w}-*.png'))]; th=round(tw*L[0].height/L[0].width); r=-(-len(L)//col); o=Image.new('RGB',(col*(tw+6),r*(th+6)),'#888')
for i,m in enumerate(L): o.paste(m.resize((tw,th),Image.LANCZOS),((i%col)*(tw+6),(i//col)*(th+6)))
o.save(out)

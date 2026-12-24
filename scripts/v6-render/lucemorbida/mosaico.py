import sys,glob; from PIL import Image
out,cols,lar,*f=sys.argv[1:]; cols=int(cols);lar=int(lar); F=sorted(sum([glob.glob(x) for x in f],[])); I=[Image.open(x).convert('RGB') for x in F]; h=int(I[0].height*lar/I[0].width); r=-(-len(I)//cols)
m=Image.new('RGB',(cols*(lar+6),r*(h+6)),'white')
for i,x in enumerate(I): m.paste(x.resize((lar,h),Image.LANCZOS),((i%cols)*(lar+6),(i//cols)*(h+6)))
m.save(out,quality=88)

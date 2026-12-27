from PIL import Image, ImageEnhance, ImageDraw
M='/home/user/website3d/sites/voltastella/media/'; F=Image.open('cat/fondo.png').convert('RGB')
def disco(n,foto,l,x=0,y=0,rot=0,shade=1):
    b=ImageEnhance.Brightness(F.crop((x,0,x+900,900))).enhance(.8).convert('RGBA'); p=Image.open(foto).convert('RGBA'); p=p.resize((l,round(l*p.height/p.width)),Image.LANCZOS).rotate(rot,Image.BICUBIC,expand=True); b.alpha_composite(p,((900-p.width)//2,(900-p.height)//2+y)) if p.width<=900 else b.alpha_composite(p.crop(((p.width-900)//2,max(0,(p.height-900)//2),(p.width+900)//2,min(p.height,(p.height+900)//2))),(0,max(0,(900-p.height)//2)+y)); b.convert('RGB').save(M+f'disco-{n}.webp',quality=82,method=6)
disco('saturno',M+'saturno.webp',1080,0,0,14); disco('luna',M+'luna.webp',720,250); disco('giove',M+'giove.webp',690,120,0,8)
Image.open('cat/disco-notte.png').convert('RGB').save(M+'disco-notte.webp',quality=82,method=6); Image.open('cat/cupola.png').convert('RGB').save(M+'cupola.webp',quality=84,method=6)
for f in ('scorpione','cigno','cassiopea','orione'): Image.open(f'cat/n-{f}.png').convert('RGB').save(M+f'n-{f}.webp',quality=82,method=6)
b=Image.new('RGBA',(1200,750),(2,3,4,255)); s=Image.open(M+'saturno.webp').resize((900,376),Image.LANCZOS).rotate(12,Image.BICUBIC,expand=True); b.alpha_composite(s,(240,60)); b.convert('RGB').save(M+'n-saturno.webp',quality=84,method=6)

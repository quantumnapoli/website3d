import sys,cv2,numpy as np
from PIL import Image
W,S=sys.argv[1:3]; o=W+'/out/'
def sv(n,out,w,q=84,rgb=False):
    im=Image.open(o+n); im=im.convert('RGB') if rgb else im
    if w and im.width!=w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(S+'/media/'+out,quality=q,alpha_quality=90,method=6)
for d,w in(('t',1536),('p',960)):
    for n in('bordo','vuota','coperchio'): sv(n+'.png',f'{d}/{n}.webp',w,86)
    for n in('sgombro','tonno','sarde','sughi'): sv(f'dentro-{n}.png',f'{d}/dentro-{n}.webp',w,80)
    for n in('alici','sgombro','tonno','sarde','sughi'): sv(f'stampa-{n}.png',f'{d}/stampa-{n}.webp',w,86,True)
    sv('anello.png',f'{d}/anello.webp',None if d=='t' else 320,86)
sv('pesci.png','t/pesci.webp',1024,86); sv('pesci.png','p/pesci.webp',768,82)
for n in('alici','sgombro','tonno','sarde','sughi'): sv(f'lid-{n}.png',f'lid-{n}.webp',720,84)
# latte aperte piatte per ricette e pagina ferma
for n in('sgombro','tonno','sarde','sughi'):
    a=np.array(Image.open(o+f'dentro-{n}.png')).astype(float); b=np.array(Image.open(o+'bordo.png')).astype(float); ba=b[...,3:]/255; c=a[...,:3]*(1-ba)+b[...,:3]*ba; al=np.maximum(a[...,3],b[...,3]); Image.fromarray(np.dstack([c,al]).clip(0,255).astype(np.uint8)).resize((900,541),Image.LANCZOS).save(S+f'/media/aperta-{n}.webp',quality=82,method=6)
# striscia di alici in piedi, testa e coda
at=np.array(Image.open(o+'pesci.png').convert('RGBA')); H=620; st=Image.new('RGBA',(1500,H)); n=24; sp=1500/n
for i in range(n*1+2):
    f=Image.fromarray(at[(i*3%8)*170:(i*3%8+1)*170]).resize((600,100),Image.LANCZOS); f=f.rotate(90 if i%2 else -90,expand=True)
    for dx in(0,-1500): st.alpha_composite(f,(int(i*sp)-10+dx,10+(i*7%5)*2)) if 0<=int(i*sp)-10+dx<1400 else None
st.save(S+'/media/striscia.webp',quality=82,method=6)
# retro della latta: etichetta bianca
ch=np.array(Image.open(o+'chiusa.png')).astype(float); co=np.array(Image.open(o+'coperchio.png')).astype(float); L=co[...,:3].mean(2,keepdims=True)/255; a=co[...,3:]/255
ink=np.array([246,249,255.])*np.clip(.62+L*.5,0,1.04); r=ch[...,:3]*(1-a)+ink*a; Image.fromarray(np.dstack([r,ch[...,3]]).clip(0,255).astype(np.uint8)).resize((1300,782),Image.LANCZOS).save(S+'/media/retro.webp',quality=86,method=6)

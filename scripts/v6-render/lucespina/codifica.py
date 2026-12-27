# fotogrammi pronti → webp per la pagina (liscia la trasparenza dei vetri)
import sys,os,glob,json,numpy as np
from PIL import Image,ImageFilter
B=os.path.dirname(os.path.abspath(__file__)); exec(open(B+'/vetrata.py').read()); D=sys.argv[1]+'/media'
for v,o in (('d','g'),('m','p')):
    os.makedirs(f'{D}/{o}',exist_ok=True)
    for f in sorted(glob.glob(f'{B}/fin/{v}/*.png')):
        if os.path.basename(f)[0]=='c': continue
        t=f'{D}/{o}/{os.path.basename(f)[:-4]}.webp'
        if os.path.exists(t) and os.path.getmtime(t)>os.path.getmtime(f): continue
        try:
            im=Image.open(f).convert('RGBA'); n=os.path.basename(f)[:-4]; NR=dict(d=25,m=21)[v]
            if n[0]=='m' and 0<int(n[1:])<NR: # solo la zona del profilo è stata ricalcolata: il resto viene dal fotogramma 0
                b=Image.open(f'{B}/fin/{v}/m000.png').convert('RGBA'); W,H=im.size; x,y=(.36,.14) if v=='d' else (.12,.42); m=np.zeros((H,W),'f4'); X=np.clip((np.arange(W)-x*W-3)/14,0,1)[None]; Y=np.clip((np.arange(H)-y*H-3)/14,0,1)[:,None]; m=Image.fromarray((X*Y*255).astype('u1')); P=lambda q:(lambda a:np.concatenate([a[...,:3]*a[...,3:]/255,a[...,3:]],-1))(np.asarray(q).astype('f4')); M=(np.asarray(m).astype('f4')/255)[...,None]; mis=P(im)*M+P(b)*(1-M); mis[...,:3]=mis[...,:3]*255/np.maximum(mis[...,3:],1); im=Image.fromarray(mis.clip(0,255).astype('u1'),'RGBA')
            im=pulisci(im)
        except Exception as e: print('salto',f,e); continue
        im.save(t,quality=80,alpha_quality=88,method=5)
for f in glob.glob(f'{B}/fin/c/*.png'):
    t=f'{D}/finitura-{os.path.basename(f)[1:-4]}.webp'
    if not os.path.exists(t) or os.path.getmtime(t)<os.path.getmtime(f): pulisci(Image.open(f)).save(t,quality=84,alpha_quality=88,method=5)
if len(sys.argv)>2:
    os.makedirs(D,exist_ok=True)
    for n in 'primavera estate autunno inverno'.split():
        p=Image.open(f'{B}/paes/{n}.png').convert('RGB')
        for o,w,q in (('g',1500,72),('p',1050,70)):
            k=p.resize((w,round(w*p.height/p.width)),Image.LANCZOS); t=f'{D}/{o}/{n}.webp'
            while True:
                k.save(t,quality=q,method=6)
                if os.path.getsize(t)<395e3: break
                q-=4
        k=p.resize((300,round(300*p.height/p.width)),Image.LANCZOS).filter(ImageFilter.GaussianBlur(7)); k.save(f'{D}/{n}-sfocata.webp',quality=82)
    p=Image.open(f'{B}/paes/primavera.png').resize((900,888),Image.LANCZOS); p.save(f'{D}/albero.webp',quality=70,method=6)
    for s,t,box in (('foto3','officina',None),('foto2','posa',None)):
        i=Image.open(f'{B}/{s}/q.jpg').convert('RGB'); W,H=i.size; w=int(H*.93); x=int((W-w)*(.52 if t=='officina' else .30)); i.crop((x,0,x+w,H)).resize((1300,1398),Image.LANCZOS).save(f'{D}/{t}.webp',quality=76,method=6)
    open(sys.argv[1]+'/quadri.js','w').write('// Generato da scripts/v6-render/lucespina: posizione della finestra, della maniglia e dei pezzi in ogni fotogramma.\nexport const QUADRI = '+json.dumps({o:{**json.load(open(f'{B}/q/quadri-{v}.json')),'rp':round(1875/1900,4)} for v,o in (('d','g'),('m','p'))},separators=(',',':'))+';\n')

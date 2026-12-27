# media.py <cartella di lavoro> <media del sito> : ritagli dai render e dalle foto
from PIL import Image; import numpy as np, sys, os, json
from scipy import ndimage as nd
D,M=sys.argv[1]+'/',sys.argv[2]+'/'; R=D+'render/'
def salva(im,n,q=88): im.save(M+n,quality=q,method=6,alpha_quality=92); print(n,im.size,os.path.getsize(M+n)//1024,'KB')
def bb(im,m=6): a=np.asarray(im)[:,:,3]>6; y=np.where(a.any(1))[0]; x=np.where(a.any(0))[0]; return im.crop((max(0,x[0]-m),max(0,y[0]-m),min(im.width,x[-1]+m),min(im.height,y[-1]+m)))
def pre(im,s): # riduzione con alfa premoltiplicato
    a=np.asarray(im).astype('float32'); a[:,:,:3]*=a[:,:,3:]/255; ch=[Image.fromarray(a[:,:,i]).resize(s,Image.LANCZOS) for i in range(4)]; b=np.dstack([np.asarray(c) for c in ch]); al=np.clip(b[:,:,3:],1e-3,255); b[:,:,:3]=b[:,:,:3]/al*255; return Image.fromarray(np.clip(b,0,255).astype('uint8'))
def netto(im,f,luce=1.0): # le superfici sono lisce: si ingrandisce, si toglie la grana e si ricostruisce il bordo netto
    a=np.asarray(im).astype('float32'); al=a[:,:,3]; op=(al>235); idx=nd.distance_transform_edt(~op,return_distances=False,return_indices=True); c=a[:,:,:3][idx[0],idx[1]]; c=np.dstack([nd.gaussian_filter(nd.median_filter(c[:,:,i],3),.7) for i in range(3)])
    S=(im.width*f,im.height*f); C=np.dstack([np.asarray(Image.fromarray(c[:,:,i]).resize(S,Image.BICUBIC)) for i in range(3)]); A=nd.gaussian_filter(np.asarray(Image.fromarray(al).resize(S,Image.BICUBIC)),f*.55)/255; A=np.clip((A-.5)*f*.95+.42,0,1)
    C=255*(1-(1-np.clip(C/255,0,1))**luce); return Image.fromarray(np.dstack([C,A*255]).clip(0,255).astype('uint8'))
info={}
if os.path.exists(R+'fila0.png'): righe=[(Image.open(R+f'fila{i}.png').convert('RGBA'),1400/8.4) for i in(0,1)]
else: p=Image.open(R+'p1.png').convert('RGBA'); righe=[(p.crop((0,0,700,190)),700/8.4),(p.crop((0,190,700,350)),700/8.4)]
for f,(im,k) in enumerate(righe):
    a=np.asarray(im)[:,:,3]>20; lb,n=nd.label(a); ob=[o for i,o in enumerate(nd.find_objects(lb)) if (lb[o]==i+1).sum()>800]; ob.sort(key=lambda o:o[1].start)
    for i,o in enumerate(ob):
        m=5; c=im.crop((o[1].start-m,max(0,o[0].start-m),o[1].stop+m,min(im.height,o[0].stop+m))); salva(netto(c,4,1.28),f'd{f}{i}.webp',97); info[f'd{f}{i}']=[round(c.width/k,3),round(c.height/k,3)]
def primo(*n): return Image.open(R+next(x for x in n if os.path.exists(R+x))).convert('RGBA')
s=bb(primo('spazzolino.png','s1.png'),2); s=s if s.height<=1400 else pre(s,(round(s.width*1400/s.height),1400)); salva(s,'spazzolino.webp'); info['spazzolino']=s.size; salva(pre(s,(s.width//2,s.height//2)),'spazzolino-p.webp')
t=bb(primo('tubetto.png','t1.png'),2); t=pre(t,(round(t.width*900/t.height),900)); salva(t,'tubetto.webp'); info['tubetto']=t.size
m=bb(primo('mascherina.png','m1.png'),2); a=np.asarray(m).astype(float); al=nd.median_filter(a[:,:,3],5); piano=nd.gaussian_filter(nd.median_filter(al,15),4); mis=np.clip((110-nd.maximum_filter(al,9))/40,0,1); al=al*(1-mis)+piano*mis; l=a[:,:,:3].mean(2); l=nd.median_filter(l,3); scuro=np.clip((150-l)/110,0,1); al2=al*(1-.62*scuro); l2=np.clip(l*1.0+scuro*115,0,255); m=Image.fromarray(np.dstack([l2*.94,l2,l2*.98,np.clip(al2+10*(al>8),0,255)]).astype('uint8')); info['mascherina']=m.size; q=np.asarray(m).astype('float32'); sag=nd.binary_fill_holes(nd.binary_closing(q[:,:,3]>60,iterations=3)); dentro=nd.distance_transform_edt(sag)>17; vel=nd.gaussian_filter(dentro.astype('float32'),4)[:,:,None]; q=q*(1-vel)+np.array([225,240,235,16],dtype='float32')*vel; m=Image.fromarray(q.clip(0,255).astype('uint8')); b=np.asarray(m).astype('float32'); B=np.dstack([nd.gaussian_filter(np.asarray(Image.fromarray(b[:,:,i]).resize((m.width*2,m.height*2),Image.BICUBIC)),1.2) for i in range(4)]); salva(Image.fromarray(B.clip(0,255).astype('uint8')),'mascherina.webp')
# foto
def scont(f,soglia,erodi,ombra=False):
    im=Image.open(D+f).convert('RGB'); a=np.asarray(im).astype(float); b=a.min(2)>=soglia
    if ombra: # ombra grigia sotto la mela
        sat=(a.max(2)-a.min(2)); b|=((sat<34)&(np.arange(a.shape[0])[:,None]>a.shape[0]*.8))
    lb,n=nd.label(b); bordo=set(np.unique(np.concatenate([lb[0],lb[-1],lb[:,0],lb[:,-1]])))-{0}; m=~np.isin(lb,list(bordo)); m=nd.binary_opening(m,iterations=3); lb,n=nd.label(m); sz=nd.sum(m,lb,range(1,n+1)); m=np.isin(lb,[i+1 for i,s in enumerate(sz) if s>5000]); m=nd.binary_erosion(m,iterations=erodi); al=nd.gaussian_filter(m.astype(float),1.3); return Image.fromarray(np.dstack([a,al*255]).astype('uint8'))
me=bb(scont('mela/m.jpg',246,4,True),2); me=pre(me,(round(me.width*900/me.height),900)); salva(me,'mela.webp',84); info['mela']=me.size
p=bb(scont('poltrona/p.jpg',253,2),0); p=pre(p,(1300,round(p.height*1300/p.width))); info['poltrona']=p.size; W,H=p.size
from PIL import ImageDraw
def parte(pol):
    k=Image.new('L',(W*2,H*2),0); ImageDraw.Draw(k).polygon([(x*W*2,y*H*2) for x,y in pol],fill=255); k=k.resize((W,H),Image.LANCZOS); a=np.asarray(p).copy(); a[:,:,3]=(a[:,:,3].astype(float)*np.asarray(k)/255).astype('uint8'); return Image.fromarray(a)
# coordinate prese dal provino 700x587
P=lambda *q:[(x/697,y/585) for x,y in q]
su=P((-5,-5),(705,-5),(705,230),(490,300),(484,372),(470,389),(440,390),(410,376),(357,353),(300,338),(240,330),(140,330),(0,380),(-5,380))
salva(parte(su),'poltrona-su.webp')
br=P((252,398),(262,384),(330,352),(357,350),(420,376),(441,388),(405,408),(346,440),(330,449),(265,412))
salva(parte(br),'poltrona-braccio.webp')
gi=P((110,480),(125,455),(248,383),(268,378),(275,388),(266,410),(331,449),(349,440),(352,425),(372,427),(480,405),(520,408),(560,445),(560,480),(130,592),(110,560))
salva(parte(gi),'poltrona-giu.webp')
Image.open(D+'occhio/schiuma.png').convert('L').save(M+'schiuma.webp',quality=82,method=6); print('schiuma',os.path.getsize(M+'schiuma.webp')//1024)
json.dump(info,open(D+'info.json','w')); print(json.dumps(info))

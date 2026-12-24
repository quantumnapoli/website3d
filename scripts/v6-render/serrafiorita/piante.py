import sys; B='/tmp/claude-0/s/628897985262/scratchpad/v6/serrafiorita/'; sys.path.insert(0,B)
from matte import *
import json
M='/home/user/website3d/sites/serrafiorita/media/piante/'
im=np.array(Image.open(B+'dl/case/p.jpg').convert('RGB'))
def taglia(c,buchi=60): 
    r=matte(255-c,4,44,9,buchi); r[...,:3]=255-r[...,:3]; return r
# nome: riquadro della pianta (px pieni) e vaso (coordinate x .4): xl,xr,yt,xbl,xbr,yb,curva
P={'strelitzia':((971,1836,1928,3421),(503.5,643,1204,517,631,1334,9)),
'palma':((2274,379,3190,1734),(1041,1177,555,1058,1161,671,8)),
'ginseng':((1878,830,2369,1730),(795,913,550,804,903,680,4)),
'felce':((1082,1045,2014,1731),(568,683,572,581,672,668,12)),
'audrey':((2845,2063,3793,3367),(1271,1415,1196,1286,1398,1330,10)),
'dieffenbachia':((55,2317,909,3370),(134,267,1206,136,267,1333,3)),
'benjamina':((1662,2467,2277,3425),(747,882,1210,757,869,1338,7)),
'falangio':((2269,2601,3028,3418),(985,1103,1310,1000,1090,1335,8)),
'treppiede':((522,156,1405,1708),(297,418,436,297,418,676,0)),
'benjamina2':((82,877,638,1728),(89,232,640,107,216,672,9))}
dim={}
for n,((x0,y0,x1,y1),v) in P.items():
    p=14; x0-=p;y0-=p;x1+=p;y1+=p; c=im[y0:y1,x0:x1]; r=taglia(c)
    xl,xr,yt,xbl,xbr,yb,cu=[q/.4 for q in v]; h,w=c.shape[:2]
    # maschera del vaso, con fondo curvo
    S=4; t=np.linspace(0,1,40); fondo=[(xbr+(xbl-xbr)*q, yb+cu*(1-(2*q-1)**2)**.5) for q in t]
    if n!='treppiede':
        vaso=np.zeros((h*2,w*2),np.uint8); su=7 if n in('strelitzia','audrey') else 1 if n=='felce' else 13; pts=[(xl+3,yt+su),(xr-3,yt+su)]+fondo
        cv2.fillPoly(vaso,[np.array([((a-x0)*2,(b-y0)*2) for a,b in pts],np.int32)],255); vaso=cv2.resize(vaso,(w,h),interpolation=cv2.INTER_AREA)
        if n not in('ginseng','benjamina2'): r[...,:3]=np.where((vaso>250)[...,None]&(r[...,3:]<255),c,r[...,:3]); r[...,3]=np.maximum(r[...,3],vaso)
    fuori=np.ones((h,w),bool)
    if n!='treppiede': fuori=vaso<5
    if n not in('falangio','dieffenbachia','treppiede'): 
        b=np.clip((250-c.min(2).astype(np.float32))/50,0,1); lim=np.arange(h)[:,None]+y0<yt+4
        r[...,3]=np.where(fuori&lim,np.minimum(r[...,3],b*255),r[...,3]).astype(np.uint8)
    lab,k=N.label(r[...,3]>25,np.ones((3,3))); s=np.bincount(lab.ravel()); s[0]=0; big=s.argmax(); ob=N.find_objects(lab); 
    for z in np.where(s>0)[0]:
        if z!=big and s[z]>150: 
            xs=ob[z-1][1]
            if n in ('strelitzia','treppiede','audrey','dieffenbachia','falangio','palma') or xs.start<25 or xs.stop>w-25: r[lab==z,3]=0
    yy=np.arange(h)[:,None]+y0; xx=np.arange(w)[None]+x0
    q=np.clip((xx-xbl)/(xbr-xbl),0,1); lim=yb+cu*np.sqrt(np.clip(1-(2*q-1)**2,0,1))
    taglio=np.clip(lim-yy+.5,0,1); r[...,3]=(r[...,3]*taglio).astype(np.uint8)
    # ombra attorno alla base: via tutto ciò che è quasi bianco sotto il vaso, fuori dalla sagoma
    a=r[...,3]; ys,xs=np.where(a>40); r=r[ys.min():ys.max()+1,xs.min():xs.max()+1]; i=Image.fromarray(r)
    k=1150/i.height if i.height>1150 else 1; i=i.resize((round(i.width*k),round(i.height*k)),Image.LANCZOS); i.save(M+n+'.webp',quality=84,method=6); dim[n]=i.size
b=np.array(Image.open(B+'dl/balc/p.jpg').convert('RGB'))
for n,y0,y1 in (('aromatiche',30,1960),('gerani',1925,3480),('campanule',3425,4905)):
    r=taglia(b[y0:y1,300:4700],40)
    lab,k=N.label(cv2.dilate((r[...,3]>60).astype(np.uint8),np.ones((9,9)))); s=np.bincount(lab.ravel()); s[0]=0; r[lab!=s.argmax(),3]=0
    ys,xs=np.where(r[...,3]>40); i=Image.fromarray(r[ys.min():ys.max()+1,xs.min():xs.max()+1]); k=2000/i.width; i=i.resize((2000,round(i.height*k)),Image.LANCZOS); i.save(M+n+'.webp',quality=80,method=6); i.resize((1000,round(i.height/2)),Image.LANCZOS).save(M+n+'-p.webp',quality=80,method=6); dim[n]=i.size
print(json.dumps(dim))
# provino
L=Image.new('RGB',(2400,1500),(44,71,240)); x=y=0
for j,n in enumerate(P):
    i=Image.open(M+n+'.webp'); i=i.resize((round(i.width*.55),round(i.height*.55))); 
    if x+i.width>2400: x=0;y+=640
    L.paste([(44,71,240),(255,81,39),(255,134,184)][j%3],(x,y,x+i.width,y+640)); L.paste(i,(x,y+635-i.height),i); x+=i.width
L.save(B+'out/piante.jpg'); L=Image.new('RGB',(2000,2600),(255,209,31)); y=0
for n in('aromatiche','gerani','campanule'): i=Image.open(M+n+'.webp'); L.paste(i,(0,y),i); y+=i.height
L.resize((1500,1950)).save(B+'out/strisce.jpg')

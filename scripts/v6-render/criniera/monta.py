# monta.py <g|t|p> : raddrizza, mette in scala sul busto, appoggia a terra e uniforma la luce dei fotogrammi scontornati; chiude il ciclo e salva i webp per schermo grande e telefono
import sys,glob,os,json,numpy as np
from PIL import Image
from scipy import ndimage as nd
k=sys.argv[1]; prova='prova' in sys.argv; st={'g':2,'t':3,'p':4}[k]; per={'g':60,'t':75,'p':144}[k]//st
ROT={'g':([158,175,195,221],[4.5,6,8,9]),'t':([0,1],[-2.5,-2.5]),'p':([0,1],[0,0])}[k]
W,H,GX,GY=1480,800,845,772; TW={'g':1.0,'t':1.06,'p':1.12}[k]
fs=[f for f in sorted(glob.glob(f'out/{k}/*.png')) if k!='p' or int(os.path.basename(f)[:3])<=292]; N=[int(os.path.basename(f)[:3]) for f in fs]; D=[]
for f,n in zip(fs,N):
    im=Image.open(f); r=np.interp(n,*ROT); im=im.rotate(r,Image.BICUBIC,expand=True) if r else im
    a=np.asarray(im.getchannel('A').resize((im.width//6,im.height//6),Image.BILINEAR))>120
    L,c=nd.label(a); 
    if c>1: z=nd.sum(a,L,range(1,c+1)); a=L==1+int(np.argmax(z))
    ys,xs=np.where(a); h=ys.max()-ys.min(); R=max(3,int(h*.135)); yy,xx=np.mgrid[-R:R+1,-R:R+1]; E=nd.binary_erosion(np.pad(a,R),yy**2+xx**2<=R*R); T=nd.binary_dilation(E,yy**2+xx**2<=R*R)[R:-R,R:-R]
    ty,tx=np.where(T); D.append([n,tx.mean()*6,ty.mean()*6,np.sqrt(len(tx))*6,ys.max()*6,xs.min()*6,xs.max()*6]); m=np.asarray(im.convert('RGB').resize((a.shape[1],a.shape[0])))[T].mean(0); D[-1]+=list(m)
D=np.array(D); x=(D[:,0]-D[0,0])/max(1,D[-1,0]-D[0,0]); deg=min(2,len(D)-1)
sc=np.polyval(np.polyfit(x,D[:,3],deg),x); print('busto',np.round(D[:,3]).tolist())
q=390/sc*TW                                             # stesso busto per tutte le andature
gy=(D[:,4]-D[:,2])*q; w=max(1,8//1); env=np.array([gy[max(0,i-w):i+w+1].max() for i in range(len(gy))]); env=nd.gaussian_filter1d(env,2,mode='nearest')
if k=='g': j=18; env[j:]=np.interp(np.arange(j,len(env)),[j,per],[env[j],env[0]])  # negli ultimi fotogrammi il cavallo e in aria: la terra non si misura, si riporta alla quota d'inizio ciclo
cy=nd.gaussian_filter1d(D[:,2]*q,1,mode='nearest'); cx=nd.gaussian_filter1d(D[:,1],{'p':3.5,'t':2,'g':1.5}[k],mode='nearest')
print('estensione',round(min((D[:,5]-cx)*q)),round(max((D[:,6]-cx)*q)),'suolo',np.round(env).tolist())
tgt=np.array([218,211,202.])*(.93 if k=='p' else 1); col=np.median(D[:,7:10],0); gain=np.clip(tgt/col,.85,1.72); print('colore',col,gain)
def fot(i):
    im=Image.open(fs[i]); r=np.interp(N[i],*ROT); im=im.rotate(r,Image.BICUBIC,expand=True) if r else im
    f=np.asarray(im).astype(np.float32); A=np.clip((f[...,3:]/255-.07)/.86,0,1)
    A=A*np.clip((np.arange(A.shape[1])-2)/26,0,1)[None,:,None] if not r else A; L,c=nd.label(A[::4,::4,0]>.25); z=nd.sum(L>0,L,range(1,c+1)); m=nd.binary_dilation(L==1+int(np.argmax(z)),iterations=3); m=np.kron(m,np.ones((4,4),bool))[:A.shape[0],:A.shape[1]]; A=A*m[...,None]
    c=f[...,:3]/255*gain; c=np.where(c>.82,.82+.18*(1-np.exp(-(c-.82)/.18)),c); P=np.dstack([c*A,A])
    s=1/q[i]; ox=cx[i]-GX*s; oy=(D[i,2])-(GY-env[i])*s
    ch=[Image.fromarray(P[...,j]).transform((W,H),Image.AFFINE,(s,0,ox,0,s,oy),Image.BICUBIC) if s<=1.2 else Image.fromarray(nd.gaussian_filter(P[...,j],s*.42)).transform((W,H),Image.AFFINE,(s,0,ox,0,s,oy),Image.BICUBIC) for j in range(4)]
    return np.clip(np.dstack([np.asarray(c) for c in ch]),0,1)
F=[fot(i) for i in range(len(fs))]
if len(F)>per:
    d=[np.abs(F[0][...,3]-F[j][...,3]).mean() for j in range(per-2,min(len(F),per+3))]; per=per-2+int(np.argmin(d)); print('periodo',per); e=min(1,len(F)-per)
    B=[f[...,3]*1. for f in F]; print('chiusura',[(per+d,round(float(np.abs(B[0]-B[per+d]).mean()),4)) for d in range(-3,e) if per+d<len(B)])
    for j in range(e): t=(j+1)/(e+1); F[j]=F[per+j]*(1-t)+F[j]*t
    F=F[:per]
os.makedirs(f'pronti/{k}',exist_ok=True); testa=[]
for i,f in enumerate(F):
    A=f[...,3:]; rgb=np.where(A>.003,f[...,:3]/np.maximum(A,.003),0); I=Image.fromarray((np.clip(np.dstack([rgb,A]),0,1)*255).astype(np.uint8))
    al=A[...,0]>.5; ys,xs=np.where(al[:480]); xm=np.percentile(xs,99.9); yq=ys[xs>xm-14].mean(); testa.append([round(float(xm)),round(float(yq))])
    I.save(f'pronti/{k}/{i:02d}.png',compress_level=1)
testa=np.array(testa,float); testa=np.stack([nd.gaussian_filter1d(testa[:,j],1.2,mode='wrap') for j in (0,1)],1); json.dump(testa.round().tolist(),open(f'pronti/{k}.json','w')); print('testa',testa[:3])
n=len(F); C=6; S=Image.new('RGB',(C*330,((n+C-1)//C)*200),(242,96,46))
for i in range(n): im=Image.open(f'pronti/{k}/{i:02d}.png').resize((330,178)); S.paste(im,(i%C*330,i//C*200),im)
S.save(f'pronti/{k}.jpg'); print(n)

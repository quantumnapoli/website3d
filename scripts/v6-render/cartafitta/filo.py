import sys,numpy as np,cv2
W,S=sys.argv[1:]
# trefolo a due capi: forma dal calcolo, fibre dalla foto
Lg,Wd=360,96; im=cv2.imread(f'{W}/f1/a.jpg').astype(np.float32); from scipy.interpolate import CubicSpline as CS
pts=np.array([(584,900),(587.5,930),(587,960),(581.5,985)])*4; t=np.linspace(0,3,Lg); c=np.array([CS(range(4),pts[:,k])(t) for k in(0,1)]).T; d=np.gradient(c,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; n=np.stack([-d[:,1],d[:,0]],1); o=np.linspace(-24,24,Wd)
ph=cv2.remap(im,(c[:,0][None]+n[:,0][None]*o[:,None]).astype(np.float32),(c[:,1][None]+n[:,1][None]*o[:,None]).astype(np.float32),cv2.INTER_CUBIC)[...,1]
gr=ph/cv2.GaussianBlur(ph,(0,0),14); r=np.clip((np.arange(Lg)-280)/80,0,1)[None]; gr=gr*(1-r)+np.roll(gr,-280,1)*r; gr=gr[:,:280] if False else gr
gr=np.concatenate([gr[:,:Lg]],1); fr=np.arange(Lg)/Lg; bl=np.clip((fr-.8)/.2,0,1)[None]; gr=gr*(1-bl)+np.roll(gr,int(-.0*Lg),1)[:, ::-1]*bl*0+gr[:, :1]*bl
y=(np.arange(Wd)+.5)/Wd*2-1; x=np.arange(Lg)/Lg; Y=y[:,None]; X=x[None]
giri=6; f=(X*giri-Y*.62)%1.0  # capi inclinati
bulge=np.sin(np.pi*f)**.55; h=np.sqrt(np.clip(1-(Y/(.86+.1*bulge))**2,0,1))
fib=np.sin((X*giri*9+Y*4.2)*2*np.pi+gr*3)*.035
nor=(f-.5)*1.0
luce=.30+.62*np.clip(.62*h-.42*Y-.28*nor,0,1.2)+.16*bulge; luce*=.38+.62*bulge; luce=luce*(.9+.1*gr)+fib
sp=np.exp(-((Y+.38)/.22)**2)*np.exp(-((f-.42)/.2)**2)*.22
a=np.clip((h-.08)/.22,0,1); g=np.clip(luce+sp,0,1.25)/1.25
cv2.imwrite(f'{W}/f1/filo.png',cv2.resize(np.dstack([g*255]*3+[a*255]).clip(0,255).astype(np.uint8),(180,48),interpolation=cv2.INTER_AREA))
q=cv2.imread(f'{W}/f1/filo.png',-1).astype(np.float32); q=np.hstack([q]*5); col=np.array([20,225,170],np.float32); aa=q[...,3:]/255; s=q[...,:1]/255*1.25
o=(col*np.minimum(s,1)+np.maximum(s-1,0)*200)*aa+np.array([138,176,255.])*(1-aa); cv2.imwrite(f'{W}/f1/filov.png',o.clip(0,255).astype(np.uint8))

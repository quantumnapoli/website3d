import cv2,numpy as np,subprocess
W='/tmp/claude-0/s/628897985262/scratchpad/v6/nerobosco/'; M='/home/user/website3d/sites/nerobosco/media/'
def w(p,im,q): cv2.imwrite(M+p,im,[cv2.IMWRITE_WEBP_QUALITY,q])
def pm(im,s): # ridimensiona con alfa premoltiplicato
    im=im.astype(np.float32); a=im[...,3:]/255; c=np.dstack([im[...,:3]*a,im[...,3:]]); k=s/max(im.shape[:2]); c=cv2.resize(c,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC); a=np.maximum(c[...,3:]/255,1e-3); return np.dstack([c[...,:3]/a,c[...,3:]]).clip(0,255).astype(np.uint8)
for n,s,q in (('intero',1100,80),('intero2',800,78),('meta-uncinato',980,78),('meta-bianco',900,80),('l1',800,78),('l2',760,78),('l3',760,78),('l5',760,78),('l-nero',700,78),('foglia1',300,80),('foglia2',300,80),('foglia3',300,80),('zolla1',180,75),('zolla2',180,75),('zolla3',180,75)):
    w(f't/{n}.webp',pm(cv2.imread(W+f'out/{n}.png',-1),s),q)
t=cv2.imread(W+'out/terra.png',-1); t=t[:2200]; h=1100
for i,(a,b) in enumerate(((0,h+2),(h-2,t.shape[0]))): w(f'terra{i+1}.webp',t[a:b],62 if i==0 else 48); w(f'terra-p{i+1}.webp',t[a:b,560:1460],66)
b=t[340:660].copy(); b[...,3]=b[...,3]*np.clip((320-np.arange(320)-2)/70,0,1)[:,None]
# solo la cresta di humus: via le piante (verdi)
hsv=cv2.cvtColor(b[...,:3],cv2.COLOR_BGR2HSV); v=((hsv[...,0]>28)&(hsv[...,0]<90)&(hsv[...,1]>55)&(hsv[...,2]>30)).astype(np.uint8); v[190:]=0; v=cv2.morphologyEx(v,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); v=cv2.dilate(v,np.ones((13,13),np.uint8)); b[...,3]=np.where(v>0,0,b[...,3]); n,lab,st,_=cv2.connectedComponentsWithStats((b[...,3]>60).astype(np.uint8)); big=1+np.argmax(st[1:,4]); b[...,3]=np.where(lab==big,b[...,3],np.where(np.arange(320)[:,None]>230,b[...,3],0)); b[...,3]=cv2.GaussianBlur(b[...,3],(0,0),.8); w('bordo.webp',b,72)
f=t[1520:2130]; w('suolo.webp',np.dstack([f[...,:3]])[:, :1600],62)
g=cv2.imread(W+'out/bosco.png'); w('bosco.webp',cv2.resize(g,(1600,900),interpolation=cv2.INTER_AREA),66)
w('t/segno.webp',pm(cv2.imread(W+'lab/segno-l1.png',-1),240),85)

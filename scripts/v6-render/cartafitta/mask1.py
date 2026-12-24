import sys,numpy as np,cv2
W=sys.argv[1]
im=cv2.imread(f'{W}/f1/w.png'); H,Wd=im.shape[:2]
f=im.astype(np.float32); L=f@np.array([.114,.587,.299],np.float32)
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); S=hsv[...,1]/255.
# sfondo stimato: colore del piano/muro interpolato
poly=np.array([[-20,60],[600,55],[1100,50],[1330,40],[1395,70],[1395,130],[1150,205],[1180,330],[1205,440],[1235,600],[1350,620],[1410,690],[1390,770],[1310,820],[1110,860],[1090,885],[1045,880],[870,900],[860,950],[800,960],[600,1000],[600,1020],[-20,1020]],np.float32)*2
box=np.zeros((H,Wd),np.uint8); cv2.fillPoly(box,[poly.astype(int)],255)
bgm=(cv2.erode(255-box,np.ones((25,25)))>0)
bg=np.zeros_like(f); w=bgm.astype(np.float32)
sm=cv2.resize(f*w[...,None],(300,200),interpolation=cv2.INTER_AREA); sw=cv2.resize(w,(300,200),interpolation=cv2.INTER_AREA)
for s in (3,8,20,50):
    a=cv2.GaussianBlur(sm,(0,0),s); b=cv2.GaussianBlur(sw,(0,0),s); 
    if s==3: out=a/np.maximum(b,1e-4)[...,None]; ok=b
    else:
        t=np.clip(ok/.05,0,1)[...,None]; out=out*t+(a/np.maximum(b,1e-6)[...,None])*(1-t); ok=np.maximum(ok,b)
bg=cv2.resize(out,(Wd,H),interpolation=cv2.INTER_CUBIC); Lb=bg@np.array([.114,.587,.299],np.float32)
# tela scura: alpha dalla luminanza; carta e filo: dalla distanza di colore
dark=np.clip((Lb-22-L)/(Lb-22-52),0,1)
d=np.linalg.norm(f-bg,axis=2); col=np.clip((d-38)/50,0,1)*np.clip((S-.16)/.12,0,1)
a=np.maximum(dark,col)*(box/255.)
core=(a>.9).astype(np.uint8); core=cv2.morphologyEx(core,cv2.MORPH_CLOSE,np.ones((31,31)))
n,l,st,_=cv2.connectedComponentsWithStats(core); k=1+np.argmax(st[1:,4]); core=(l==k).astype(np.uint8)
inv=1-core; n,l,st,_=cv2.connectedComponentsWithStats(inv)
for i in range(1,n):
    if st[i,4]<60000 and st[i,0]>0 and st[i,1]>0 and st[i,0]+st[i,2]<Wd and st[i,1]+st[i,3]<H: core[l==i]=1
inn=cv2.erode(core,np.ones((9,9))); a=np.maximum(a,inn); a*=cv2.dilate(core,np.ones((13,13)))
a=cv2.GaussianBlur(a.astype(np.float32),(0,0),1.1); cv2.imwrite(f'{W}/f1/a1.png',(a*255).astype('u1'))
# decontamina
fg=(f-bg*(1-a[...,None]))/np.maximum(a,.15)[...,None]; fg=np.where((a<.98)[...,None],fg,f).clip(0,255)
np.save(f'{W}/f1/fg.npy',fg.astype(np.uint8))
for n,c in (('fuc',(140,50,250)),('lil',(255,190,200)),('blu',(235,70,30)),('pes',(130,180,255)),('men',(200,230,150)),('gri',(235,232,228))):
    o=fg*a[...,None]+np.array(c,np.float32)*(1-a[...,None]); cv2.imwrite(f'{W}/f1/t-{n}.jpg',cv2.resize(o.astype('u1'),(1000,667),interpolation=cv2.INTER_AREA))

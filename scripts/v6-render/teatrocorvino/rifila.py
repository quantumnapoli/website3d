import sys; sys.argv=['x']; exec(open('/tmp/claude-0/s/628897985262/scratchpad/v6/teatrocorvino/ritaglia.py').read())
def ricolora(im,bg,a): return np.clip((im-bg*(1-a[...,None]))/np.maximum(a[...,None],.05),0,1)
def lim(a,pad=6): ys,xs=np.where(a>.02); return max(0,ys.min()-pad),ys.max()+pad,max(0,xs.min()-pad),xs.max()+pad
# corvo: penne e zampe piene, un filo di luce in piu'
im,bg,a=scuro('corvo',2400,.1,.34,1300); n,l,st,_=cv2.connectedComponentsWithStats((a<.6).astype(np.uint8))
for i in range(1,n):
    if st[i,4]<9000 and st[i,0]>0 and im[l==i].mean()<.72: a[l==i]=np.maximum(a[l==i],1)
rgb=ricolora(im,bg,a); salva('corvo',np.clip(rgb,0,1)**.8,a,maxh=1300)
# attore: camicia, viso, mano e valigia sono bianchi su bianco: contorno a mano
im,bg,a=scuro('attore',2600,.05,.2,1500); y0,y1,x0,x1=lim(a); k=(y1-y0)/1500
P=[[(492,540),(543,520),(603,538),(627,589),(622,697),(615,912),(500,912),(486,721),(476,565)],[(53,1019),(221,1010),(226,1402),(31,1418),(24,1346),(46,1034)],
[(506,350),(606,350),(610,400),(604,440),(594,535),(522,535),(504,455)],[(65,215),(205,110),(300,78),(445,72),(590,95),(710,170),(820,335),(690,360),(450,300),(160,300),(38,236)]]
m=np.zeros(a.shape,np.uint8)
for p in P: cv2.fillPoly(m,[np.array([(x*k+x0,y*k+y0) for x,y in p],np.int32)],1)
m=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2); d=np.clip((bg-im)/np.maximum(bg,.2),0,1).max(2)
z=np.zeros_like(a); 
for X0,Y0,X1,Y1 in[(845,580,1015,670),(340,620,412,725)]: z[int(Y0*k+y0):int(Y1*k+y0),int(X0*k+x0):int(X1*k+x0)]=1
b=np.clip((d-.02)/.045,0,1)*z; b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,np.ones((15,15))); b=cv2.morphologyEx(b,cv2.MORPH_OPEN,np.ones((5,5)))
a=np.maximum(a,np.maximum(m,b)); a[int(1015*k+y0):int(1400*k+y0),:int(36*k+x0)]=0; rgb=ricolora(im,bg,a); salva('attore',rgb,a,maxh=1500)
# danza: il corpo e' pieno, il velo resta trasparente
im=carica('danza',2200); hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); H,W=im.shape[:2]
m=((hsv[...,1]>.09)|(im.min(2)<.72)).astype(np.uint8); m=cv2.dilate(cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5))),np.ones((31,31)))>0
bg=sfondo(im,m); d=np.clip((bg-im)/np.maximum(bg,.2),0,1).max(2); a=np.clip((d-.05)/.5,0,1)
g=(hsv[...,0]>41)&(hsv[...,0]<66)&(hsv[...,1]>.05); c=((~g)&(d>.1)).astype(np.uint8); c=cv2.morphologyEx(cv2.morphologyEx(c,cv2.MORPH_OPEN,np.ones((7,7))),cv2.MORPH_CLOSE,np.ones((25,25)))
n,l,st,cen=cv2.connectedComponentsWithStats(c); q=np.zeros_like(a)
for i in range(1,n):
    if st[i,4]>1500: print(round(cen[i][0]/W,3),round(cen[i][1]/H,3),st[i,4])
    if st[i,4]>1500 and cen[i][0]/W>.52 and .2<cen[i][1]/H<.94: q[l==i]=1
a=np.maximum(a,cv2.GaussianBlur(q,(0,0),1.6)*np.clip((d-.04)/.1,0,1)); a[int(H*.941):]=0
yy=np.arange(H)[:,None]/H; a[(yy>.86).repeat(W,1)&(np.abs(np.arange(W)/W-.485)>.035)[None].repeat(H,0)]=0
n,l,st,_=cv2.connectedComponentsWithStats((a>.04).astype(np.uint8)); t=1+np.argmax(st[1:,4]); a[l!=t]=0
rgb=np.clip((im-bg*(1-a[...,None]))/np.maximum(a[...,None],.08),0,1); salva('danza',rgb,a,maxh=1600)

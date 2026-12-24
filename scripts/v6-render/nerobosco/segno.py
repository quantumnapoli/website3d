# la lamella ridotta a due toni: il disegno di marchio ed etichette
import cv2, numpy as np
W='/tmp/claude-0/s/628897985262/scratchpad/v6/nerobosco/'
for n,s in (('l1',50),('l3',0),('l2',0),('l5',0)):
    o=cv2.imread(W+f'out/{n}.png',-1); o=cv2.copyMakeBorder(o,30,30,30,30,cv2.BORDER_CONSTANT,value=(0,0,0,0)); L=cv2.cvtColor(o[...,:3],cv2.COLOR_BGR2Lab)[...,0].astype(np.float32); a=(o[...,3]>128).astype(np.uint8)
    b=cv2.GaussianBlur(L,(0,0),5)-cv2.GaussianBlur(L*a,(0,0),34)/np.maximum(cv2.GaussianBlur(a.astype(np.float32),(0,0),34),.05)
    b=cv2.GaussianBlur(b,(0,0),3); v=((b>2)&(cv2.erode(a,np.ones((3,3)),iterations=14)>0)).astype(np.uint8)
    k,l,st,_=cv2.connectedComponentsWithStats(v); 
    for i in range(1,k):
        if st[i,4]<260: v[l==i]=0
    f=cv2.GaussianBlur(cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((9,9)))*(1-v)*1.0,(0,0),2.2); f=np.clip((f-.5)/.16+.5,0,1)
    cv2.imwrite(W+f'lab/segno-{n}.png',np.dstack([np.zeros_like(f)]*3+[f])*255)

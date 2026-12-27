import sys, cv2, numpy as np
W=sys.argv[1]; im=cv2.imread(W+'/s3/a.jpg'); s=5000/1200
def ell(cx,cy,rx,ry,a): return cv2.ellipse2Poly((int(cx*s),int(cy*s)),(int(rx*s),int(ry*s)),a,0,360,2).tolist()
P={'pompelmo_i':[(655,485),(1190,485),(1190,920),(655,920)],'limoni':[(20,20),(600,20),(600,330),(510,330),(510,510),(20,510)],
'lime':None,'fetta':None,'menta':None}
P={k:[(x*s,y*s) for x,y in v] if v else None for k,v in P.items()}
G={'lime':[(690,250),(715,215),(760,193),(815,188),(860,197),(900,225),(925,265),(933,310),(924,355),(900,395),(865,425),(820,440),(775,440),(735,424),(705,393),(686,350),(681,300)],
'x':[(664,720),(672,660),(705,610),(760,575),(825,568),(832,530),(850,530),(880,497),(940,497),(1000,540),(1012,590),(1007,656),(985,655),(960,690),(943,740),(944,780),(953,815),(920,850),(870,878),(810,884),(740,866),(690,820)],
'fetta':[(1000,646),(1045,644),(1095,668),(1135,712),(1163,768),(1177,825),(1176,880),(1160,915),(1105,930),(1045,930),(985,900),(958,842),(941,790),(940,745),(950,705),(975,670)],
'menta':[(272,733),(298,765),(298,793),(330,795),(350,820),(374,858),(345,875),(303,872),(296,912),(270,905),(247,880),(215,898),(173,883),(192,835),(215,810),(242,803),(242,770)]}
for n in ['limoni','lime','pompelmo_i','fetta','menta']:
    p=np.array(P[n] if P.get(n) else [(x*s,y*s) for x,y in G[n]],np.float32)
    x0,y0=np.maximum((p.min(0)-30).astype(int),0); x1,y1=(p.max(0)+30).astype(int)
    c=im[y0:y1,x0:x1]; q=(p-[x0,y0]).astype(np.int32)
    k=.35; cs=cv2.resize(c,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    if n in('limoni','pompelmo_i'):
        a=(cs.min(2)<246).astype(np.uint8)*255
        f=a.copy(); f=cv2.morphologyEx(f,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)); cn,_=cv2.findContours(f,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); f[:]=0; cv2.drawContours(f,[max(cn,key=cv2.contourArea)],-1,255,-1); a=f
    else:
        b=np.zeros(cs.shape[:2],np.uint8); cv2.fillPoly(b,[(q*k).astype(int)],1)
        m=np.where(cv2.dilate(b,np.ones((9,9),np.uint8))>0,cv2.GC_PR_FGD,cv2.GC_BGD).astype(np.uint8); m[cv2.erode(b,np.ones((25,25),np.uint8))>0]=cv2.GC_FGD
        m[(cs.min(2)>248)&(cv2.erode(b,np.ones((25,25),np.uint8))==0)]=cv2.GC_BGD
        cv2.grabCut(cs,m,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK); a=((m==1)|(m==3)).astype(np.uint8)*255
        a&=cv2.dilate(b,np.ones((5,5),np.uint8))*255
        a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); nn,l,st,_=cv2.connectedComponentsWithStats(a); a=(l==1+st[1:,4].argmax()).astype(np.uint8)*255
        a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((5,5) if n in('menta','pompelmo_i') else (31,31),np.uint8))
    a=cv2.GaussianBlur(a,(0,0),1.4); a=np.clip((a.astype(float)-150)/90,0,1)
    o=np.dstack([cs,(a*255).astype(np.uint8)]); ys,xs=np.where(a>.05); o=o[ys.min():ys.max()+1,xs.min():xs.max()+1]; o=cv2.copyMakeBorder(o,4,4,4,4,cv2.BORDER_CONSTANT)
    cv2.imwrite(f'{W}/cut/{n}.png',o); print(n,o.shape)

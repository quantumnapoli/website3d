import sys, cv2, numpy as np
W=sys.argv[1]
im=cv2.imread(W+'/s1/a.jpg'); s=5880/1500
P={ # angoli (sx-alto, dx-alto, dx-basso, sx-basso) sulla miniatura 1500
'rosmarino':[(478,148),(609,202),(526,405),(391,347)],
'arancia':[(996,137),(1125,195),(1035,398),(907,338)],
'pompelmo':[(757,345),(888,403),(799,608),(667,551)],
'limone':[(514,518),(650,574),(564,778),(431,720)],
'lavanda':[(853,554),(981,607),(895,810),(767,752)],
'avena':[(287,553),(421,612),(320,820),(195,757)],
'mandorla':[(1088,468),(1216,530),(1126,729),(994,668)]}
for n,p in P.items():
    p=np.array(p,np.float32)*s
    x0,y0=(p.min(0)-60).astype(int); x1,y1=(p.max(0)+60).astype(int)
    c=im[y0:y1,x0:x1]; q=p-[x0,y0]
    k=.4; cs=cv2.resize(c,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    m=np.full(cs.shape[:2],cv2.GC_BGD,np.uint8)
    ctr=q.mean(0); big=ctr+(q-ctr)*1.05; sm=ctr+(q-ctr)*.93
    cv2.fillPoly(m,[(big*k).astype(int)],cv2.GC_PR_FGD); cv2.fillPoly(m,[(sm*k).astype(int)],cv2.GC_FGD)
    cv2.grabCut(cs,m,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK)
    a=((m==1)|(m==3)).astype(np.uint8)*255
    a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)); 
    nn,l,st,_=cv2.connectedComponentsWithStats(a); a=(l==1+st[1:,4].argmax()).astype(np.uint8)*255
    a=cv2.resize(a,(c.shape[1],c.shape[0]),interpolation=cv2.INTER_CUBIC); a=cv2.GaussianBlur(a,(0,0),5); a=np.clip((a.astype(float)-140)/60,0,1)
    # raddrizza
    h=((q[3]-q[0])+(q[2]-q[1]))/2; ang=np.degrees(np.arctan2(h[0],h[1]))
    M=cv2.getRotationMatrix2D(tuple(map(float,ctr)),-ang,1); L=1300; M[:,2]+=[L/2-ctr[0],L/2-ctr[1]]
    # il colore dentro il bordo si allarga per non portarsi l'azzurro
    e=cv2.erode((a>.95).astype(np.uint8),np.ones((9,9),np.uint8)); cf=c.astype(np.float32)
    w=cv2.GaussianBlur(e.astype(np.float32),(0,0),6)+1e-4; b=cv2.GaussianBlur(cf*e[...,None],(0,0),6)/w[...,None]
    cf=np.where(e[...,None]>0,cf,b)
    r=cv2.warpAffine(cf,M,(L,L),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); ra=cv2.warpAffine(a.astype(np.float32),M,(L,L))
    ys,xs=np.where(ra>.05); y0,y1,x0,x1=ys.min()-6,ys.max()+6,xs.min()-6,xs.max()+6
    o=np.dstack([np.clip(r,0,255),ra*255])[y0:y1,x0:x1].astype(np.uint8); cv2.imwrite(f'{W}/cut/{n}.png',o); print(n,o.shape,round(ang,1))

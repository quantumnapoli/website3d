# scontorna tartufi e lamelle: poligono largo + grabCut + bordo ripulito dal bianco
import cv2, numpy as np, sys
W='/tmp/claude-0/s/628897985262/scratchpad/v6/nerobosco/'
def taglia(src, poli, nome, dst, stira=1.0, scava=(), buio=None):
    im=cv2.imread(W+src); s=im.shape[1]/1600
    p=np.array(poli,float)*s; x0,y0=np.maximum(p.min(0)-20,0).astype(int); x1,y1=(p.max(0)+20).astype(int)
    c=im[y0:y1,x0:x1].copy(); p=(p-[x0,y0]).astype(np.int32)
    k=900/max(c.shape[:2]); m=cv2.resize(c,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    base=np.zeros(m.shape[:2],np.uint8); cv2.fillPoly(base,[(p*k).astype(np.int32)],1)
    hsv=cv2.cvtColor(m,cv2.COLOR_BGR2HSV); bianco=(hsv[...,2]>222)&(hsv[...,1]<26)
    g=np.where(base==1,cv2.GC_PR_FGD,cv2.GC_BGD).astype(np.uint8)
    dentro=cv2.erode(base,np.ones((3,3),np.uint8),iterations=26); g[dentro==1]=cv2.GC_FGD
    g[(base==1)&bianco&(cv2.erode(base,np.ones((3,3),np.uint8),iterations=38)==0)]=cv2.GC_BGD
    a,b=np.zeros((1,65)),np.zeros((1,65)); cv2.grabCut(m,g,None,a,b,6,cv2.GC_INIT_WITH_MASK)
    f=((g==1)|(g==3)).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(f); f=(l==1+st[1:,4].argmax()).astype(np.uint8)
    f=cv2.morphologyEx(f,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); inv=1-f; n,l,st,_=cv2.connectedComponentsWithStats(inv)
    for i in range(1,n):
        if st[i,4]<4000: f[l==i]=1
    al=cv2.resize(cv2.GaussianBlur(f.astype(np.float32),(0,0),1.1),(c.shape[1],c.shape[0]),interpolation=cv2.INTER_CUBIC)
    al=np.clip((al-.56)/.3,0,1)
    # colore del bordo preso dall'interno
    nuc=(al>.98).astype(np.uint8); nuc=cv2.erode(nuc,np.ones((3,3),np.uint8),iterations=3); cc=c.astype(np.float32)
    bl=cv2.GaussianBlur(cc*nuc[...,None],(0,0),7); w=cv2.GaussianBlur(nuc.astype(np.float32),(0,0),7)[...,None]; t=np.where(nuc[...,None]==1,cc,np.where(w>.02,bl/np.maximum(w,.02),cc))
    d=cv2.GaussianBlur(nuc.astype(np.float32),(0,0),2)[...,None]; cc=cc*d+t*(1-d)
    o=np.dstack([np.clip(cc,0,255),al*255]).astype(np.uint8); ys,xs=np.where(al>.02); o=o[ys.min():ys.max()+1,xs.min():xs.max()+1]
    if stira!=1: o=cv2.resize(o,(o.shape[1],int(o.shape[0]*stira)),interpolation=cv2.INTER_CUBIC)
    q=dst/max(o.shape[:2]); o=cv2.resize(o,None,fx=q,fy=q,interpolation=cv2.INTER_AREA); cv2.imwrite(f'{W}out/{nome}.png',o); print(nome,o.shape)
N='env-neri/a.jpg'; D='env-due/a.jpg'
taglia(N,[(742,300),(800,215),(870,165),(960,160),(1060,175),(1150,235),(1220,310),(1280,400),(1318,500),(1312,580),(1285,640),(1240,636),(1160,640),(1130,622),(1020,612),(960,622),(890,640),(872,600),(840,565),(790,540),(752,500),(738,440),(730,360)],'grande',1500)
taglia(N,[(275,540),(310,440),(400,355),(540,305),(650,315),(720,365),(738,430),(748,520),(705,505),(690,484),(640,484),(560,525),(490,580),(466,640),(470,684),(410,690),(340,670),(290,610)],'piccolo',1100)
taglia(N,[(462,640),(480,570),(555,515),(600,488),(680,480),(706,520),(740,520),(800,540),(850,575),(884,630),(882,720),(858,785),(780,830),(660,836),(600,822),(520,775),(478,700)],'l1',1100)
taglia(N,[(1056,690),(1100,650),(1160,645),(1240,632),(1330,650),(1395,680),(1425,760),(1412,830),(1300,840),(1250,884),(1200,868),(1140,825),(1090,800),(1060,745)],'l2',1000,1.3)
taglia(D,[(330,720),(360,670),(430,650),(520,655),(590,690),(612,740),(606,770),(640,795),(615,838),(540,846),(450,822),(370,785)],'l3',1000,1.42)
taglia(D,[(465,648),(540,615),(620,600),(700,612),(770,650),(772,690),(720,752),(660,758),(612,750),(600,700),(560,672),(500,660)],'l4',900,1.7)
taglia(D,[(225,420),(245,340),(300,280),(400,254),(480,270),(550,320),(565,390),(582,440),(570,520),(500,590),(420,615),(310,610),(265,560),(235,490)],'meta-uncinato',1200)
taglia(D,[(953,360),(985,300),(1060,308),(1130,290),(1180,272),(1225,310),(1262,375),(1330,425),(1378,480),(1360,550),(1300,612),(1240,622),(1150,612),(1090,565),(1010,545),(965,500)],'meta-bianco',1300)
taglia(D,[(1033,835),(1060,790),(1070,755),(1140,735),(1210,690),(1290,700),(1340,750),(1340,800),(1290,845),(1210,865),(1130,880),(1070,865)],'l5',1000,1.4)

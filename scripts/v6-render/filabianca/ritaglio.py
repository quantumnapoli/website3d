# scontorno delle foto: grabCut guidato da poligono + colore
import cv2, numpy as np, sys
def taglia(src,out,poli,scala=.5,sat=None,buchi=[],dentro=[],liscia=0,bianca=0,piatto=0):
    im=cv2.imread(src); im=cv2.resize(im,None,fx=scala,fy=scala,interpolation=cv2.INTER_AREA); H,W=im.shape[:2]
    P=(np.array(poli)*W/1000).astype(np.int32)
    lim=np.zeros((H,W),np.uint8); cv2.fillPoly(lim,[P],1)
    sm=cv2.resize(im,None,fx=.4,fy=.4,interpolation=cv2.INTER_AREA); l=cv2.resize(lim,sm.shape[1::-1],interpolation=cv2.INTER_NEAREST)
    m=np.where(l>0,cv2.GC_PR_FGD,cv2.GC_BGD).astype(np.uint8)
    hsv=cv2.cvtColor(sm,cv2.COLOR_BGR2HSV)
    if sat: 
        f=sat(sm.astype(int),hsv.astype(int)); m[(l>0)&f]=cv2.GC_FGD; m[(l>0)&~f]=cv2.GC_PR_BGD
    for d in dentro: cv2.fillPoly(m,[(np.array(d)*sm.shape[1]/1000).astype(np.int32)],cv2.GC_FGD)
    cv2.grabCut(sm,m,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK)
    a=((m==1)|(m==3)).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(a); k=1+np.argmax(st[1:,4]); a=(lab==k).astype(np.uint8)
    inv,li,s2,_=cv2.connectedComponentsWithStats(1-a)
    for i in range(1,inv):
        if s2[i,4]<sm.shape[0]*sm.shape[1]*.01: a[li==i]=1
    a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); 
    if liscia: a=(cv2.GaussianBlur(a.astype(np.float32),(0,0),liscia)>.52).astype(np.uint8)
    if piatto:
        c,_=cv2.findContours(a,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); h=cv2.convexHull(max(c,key=len)); hh=np.zeros_like(a); cv2.fillPoly(hh,[h],1); y=int(a.shape[0]*piatto); a[y:]=hh[y:]
        a=(cv2.GaussianBlur(a.astype(np.float32),(0,0),4)>.5).astype(np.uint8)
    if bianca:
        g=im.astype(np.float32); y=g.mean(2,keepdims=True); im=np.clip((g*(1-bianca)+y*bianca)*1.015*np.array([.985,1,1.005]),0,255).astype(np.uint8)
    A=cv2.resize(a.astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC); A=cv2.GaussianBlur(A,(0,0),4); A=np.clip((A-.62)/.22,0,1)   # bordo un po' dentro
    # decontamina: estendi il colore interno verso il bordo
    core=(A>.98).astype(np.uint8); core=cv2.erode(core,np.ones((5,5)))
    w=core.astype(np.float32)[...,None]; num=cv2.GaussianBlur(im*w,(0,0),5); den=cv2.GaussianBlur(w,(0,0),5)[...,None]; est=num/np.maximum(den,1e-3)
    t=np.where((core==1)[...,None],im,np.where(den>1e-3,est,im)); t=cv2.GaussianBlur(t.astype(np.float32),(0,0),.6)*(1-w)+im*w
    r=np.dstack([np.clip(t,0,255),A*255]).astype(np.uint8); ys,xs=np.where(A>.02); r=r[ys.min():ys.max()+1,xs.min():xs.max()+1]
    cv2.imwrite(out,r); print(out,r.shape)
bianco=lambda b,h:(b.min(2)>150)&(h[...,1]<45)
if __name__=='__main__':
    q=sys.argv[1:]
    if 'mani' in q:
        taglia('env/mani/s.jpg','cut_t1.png',[(210,270),(240,215),(330,212),(420,300),(500,345),(600,335),(690,375),(735,440),(720,510),(660,605),(600,610),(530,580),(505,560),(470,570),(430,520),(395,500),(330,500),(270,450),(225,370)],.7,bianco)
        taglia('env/mani/s.jpg','cut_t2.png',[(262,130),(300,55),(390,55),(480,110),(580,180),(660,195),(730,260),(765,290),(745,345),(660,345),(590,300),(520,275),(420,235),(300,220)],.7,bianco)
    if 'palle' in q:
        taglia('env/palle/s.jpg','cut_p1.png',[(240,330),(255,290),(330,200),(480,168),(570,185),(600,210),(655,320),(668,370),(662,470),(640,530),(560,590),(430,592),(290,540)],.6,None,dentro=[[(300,300),(480,200),(620,300),(630,430),(430,550),(290,450)]],liscia=13,bianca=.55)
    if 'burrata' in q:
        taglia('env/burrata/s.jpg','cut_b1.png',[(100,310),(150,210),(250,160),(330,120),(480,115),(500,98),(620,105),(625,140),(720,130),(860,190),(920,290),(900,420),(800,530),(600,600),(440,600),(200,520),(100,420)],.5,lambda b,h:(b[...,1]-(b[...,2]+b[...,0])/2>-7),liscia=9,bianca=.5,piatto=.45)

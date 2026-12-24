# Scontorno: GrabCut + bordo ripulito dal colore dello sfondo
import cv2, numpy as np, sys
from scipy import ndimage as nd
W=sys.argv[1]
def gc(img, prob, it=6):
    m=prob.copy(); b=np.zeros((1,65)); f=np.zeros((1,65)); cv2.grabCut(img,m,None,b,f,it,cv2.GC_INIT_WITH_MASK)
    return ((m==1)|(m==3))
def pulisci(m, apri=5):
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(apri,apri)); m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,k); m=nd.binary_fill_holes(m); l,n=nd.label(m)
    return l==1+np.argmax(nd.sum(m,l,range(1,n+1)))
def rgba(img,m,dentro=2.2,sfuma=1.1,sostegno=5):
    d=nd.distance_transform_edt(m); d2=cv2.GaussianBlur(d.astype(np.float32),(0,0),1.6); fuori=nd.distance_transform_edt(~m); s=cv2.GaussianBlur((d-fuori).astype(np.float32),(0,0),2.0)
    a=np.clip((s-dentro)/sfuma*.5+.5,0,1); cuore=s>dentro+sostegno
    idx=nd.distance_transform_edt(~cuore,return_distances=False,return_indices=True); est=img[idx[0],idx[1]].astype(np.float32); est=cv2.GaussianBlur(est,(0,0),1.5)
    t=np.clip((s-dentro)/sostegno,0,1)[...,None]; c=img*t+est*(1-t)
    return np.dstack([c,a*255]).clip(0,255).astype(np.uint8)
def taglia(o,nome,mg=8):
    ys,xs=np.where(o[...,3]>4); y0,y1,x0,x1=max(ys.min()-mg,0),ys.max()+mg,max(xs.min()-mg,0),xs.max()+mg; cv2.imwrite(f'{W}/cut/{nome}.png',o[y0:y1,x0:x1]); print(nome,(x0,y0,x1,y1)); return x0,y0
# --- eroe
if 'eroe' in sys.argv:
    im=cv2.imread(W+'/env-eroe/f.jpg'); im=cv2.resize(im,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); h,w=im.shape[:2]; k=w/1500
    sm=cv2.resize(im,(1500,1000),interpolation=cv2.INTER_AREA); lab=cv2.cvtColor(sm,cv2.COLOR_BGR2LAB).astype(int); sat=np.hypot(lab[...,1]-128,lab[...,2]-128)
    p=np.full((1000,1500),cv2.GC_PR_BGD,np.uint8); fuori=np.ones((1000,1500),np.uint8); cv2.ellipse(fuori,(782,470),(500,365),0,0,360,0,-1); p[(sat>9)|(lab[...,0]<120)]=cv2.GC_PR_FGD; p[(lab[...,0]>247)]=cv2.GC_BGD
    # facce infarinate (chiarissime) indicate a mano
    for q in ([[430,300],[560,258],[640,268],[560,420],[420,420],[380,380]],[[830,290],[1000,320],[1150,400],[900,600],[760,520]],[[948,168],[1040,185],[1150,240],[1230,360],[1200,400],[1100,250],[945,185]],[[700,165],[740,150],[765,128],[820,150],[800,200],[600,200]]): cv2.fillPoly(p,[np.array(q,np.int32)],cv2.GC_FGD)
    cv2.ellipse(p,(782,480),(400,240),0,0,360,cv2.GC_FGD,-1); p[fuori>0]=cv2.GC_BGD
    cv2.fillPoly(p,[np.array([[316,480],[343,402],[375,353],[402,317],[428,290],[520,270],[600,560],[330,600]],np.int32)],1); cv2.fillPoly(p,[np.array([[684,153],[722,148],[757,130],[742,156],[715,158]],np.int32)],1); cv2.fillPoly(p,[np.array([[950,160],[1005,176],[1080,205],[1150,268],[1205,340],[1238,400],[1190,360],[1100,250],[950,185]],np.int32)],1)
    base=[[318,640],[378,705],[425,741],[474,761],[532,780],[600,792],[700,801],[800,804],[900,803],[1000,795],[1080,777],[1135,750],[1185,712],[1210,665]]; cv2.fillPoly(p,[np.array(base+[[1499,665],[1499,999],[0,999],[0,640]],np.int32)],0)
    m=pulisci(gc(sm,p)); m=cv2.resize(m.astype(np.uint8)*255,(w,h),interpolation=cv2.INTER_CUBIC); m=pulisci(cv2.GaussianBlur(m,(0,0),5)>127); taglia(rgba(im,m),'eroe')
if 'gamma' in sys.argv:
    im=cv2.imread(W+'/env-gamma/f.jpg'); k=8510/1500; R=dict(quadra=(100,185,490,595),bastone=(465,30,980,410),dorata=(1005,110,1355,495),nera=(1030,515,1490,965),chiara=(5,605,390,965))
    for n,(a,b,c,d) in R.items():
        z=im[int(b*k):int(d*k),int(a*k):int(c*k)]; z=cv2.resize(z,None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA); sm=cv2.resize(z,(700,int(700*z.shape[0]/z.shape[1])),interpolation=cv2.INTER_AREA); hh,ww=sm.shape[:2]
        p=np.full((hh,ww),cv2.GC_PR_FGD,np.uint8); r=22; p[:r]=p[-r:]=0; p[:,:r]=p[:,-r:]=0; cv2.ellipse(p,(ww//2,hh//2),(int(ww*.33),int(hh*.33)),0,0,360,1,-1)
        lab=cv2.cvtColor(sm,cv2.COLOR_BGR2LAB).astype(float); g=cv2.GaussianBlur(lab,(0,0),1.5); L=g[...,0]; sf=(np.abs(cv2.Laplacian(L,cv2.CV_64F,ksize=5))<14)
        el=np.zeros((hh,ww),np.uint8); cv2.ellipse(el,(ww//2,hh//2),(int(ww*.47),int(hh*.47)),0,0,360,1,-1); p[(el==0)]=0
        m=pulisci(gc(sm,p,8),9); m=cv2.resize(m.astype(np.uint8)*255,(z.shape[1],z.shape[0]),interpolation=cv2.INTER_CUBIC); m=pulisci(cv2.GaussianBlur(m,(0,0),4)>127,15); taglia(rgba(z,m,4,2,8),n)

if 'fette' in sys.argv:
    im=cv2.imread(W+'/env-fette/f.jpg'); im=cv2.resize(im,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA); h,w=im.shape[:2]; k=w/1500
    sm=cv2.resize(im,(1500,1000),interpolation=cv2.INTER_AREA); lab=cv2.cvtColor(sm,cv2.COLOR_BGR2LAB).astype(int); sat=np.hypot(lab[...,1]-128,lab[...,2]-128)
    F1=np.array([[152,480],[200,465],[262,452],[330,462],[470,488],[600,518],[760,548],[880,572],[905,610],[905,660],[880,700],[830,740],[780,785],[720,815],[640,822],[560,815],[480,795],[390,772],[320,735],[265,690],[222,694],[190,655],[165,590]],np.int32)
    p=np.full((1000,1500),cv2.GC_PR_BGD,np.uint8); p[(sat>10)|(lab[...,0]<110)]=cv2.GC_PR_FGD; p[lab[...,0]>250]=cv2.GC_BGD
    for q in ([[520,225],[600,150],[660,130],[715,155],[640,215]],[[830,104],[930,104],[960,112],[870,124]],[[960,200],[1080,184],[1140,215],[1180,262],[1215,340],[1100,380],[1050,300]],[[410,776],[520,803],[600,820],[690,820],[600,800],[430,770]]): cv2.fillPoly(p,[np.array(q,np.int32)],1)
    cv2.fillPoly(p,[np.array([[640,452],[700,481],[740,499],[800,520],[842,533],[835,535],[790,527],[712,499],[660,476]],np.int32)],0)
    p[830:]=0; p[640:,1130:]=0; p[700:,900:]=0
    t=gc(sm,p); 
    def grande(m,s=4): return pulisci(cv2.GaussianBlur(cv2.resize(m.astype(np.uint8)*255,(w,h),interpolation=cv2.INTER_CUBIC),(0,0),s)>127)
    # fetta davanti: il bordo di sopra segue la crosta scura contro la mollica di dietro
    q=np.full((1000,1500),0,np.uint8); cv2.fillPoly(q,[F1],3); z=cv2.dilate(q,np.ones((15,15),np.uint8)); q=np.where((z>0)&(q==0),2,q); e=cv2.erode((q==3).astype(np.uint8),np.ones((17,17),np.uint8)); q[e>0]=1
    f=np.zeros((1000,1500),np.uint8); cv2.fillPoly(f,[F1],1); f=(f>0)&t
    F=grande(f); T=grande(t); o=rgba(im,F); print('origine fetta',taglia(o,'fetta')); reg=np.zeros((h,w),np.uint8); cv2.fillPoly(reg,[(np.array([[254,0],[1499,0],[1499,999],[870,999],[880,640],[860,600],[270,480],[262,457],[254,440]])*k).astype(np.int32)],1); R=T&(reg>0)&~nd.binary_erosion(F,iterations=14); l,n=nd.label(R); sz=nd.sum(R,l,range(1,n+1)); R=np.isin(l,1+np.where(sz>20000)[0]); print('origine resto',taglia(rgba(im,R),'resto'), (w,h)); cv2.imwrite(W+'/cut/macro.png',cv2.imread(W+'/env-fette/f.jpg')[int(560*k/.6):int(760*k/.6),int(300*k/.6):int(660*k/.6)])

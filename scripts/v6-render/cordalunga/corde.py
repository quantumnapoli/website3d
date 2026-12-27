import cv2, numpy as np, json
W='/tmp/claude-0/s/628897985262/scratchpad/v6/cordalunga/'
a=cv2.imread(W+'dl/fronte/a.jpg'); g=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY).astype(float)
cv2.imwrite(W+'occhio/nut.jpg',a[650:1050,850:1650])
cv2.imwrite(W+'occhio/ponte.jpg',cv2.resize(a[620:1000,3700,None] if 0 else a[620:1000,3650:4050],None,fx=2,fy=2))
hp=g-cv2.GaussianBlur(g,(1,41),0)   # verticale
A={'E':(2800,713),'A':(2800,770),'D':(2800,844),'G':(2800,922)}
out={}
for k,(x0,y0) in A.items():
    pts=[]
    for d in (1,-1):
        y=y0;s=0;x=x0;hist=[]
        while 1020<x<3850:
            x+=d*4
            c=hp[:,x-3:x+4].mean(1); yy=int(round(y+s*4*d)); w=c[yy-5:yy+6]
            if w.max()>6:
                wt=np.clip(w-w.max()*.4,0,None); yn=yy-5+(wt*np.arange(11)).sum()/wt.sum(); hist.append((x,yn)); y=y+s*4*d+.4*(yn-(y+s*4*d))
                if len(hist)>25:
                    h=np.array(hist[-120:]); s=np.polyfit(h[:,0],h[:,1],1)[0]
            else: y=y+s*4*d
        pts+=hist
    p=np.array(sorted(pts)); f=np.polyfit(p[:,0],p[:,1],1); r=p[:,1]-np.polyval(f,p[:,0]); 
    ok=abs(r)<4; f=np.polyfit(p[ok,0],p[ok,1],2); r=p[:,1]-np.polyval(f,p[:,0])
    print(k,len(p),f,'res',np.abs(r).mean().round(2),np.abs(r).max().round(1),'nut',np.polyval(f,1033).round(1),'ponte',np.polyval(f,3845).round(1)); out[k]=list(f)
json.dump(out,open(W+'work/corde.json','w'))
b=a.copy()
for k,f in out.items():
    for x in range(1033,3850,6): cv2.circle(b,(x,int(np.polyval(f,x))),2,(0,255,0),-1)
cv2.imwrite(W+'occhio/tr.jpg',cv2.resize(b[600:1050,950:3950],(1600,240),interpolation=cv2.INTER_AREA))
r=cv2.imread(W+'dl/retro/a.jpg'); s=cv2.imread(W+'dl/riccio/a.jpg')
cv2.imwrite(W+'occhio/r.jpg',np.hstack([cv2.resize(r,(750,1000),interpolation=cv2.INTER_AREA),cv2.resize(s,(1498,1000),interpolation=cv2.INTER_AREA)]))

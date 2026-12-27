import numpy as np, cv2
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS=None
W='/tmp/claude-0/s/628897985262/scratchpad/v6/nodofitto'; S='/home/user/website3d/sites/nodofitto/media/'
m=Image.open(W+'/e4/p.jpg').convert('RGB')
b=m.resize((2400,1600),Image.LANCZOS); b.save(S+'lane.webp',quality=80)
q=m.resize((2400,1600),Image.LANCZOS)
for n,(x,y,r) in dict(magenta=(452,182,92),indaco=(393,330,74),corallo=(928,338,86),arancio=(100,122,100),righe=(568,325,110),prugna=(930,155,102)).items():
    x*=2;y*=2;r*=2;p=int(r*1.22)
    im=Image.new('RGB',(2*p,2*p),(222,226,232)); im.paste(q.crop((x-p,y-p,x+p,y+p)).copy() if x-p>=0 and y-p>=0 else q.crop((max(0,x-p),max(0,y-p),x+p,y+p)),(max(0,p-x),max(0,p-y)))
    a=np.asarray(im)[:,:,::-1].copy(); k=np.full(a.shape[:2],cv2.GC_BGD,np.uint8)
    cv2.circle(k,(p,p),int(r*1.05),cv2.GC_PR_FGD,-1); cv2.circle(k,(p,p),int(r*.80),cv2.GC_FGD,-1)
    cv2.grabCut(a,k,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK)
    v=((k==1)|(k==3)).astype(np.uint8)*255
    v=cv2.morphologyEx(v,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)); v=cv2.morphologyEx(v,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8)); v=cv2.erode(v,np.ones((3,3),np.uint8))
    c,l,st,_=cv2.connectedComponentsWithStats(v); v=(l==1+np.argmax(st[1:,4])).astype(np.uint8)*255
    v=((cv2.GaussianBlur(v,(0,0),r*.11)>140)*255).astype(np.uint8)
    (cx,cy),rr=cv2.minEnclosingCircle(max(cv2.findContours(v,0,2)[0],key=len)); g=np.zeros_like(v); cv2.circle(g,(int(cx),int(cy)),int(rr*.965),255,-1); v=cv2.erode(v&g,np.ones((5,5),np.uint8))
    v=cv2.GaussianBlur(v,(0,0),1.6)
    o=im.convert('RGBA'); o.putalpha(Image.fromarray(v)); o=o.crop(o.getbbox()); o.thumbnail((460,460)); o.save(S+'gomitolo-%s.webp'%n,quality=84)
r=Image.open(W+'/e3/p.jpg').convert('RGB'); r.resize((2200,1467),Image.LANCZOS).save(S+'stanza.webp',quality=80)
r.crop((1700,2300,5900,5464)).resize((1300,979),Image.LANCZOS).save(S+'stanza-m.webp',quality=80)
f=Image.open(W+'/e5/p.jpg').convert('RGB'); f.resize((1900,1267),Image.LANCZOS).save(S+'angolo.webp',quality=70)

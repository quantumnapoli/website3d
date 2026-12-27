import sys,cv2,numpy as np
from scipy.ndimage import gaussian_filter as gf, distance_transform_edt as edt
W=sys.argv[1]; v=cv2.imread(W+'/out/vuota.png',-1).astype(np.float32); b=cv2.imread(W+'/out/bordo.png',-1).astype(np.float32)
Q={'sarde':[(52,38),(706,70),(700,424),(52,374)],'tonno':[(45,66),(695,60),(697,384),(45,404)],'sgombro':[(50,50),(695,72),(693,400),(50,387)],'sughi':[(56,22),(690,82),(690,428),(56,342)]}
R={'sarde':345,'tonno':300,'sgombro':290,'sughi':345}
x0,y0,x1,y1=92,84,1444,846
rows=[]
for k,q in Q.items():
    im=cv2.imread(W+f'/out/_{k}.png'); s=1536/740
    M=cv2.getPerspectiveTransform(np.float32(q)*s,np.float32([[x0,y0],[x1,y0],[x1,y1],[x0,y1]])); r=cv2.warpPerspective(im,M,(1536,924),flags=cv2.INTER_CUBIC).astype(np.float32)
    m=np.zeros((924,1536),np.uint8); rr=R[k]; i=5
    cv2.rectangle(m,(x0+rr,y0+i),(x1-rr,y1-i),255,-1); cv2.rectangle(m,(x0+i,y0+rr),(x1-i,y1-rr),255,-1)
    for cx,cy in((x0+rr,y0+rr),(x1-rr,y0+rr),(x0+rr,y1-rr),(x1-rr,y1-rr)): cv2.ellipse(m,(cx,cy),(rr-i,rr-i),0,0,360,255,-1)
    d=edt(m>0); a=np.clip(d/7,0,1)[...,None]; om=.62+.38*np.clip(d/46,0,1)[...,None]
    r=np.clip((r-10)*1.06,0,255)
    # intorno: parete con il tono dell'olio
    oil=np.median(r[y0+60:y1-60:9,x0+60:x1-60:9].reshape(-1,3),0); tint=np.array(oil)/max(oil)
    base=v[...,:3]*(.35+.65*tint)*.6
    o=base*(1-a)+r*om*a
    # ombra del bordo in alto
    al=v[...,3]/255; sh=gf(1-cv2.warpAffine(al,np.float32([[1,0,5],[0,1,26]]),(1536,924)),16); o*=(1-.55*sh)[...,None]
    g=cv2.GaussianBlur(o,(0,0),1.3); o=o+(o-g)*.5
    out=np.dstack([o,v[...,3]]).clip(0,255); cv2.imwrite(W+f'/out/dentro-{k}.png',out.astype(np.uint8))
    bg=np.array((58,91,255.)); c=bg*(1-al[...,None])+out[...,:3]*al[...,None]; ba=b[...,3:]/255; c=c*(1-ba)+b[...,:3]*ba; rows.append(cv2.resize(c,(845,508),interpolation=3))
cv2.imwrite(W+'/v.jpg',np.vstack([np.hstack(rows[:2]),np.hstack(rows[2:])]).astype(np.uint8))

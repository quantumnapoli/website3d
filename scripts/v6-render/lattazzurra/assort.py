import sys,cv2,numpy as np
W=sys.argv[1]; im=cv2.imread(W+'/dl/assort/a.jpg'); K=3.84; oy=1267.2
C={'sarde':(422,441,9.3,286,183),'tonno':(506,233,-39.5,284,178),'sgombro':(1050,381,107,284,178),'sughi':(891,284,109,284,178)}
out=[]
for k,(cx,cy,a,L,B) in C.items():
    t=np.radians(a); ux=np.array([np.cos(t),np.sin(t)]); uy=np.array([-np.sin(t),np.cos(t)]); c=np.array([cx,cy])
    src=np.float32([(c+ux*sx*L/2+uy*sy*B/2)*K+[0,oy] for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]); w,h=1536,924
    M=cv2.getPerspectiveTransform(src,np.float32([[0,0],[w,0],[w,h],[0,h]])); r=cv2.warpPerspective(im,M,(w,h),flags=cv2.INTER_CUBIC); cv2.imwrite(W+f'/out/_{k}.png',r); q=cv2.resize(r,(740,445)); 
    for g in range(0,740,74): cv2.line(q,(g,0),(g,6),(0,0,255),1)
    out.append(q)
cv2.imwrite(W+'/v.jpg',np.vstack([np.hstack(out[:2]),np.hstack(out[2:])]))

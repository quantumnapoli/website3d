import cv2, numpy as np, json
W='/tmp/claude-0/s/628897985262/scratchpad/v6/cordalunga/'
def scontorna(a, soglia, gamma_bordo=2.0, extra=None):
    """fondo = quasi bianco collegato al bordo; alfa morbida e colore del bordo ripreso dall'interno"""
    f=a.astype(np.float32); mn=f.min(2)
    bg=(mn>soglia).astype(np.uint8)
    n,lab=cv2.connectedComponents(bg,connectivity=4)
    b=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])); fuori=np.isin(lab,b)&(bg>0)
    if extra is not None: fuori|=extra(lab,bg)
    m=(~fuori).astype(np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(m); k=1+np.argmax(st[1:,4]); m=(lab==k).astype(np.uint8)
    dentro=cv2.erode(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
    # colore di bordo dal punto interno piu vicino
    _,l=cv2.distanceTransformWithLabels(1-dentro,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    ys,xs=np.nonzero(dentro); tab=np.zeros((l.max()+1,3),np.uint8); tab[l[ys,xs]]=a[ys,xs]
    c=tab[l]; anello=(dentro==0)
    out=a.copy(); out[anello]=c[anello]
    al=cv2.GaussianBlur(cv2.erode(m,np.ones((3,3),np.uint8)).astype(np.float32),(0,0),1.3)
    return out,np.clip((al-.15)/.75,0,1)
if __name__=='__main__':
    a=cv2.imread(W+'dl/fronte/a.jpg')
    out,al=scontorna(a,236); np.save(W+'work/f_al.npy',(al*255).astype(np.uint8)); cv2.imwrite(W+'work/f_rgb.png',out)
    r=cv2.imread(W+'dl/riccio/a.jpg'); o2,al2=scontorna(r,232); np.save(W+'work/s_al.npy',(al2*255).astype(np.uint8)); cv2.imwrite(W+'work/s_rgb.png',o2)
    r=cv2.imread(W+'dl/retro/a.jpg'); r=cv2.resize(r,None,fx=.7,fy=.7,interpolation=cv2.INTER_AREA); o3,al3=scontorna(r,225); np.save(W+'work/r_al.npy',(al3*255).astype(np.uint8)); cv2.imwrite(W+'work/r_rgb.png',o3)
    def su(o,al,bg): return (o*al[...,None]+np.array(bg)*(1-al[...,None])).astype(np.uint8)
    t=[su(cv2.resize(o,None,fx=s,fy=s,interpolation=cv2.INTER_AREA),cv2.resize(l,None,fx=s,fy=s,interpolation=cv2.INTER_AREA),(170,178,0)) for o,l,s in ((out,al,.3),(o2,al2,.3),(o3,al3,.2))]
    for i,q in enumerate(t): cv2.imwrite(W+f'occhio/c{i}.jpg',q)

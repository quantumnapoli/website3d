import numpy as np,cv2
from scipy.optimize import least_squares
# --- tavolo: capsula in metri -> contorno
P=np.array([(350,732),(400,684),(450,665),(500,643),(600,619),(700,607),(800,603),(950,601.6),(1240,597),(1360,597),(1400,599),(1450,607),(1500,617),(1550,631),(1600,651),(1640,674),(1680,710),(1695,748),(1690,768),(1650,803),(1600,822),(1550,832),(1500,836),(1400,837),(1200,839),(1100,840),(900,842),(700,843.6),(500,844.5),(450,842),(400,836),(370,825),(345,809),(328,794),(321,776)],float)
a=cv2.imread('dl/tav.png');g=cv2.GaussianBlur(cv2.cvtColor(a,cv2.COLOR_BGR2LAB).astype(np.float32),(0,0),1.2)
def curva(A,n=900):   # capsula semi-lunghezza A, raggio 1
    s=np.linspace(0,1,n,endpoint=False)*(4*(A-1)+2*np.pi);o=[]
    for q in s:
        if q<2*(A-1):o.append((-(A-1)+q,-1))
        elif q<2*(A-1)+np.pi:t=q-2*(A-1)-np.pi/2;o.append(((A-1)+np.cos(t),np.sin(t)))
        elif q<4*(A-1)+np.pi:o.append(((A-1)-(q-2*(A-1)-np.pi),1))
        else:t=q-4*(A-1)-np.pi+np.pi/2;o.append((-(A-1)+np.cos(t),np.sin(t)))
    return np.array(o)
def pr(h,m):H=np.append(h,1).reshape(3,3);q=np.c_[m,np.ones(len(m))]@H.T;return q[:,:2]/q[:,2:]
def res(x,P):
    c=pr(x[:8],curva(x[8]));d=np.linalg.norm(P[:,None]-c[None],axis=2);i=d.argmin(1);n=np.roll(c,-1,0)-np.roll(c,1,0);n=np.c_[-n[:,1],n[:,0]];n/=np.linalg.norm(n,axis=1)[:,None];return ((P-c[i])*n[i]).sum(1)
x0=np.array([500,0,1010,0,122,720,0,-.03,2.3])
best=None
for A in (1.8,2.2,2.6):
    x0[0]=687/A;x0[8]=A;r=least_squares(res,x0,args=(P,),x_scale=np.maximum(abs(x0),.05),loss='soft_l1')
    if best is None or r.cost<best.cost:best=r
x=best.x;print('tav',x.round(4),abs(best.fun).max())
v=cv2.imread('o/tav.jpg');cv2.polylines(v,[np.round(pr(x[:8],curva(x[8]))*16).astype(int)],True,(0,0,255),1,cv2.LINE_AA,4)
cv2.imwrite('o/t1.jpg',cv2.resize(v[560:880,300:1100],None,fx=2.2,fy=2.2,interpolation=cv2.INTER_CUBIC));cv2.imwrite('o/t3.jpg',cv2.resize(v[560:880,950:1750],None,fx=2.2,fy=2.2,interpolation=cv2.INTER_CUBIC));np.save('tav.npy',x)
# --- scala: camera proiettiva. X 0..1 (larghezza), Y gradino, Z profondita'
nose=[(655.4,1134.6),(764.6,988.5),(853,872),(922,777),(983,699),(1032,632)]
back=[(785,1072),(865,951),(932,850),(990,766),(1037,697)]
bordo={2:[(1500,1173),(1600,1200),(1700,1221),(1050,1057.7)],3:[(1500,975),(1600,988),(1800,1015),(2000,1046)],4:[(1500,826),(1700,840),(2000,866)],5:[(1500,712.5),(1800,722),(2050,731)],1:[(800.8,1190),(947,1250),(1078,1300)]}
dietro={1:[(951,1125),(1220,1200),(1500,1284.6),(1750,1358)],2:[(1220,1025),(1500,1080),(1800,1138),(2000,1175)],3:[(1500,921),(1800,956)],4:[(1500,802),(2000,830)],5:[(1500,707),(1900,716)]}
ne=sum(map(len,bordo.values()))+sum(map(len,dietro.values()))
def cam(p,M):Q=np.append(p[:11],1).reshape(3,4);q=np.c_[M,np.ones(len(M))]@Q.T;return q[:,:2]/q[:,2:]
def rs(p):
    n=p[11];X=p[12:];M=[];I=[]
    for k,q in enumerate(nose):M.append((0,k,k));I.append(q)
    for k,q in enumerate(back):M.append((0,k,k+1+n));I.append(q)
    M+=[(1,5,5),(1,4,5+n)];I+=[(2057,627),(2047,717)]
    j=0
    for d,o in ((bordo,0),(dietro,1)):
        for k in d:
            for q in d[k]:M.append((X[j],k-1,k-1+(1+n)*o));I.append(q);j+=1
    return (cam(p,np.array(M,float))-np.array(I)).ravel()
best=None
for s in (.08,.15,.25):
    p0=np.r_[1000,0,0,656, 0,-150,0,1134, 0,0,s,.15,np.full(ne,.5)]
    r=least_squares(rs,p0,x_scale=np.maximum(abs(p0),.05),loss='soft_l1',max_nfev=4000);print(s,r.cost)
    if best is None or r.cost<best.cost:best=r
p=best.x;print('sca',p[:12].round(4),abs(best.fun).max());np.save('sca.npy',p[:12])
v=cv2.imread('o/sca.jpg');n=p[11]
for k in range(6):
    for M in ([(0,k,k),(1,k,k)],[(0,k,k+1+n),(1,k,k+1+n)],[(0,k,k),(0,k,k+1+n)],[(0,k-.19,k),(1,k-.19,k)]):
        q=cam(p,np.array([[M[0][i]+(M[1][i]-M[0][i])*t for i in range(3)] for t in (0,.25,.5,.75,.98)]));cv2.polylines(v,[np.round(q*16).astype(int)],False,(0,0,255),1,cv2.LINE_AA,4)
cv2.imwrite('o/s1.jpg',v[580:1400,620:2100])

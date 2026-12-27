# ossatura del nome: percorso dei punti del ricamo (unita' em)
import sys,numpy as np,cv2,json
W,S=sys.argv[1:3]; im=cv2.imread(f'{W}/font/n.png',0)[:400,:1440]; b=(cv2.GaussianBlur(im,(0,0),2)<128).astype(np.uint8)
dt=cv2.distanceTransform(b,cv2.DIST_L2,5)
def zs(I):
    I=I.copy()
    while 1:
        n=0
        for st in(0,1):
            P=np.pad(I,1); p=[P[:-2,1:-1],P[:-2,2:],P[1:-1,2:],P[2:,2:],P[2:,1:-1],P[2:,:-2],P[1:-1,:-2],P[:-2,:-2]]
            B=sum(x.astype(int) for x in p); A=sum(((p[i]==0)&(p[(i+1)%8]==1)).astype(int) for i in range(8))
            c=(p[0]*p[2]*p[4]==0)&(p[2]*p[4]*p[6]==0) if st==0 else (p[0]*p[2]*p[6]==0)&(p[0]*p[4]*p[6]==0)
            m=(I==1)&(B>=2)&(B<=6)&(A==1)&c; I[m]=0; n+=m.sum()
        if n==0: return I
k=zs(b); pts={(x,y) for y,x in zip(*np.nonzero(k))}
N=lambda p,s:[(p[0]+i,p[1]+j) for i,j in((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)) if (p[0]+i,p[1]+j) in s]
def deg(p,s):
    q=N(p,s); r=[a for a in q if abs(a[0]-p[0])+abs(a[1]-p[1])==1]; return len([a for a in q if a in r or not any(abs(a[0]-c[0])+abs(a[1]-c[1])==1 for c in r)])
def rami(s):
    J={p for p in s if deg(p,s)>=3}; seen=set(); R=[]
    for st in sorted([p for p in s if deg(p,s)==1])+sorted(J)+sorted(s):
        if st in seen and st not in J: continue
        for nx in (N(st,s) if st in J or deg(st,s)==1 else N(st,s)[:1]):
            if nx in seen or nx in J: continue
            path=[st,nx]; seen|={st,nx}
            while path[-1] not in J:
                q=[a for a in N(path[-1],s) if a not in path[-3:] and (a not in seen or a in J)]
                if not q: break
                q.sort(key=lambda a:(a not in J,abs(a[0]-path[-1][0])+abs(a[1]-path[-1][1]))); path.append(q[0]); seen.add(q[0])
            R.append(path)
    return R,J
for _ in range(3):
    R,J=rami(pts)
    for r in R:
        e=(r[0] in J)+(r[-1] in J)
        if len(r)<30 and e==1: pts-=set(r)-J
    I=np.zeros_like(k)
    for x,y in pts: I[y,x]=1
    I=zs(I); pts={(x,y) for y,x in zip(*np.nonzero(I))}
R,J=rami(pts); out=[]; R=[r for r in R if len(r)>14]
R.sort(key=lambda r:min(p[0] for p in r))
v=cv2.cvtColor(im,cv2.COLOR_GRAY2BGR)
for i,r in enumerate(R):
    a=np.array(r,float); kk=np.ones(9)/9; q=np.vstack([np.repeat(a[:1],4,0),a,np.repeat(a[-1:],4,0)]); a=np.stack([np.convolve(q[:,j],kk,'valid') for j in(0,1)],1)[::6]; a=np.vstack([a,r[-1]])
    if a[0,0]>a[-1,0]+12: a=a[::-1]
    out.append([[round(x/400,4),round(y/400,4)] for x,y in a]); cv2.polylines(v,[a.astype(int)],False,[(0,200,120),(0,90,255),(255,80,0),(200,0,200)][i%4],5)
json.dump(out,open(f'{W}/s/oss.json','w')); open(f'{S}/ossa.js','w').write('// ossatura del nome, in em: la segue il filo (scripts/v6-render/cartafitta/scheletro.py)\nexport const OSSA = '+json.dumps(out,separators=(',',':'))+';\n'); cv2.imwrite(f'{W}/font/ossa.png',v); print(len(out),[len(o) for o in out])

# uso: denti.py <uscita.png> <larghezza> <campioni> [fila 0|1] : undici denti su due file (D E N T E / C H I A R O), fondo trasparente
import sys,os,random; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from comune import *
F,W,SPP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); FI=int(sys.argv[4]) if len(sys.argv)>4 else -1; s=inizio(W,int(W*(.5 if FI<0 else .27)),SPP); camera(s,8.4,(0,-20,1.2 if FI<0 else [1.05,-1.05][FI]),(0,0,0 if FI<0 else [1.05,-1.05][FI])); luci(); m=smalto()
SU=[(1.02,1.42,.10),(1.06,1.46,.02),(1.24,1.6,0),(1.06,1.46,.02),(1.02,1.42,.10)]; GIU=[(1.0,1.36,.10),(1.0,1.36,.03),(1.02,1.42,0),(1.02,1.42,0),(1.0,1.36,.03),(1.0,1.36,.10)]
for fila,(L,z,su) in enumerate(((SU,1.05,True),(GIU,-1.05,False))):
    if FI in(0,1) and FI!=fila: continue
    for i,(w,h,p) in enumerate(L):
        o=dente(f'd{fila}{i}',w,h,m,seme=fila*10+i,punta=p,su=su,gonfia=.03); o.location=((i-(len(L)-1)/2)*1.38,0,z); r=random.Random(fila*10+i+3); o.rotation_euler=(r.uniform(-.05,.05),0,r.uniform(-.16,.16)-(i-(len(L)-1)/2)*.05)
scatta(s,F)

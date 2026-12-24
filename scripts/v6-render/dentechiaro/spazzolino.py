# uso: spazzolino.py <uscita.png> <altezza> <campioni> : spazzolino in posa (manico in basso a destra, setole a sinistra)
import sys,os,random; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from comune import *
F,H,SPP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); s=inizio(int(H*.62),H,SPP); camera(s,17.6); random.seed(5)
luci(); area((-7,-6,-3),(0,0,-3),3,9,420)
rosa=mat('rosa','ff5f9e',.2,.25,.5,scala=.35); gomma=mat('gomma','ffd2e2',.42,.3,.1,scala=.2); bianca=mat('setola','ffffff',.3,.3,0,scala=.05); gialla=mat('setolag','ff9cc2',.3,.3,0,scala=.05); menta=mat('setolam','ffe14d',.3,.3,0,scala=.05)
R=bpy.data.objects.new('R',None); s.collection.objects.link(R)
# profilo lungo x: testina 0..2.9, collo, manico fino a 18.6
larg=[(0,.5),(.5,.62),(2.4,.62),(3.1,.36),(4.2,.25),(6.4,.30),(8.2,.62),(10.5,.56),(13,.66),(16.5,.56),(18.6,.5)]
spes=[(0,.2),(.5,.24),(2.6,.24),(3.4,.24),(5,.26),(7.2,.42),(9,.56),(11.5,.44),(14,.56),(17,.44),(18.6,.42)]
curva=[(0,0),(3,0),(5.4,-.32),(8,-.42),(11,-.12),(14.5,-.1),(18.6,-.5)]
sez=[]
for i in range(221):
    x=18.6*(.5-.5*math.cos(math.pi*i/220)); z=interp(curva,x); dz=(interp(curva,x+.05)-interp(curva,x-.05))/.1; T=Vector((1,0,dz)).normalized(); N=Vector((-T.z,0,T.x)); cap=max(.02,math.sqrt(max(0,1-(1-min(1,x/.42))**2))*math.sqrt(max(0,1-(1-min(1,(18.6-x)/.6))**2))); sez.append(((x,0,z),(0,1,0),N,interp(larg,x)*cap,interp(spes,x)*(cap**.6),2.5))
o=loft('manico',sez,rosa,72); o.parent=R
# impugnatura morbida: due inserti sui fianchi, con le righe
for lato in(-1,1):
    sez=[]
    for i in range(200):
        q=i/199; x=8.3+7.2*q; e=max(.02,(1-(2*q-1)**6))**.5; z=interp(curva,x); riga=.022*max(0,math.sin(q*math.pi*2*13))*ss(.12,.2,q)*(1-ss(.8,.88,q)); sez.append(((x,lato*(interp(larg,x)-.10),z),(0,1,0),(0,0,1),(.155+riga)*e,interp(spes,x)*.60*e,2.4))
    loft('gomma',sez,gomma,48).parent=R
# setole
def fascio(cx,cy,alt,m,inc):
    V=[];Fa=[]; n=52
    for k in range(n):
        r=.105*math.sqrt((k+.5)/n); a=k*2.39996; x=cx+r*math.cos(a); y=cy+r*math.sin(a); l=alt*(1+random.uniform(-.012,.012)); dx=inc+(x-cx)*.32+random.gauss(0,.014); dy=(y-cy)*.32+cy*.05+random.gauss(0,.014); b=len(V); rr=.0105
        for (t,rq) in ((0,rr),(.5,rr),(.97,rr),(1,rr*.45)):
            for j in range(6): V.append((x+dx*t*t+rq*math.cos(j*1.0472),y+dy*t*t+rq*math.sin(j*1.0472),.2+l*t))
        for t in range(3):
            for j in range(6): Fa.append((b+t*6+j,b+t*6+(j+1)%6,b+t*6+6+(j+1)%6,b+t*6+6+j))
        Fa.append(tuple(b+18+j for j in range(6)))
    o=oggetto('f',V,Fa,m); o.parent=R
for c in range(10):
    cx=.38+c*.262
    for r in range(4):
        cy=(r-1.5)*.262
        if c in(0,9) and r in(0,3): cy*=.8
        bordo=c in(0,1,8,9); fascio(cx,cy,1.12 if bordo else 1.0+.03*math.cos(c*2.1),menta if bordo else (gialla if r in(1,2) else bianca),-.05 if c==0 else (.05 if c==9 else 0))
# posa: rollio attorno all'asse e poi manico verso il basso a destra
import mathutils
ang=math.radians(63); roll=math.radians(24)
M=mathutils.Matrix.Rotation(ang,4,'Y')@mathutils.Matrix.Scale(-1,4,(0,0,1))@mathutils.Matrix.Rotation(roll,4,'X')
R.matrix_world=M; bpy.context.view_layer.update()
mn=Vector((1e9,)*3); mx=-mn
for o in R.children:
    for v in o.bound_box:
        p=o.matrix_world@Vector(v)
        for i in range(3): mn[i]=min(mn[i],p[i]); mx[i]=max(mx[i],p[i])
R.location=-(mn+mx)/2; print('BBOX',mx-mn)
scatta(s,F)

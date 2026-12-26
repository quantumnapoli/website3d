# Fotografia del fluido: densità esatta risalendo il flusso fino al getto, luce che attraversa il volume.
import numpy as np, sys, time
from numba import njit, prange
from PIL import Image
NOME,ALT,FINO=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]) if len(sys.argv)>3 else 0
SIG=float(sys.argv[4]) if len(sys.argv)>4 else 60.
I=np.load(NOME+'_info.npz'); NX,NY,NZ=(int(a) for a in I['forma']); h=float(I['h']);dt=float(I['dt']);SC=float(I['sc']);OX,OY,LZ=(float(a) for a in I['O']); PASSI=FINO or int(I['passi'])
H=np.load(NOME+'.npy',mmap_mode='r')[:PASSI]; H=np.ascontiguousarray(H)
from getti import GETTI
import os
ALZA=float(os.environ.get('ALZA','.05'));STR=float(os.environ.get('STR','14'));VUO=float(os.environ.get('VUO','.25'))
E=np.array(GETTI,np.float32); ASP=1920/1418; MAR=1.10  # margine attorno al quadro, poi tagliato
@njit(fastmath=True,inline='always')
def rum(x,y,z): # rumore di valore economico
    i=np.floor(x);j=np.floor(y);k=np.floor(z);fx=x-i;fy=y-j;fz=z-k; fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz); s=0.0
    for a in range(2):
        for b in range(2):
            for c in range(2):
                q=np.sin((i+a)*127.1+(j+b)*311.7+(k+c)*74.7)*43758.5453; q-=np.floor(q)
                s+=q*(fx if a else 1-fx)*(fy if b else 1-fy)*(fz if c else 1-fz)
    return s
@njit(fastmath=True)
def risali(H,X,Y,Z,E,h,dt,SC,OX,OY,LZ):
    P,nx,ny,nz,_=H.shape; k=dt/h/SC; x=(X+OX)/h;y=(Y+OY)/h;z=(Z+LZ/2)/h
    for n in range(P-1,-1,-1):
        t=n*dt; Xn=x*h-OX;Yn=y*h-OY;Zn=z*h-LZ/2
        for e in range(E.shape[0]):
            if t<E[e,9] or t>E[e,10]: continue
            r=E[e,3]; a=(Xn-E[e,0])/r;b=(Yn-E[e,1])/r;c=(Zn-E[e,2])/r; q=a*a+b*b+c*c
            if q<1.0:
                # fogli e striature nascono qui: il flusso poi li stira in filamenti
                m=rum(a*3.1+e*7,b*3.1+t*3.2,c*3.1); g=rum(a*9+t*5,b*9+e*3,c*9+t*2)
                v=0.5+0.5*np.sin(STR*(m-0.5)+t*9)
                d=min(1.0,(1-q)*2.5)*(1-VUO+VUO*v)*(0.6+0.8*g)
                return d, E[e,8]+0.10*(m-0.5)
        i=np.floor(x);j=np.floor(y);l=np.floor(z);fx=x-i;fy=y-j;fz=z-l
        i0=int(i)%nx;j0=int(j)%ny;l0=int(l)%nz;i1=(i0+1)%nx;j1=(j0+1)%ny;l1=(l0+1)%nz; U=0.0;V=0.0;W=0.0
        for (ii,wx) in ((i0,1-fx),(i1,fx)):
            for (jj,wy) in ((j0,1-fy),(j1,fy)):
                w0=wx*wy*(1-fz);w1=wx*wy*fz
                U+=w0*H[n,ii,jj,l0,0]+w1*H[n,ii,jj,l1,0]; V+=w0*H[n,ii,jj,l0,1]+w1*H[n,ii,jj,l1,1]; W+=w0*H[n,ii,jj,l0,2]+w1*H[n,ii,jj,l1,2]
        x-=k*U;y-=k*V;z-=k*W
        if z<1 or z>nz-2: return 0.0,0.0
    return 0.0,0.0
@njit(parallel=True,fastmath=True)
def griglia(H,E,h,dt,SC,OX,OY,LZ,nx,ny,nz,ASP):
    D=np.zeros((ny,nx,nz),np.float32)
    for j in prange(ny):
        for i in range(nx):
            for l in range(nz): D[j,i,l]=risali(H,((i+.5)/nx-.5)*ASP*MAR+ASP/2,.5+ALZA-((j+.5)/ny-.5)*MAR,((l+.5)/nz-.5)*LZ,E,h,dt,SC,OX,OY,LZ)[0]
    return D
@njit(fastmath=True,inline='always')
def tri(D,j,i,l):
    ny,nx,nz=D.shape
    if j<0 or i<0 or l<0 or j>=ny-1 or i>=nx-1 or l>=nz-1: return 0.0
    a=int(j);b=int(i);c=int(l);fa=j-a;fb=i-b;fc=l-c
    return ((D[a,b,c]*(1-fc)+D[a,b,c+1]*fc)*(1-fb)+(D[a,b+1,c]*(1-fc)+D[a,b+1,c+1]*fc)*fb)*(1-fa)+((D[a+1,b,c]*(1-fc)+D[a+1,b,c+1]*fc)*(1-fb)+(D[a+1,b+1,c]*(1-fc)+D[a+1,b+1,c+1]*fc)*fb)*fa
@njit(parallel=True,fastmath=True)
def ombre(D,lx,ly,lz,p,quanti): # colonna di inchiostro verso la luce
    ny,nx,nz=D.shape; O=np.zeros_like(D)
    for j in prange(ny):
        for i in range(nx):
            for l in range(nz):
                s=0.0; q=1.0; a=1.2
                for n in range(quanti):
                    s+=tri(D,j-ly*a,i+lx*a,l+lz*a)*q; a+=q; q*=1.045
                    if s>90: break
                O[j,i,l]=s*p
    return O
@njit(parallel=True,fastmath=True)
def scatta(H,E,h,dt,SC,OX,OY,LZ,W,A,Z,D,O,ASP,sig):
    L=np.zeros((A,W),np.float32);T=np.ones((A,W),np.float32);C=np.zeros((A,W),np.float32);Pr=np.zeros((A,W),np.float32)
    ny,nx,nz=D.shape; dz=LZ/Z
    for r in prange(A):
        for c in range(W):
            t=1.0;lu=0.0;co=0.0;pr=0.0; gi=(c+.5)/W*nx-.5; gj=(r+.5)/A*ny-.5; off=((r*0.7548777+c*0.5698403)%1.0)
            for n in range(Z):
                zz=1-(n+off)/Z; gl=zz*nz-.5
                a0=max(0,min(ny-1,int(gj+.5)));b0=max(0,min(nx-1,int(gi+.5)));c0=max(0,min(nz-1,int(gl+.5)))
                pien=0.0
                for (p,q,s) in ((0,0,0),(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)):
                    pien=max(pien,D[max(0,min(ny-1,a0+p)),max(0,min(nx-1,b0+q)),max(0,min(nz-1,c0+s))])
                if pien<0.01: continue
                d,hu=risali(H,((c+.5)/W-.5)*ASP*MAR+ASP/2,.5+ALZA-((r+.5)/A-.5)*MAR,(zz-.5)*LZ,E,h,dt,SC,OX,OY,LZ)
                if d<=0.004: continue
                al=1-np.exp(-sig*d*dz); tau=tri(O,gj,gi,gl)*sig
                li=0.70*np.exp(-tau)+0.22*np.exp(-tau*0.22)+0.08*np.exp(-tau*0.05)
                lu+=t*al*li; co+=t*al*hu; pr+=t*al*zz; t*=1-al
                if t<0.012: break
            L[r,c]=lu;T[r,c]=t;C[r,c]=co;Pr[r,c]=pr
    return L,T,C,Pr
t0=time.time(); W=int(ALT*ASP); gy=min(300,int(ALT*.6));gx=int(gy*ASP);gz=int(gy*LZ/MAR)
D=griglia(H,E,h,dt,SC,OX,OY,LZ,gx,gy,gz,ASP); print('griglia',D.shape,round(time.time()-t0,1),flush=True)
q=np.array([-.50,.70,.55]);q/=np.linalg.norm(q)
O=ombre(D,q[0],q[1],q[2],LZ/gz,46); print('ombre',round(time.time()-t0,1),flush=True)
L,T,C,Pr=scatta(H,E,h,dt,SC,OX,OY,LZ,W,ALT,min(180,int(ALT*.6)),D,O,ASP,SIG); print('scatto',round(time.time()-t0,1),flush=True)
m=int(ALT*(1-1/MAR)/2);k=int(W*(1-1/MAR)/2);L,T,C,Pr=(a[m:-m,k:-k] for a in (L,T,C,Pr))
np.savez(NOME+f'_{ALT}.npz',L=L,T=T,C=C,P=Pr)

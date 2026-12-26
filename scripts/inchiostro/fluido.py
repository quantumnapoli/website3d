# Inchiostro in acqua, tutto calcolato: nessuna foto, nessun servizio a pagamento. Usato da sites/colatura.
# Serve: pip install numba scipy pillow. Si lavora in una cartella di appoggio, fuori dalla repo (la storia pesa circa 1 GB).
#   python3 fluido.py 136 138 g          simulazione: celle in altezza, passi, nome            (30 secondi)
#   python3 scatta.py g 210 108 190      anteprima del passo 108, densità 190                  (30 secondi)
#   python3 scatta.py g 1240 108 190     scatto grande                                         (7-10 minuti)
#   python3 cuoci.py g_1240.npz 1 ../media 108 0 1.3 82   luce-1, tinta-1, moto-1 (108: stesso passo; 0/1: specchiata; esposizione; qualità)
# Le regolazioni (turbolenza RUM, velocità VEL, spinta GAL, viscosità VIS) si cambiano da variabile d'ambiente.
# Questo file fa la simulazione: salva la storia delle velocità.
import numpy as np, scipy.fft as sf, sys, time
from numba import njit, prange
G=int(sys.argv[1]) if len(sys.argv)>1 else 112           # celle in altezza
PASSI=int(sys.argv[2]) if len(sys.argv)>2 else 150
NOME=sys.argv[3] if len(sys.argv)>3 else 'v'
LX,LY,LZ=1.90,1.50,0.54; OX,OY=0.273,0.25   # dominio; il quadro (1.354 x 1) comincia a OX,OY
h=LY/G; NX,NY,NZ=(int(round(l/h)) for l in (LX,LY,LZ)); NX+=NX%2;NY+=NY%2;NZ+=NZ%2
dt=0.0135
import os
RUM=float(os.environ.get('RUM','.5'));VEL=float(os.environ.get('VEL','.52'));GAL=float(os.environ.get('GAL','.035'));VIS=float(os.environ.get('VIS','.35'));CON=float(os.environ.get('CON','0'))
from getti import GETTI
E=np.array(GETTI,np.float32); E[:,7]*=VEL
@njit(parallel=True,fastmath=True,cache=True)
def adv(f,u,v,w,k):
    nx,ny,nz=f.shape; o=np.empty_like(f)
    for i in prange(nx):
        for j in range(ny):
            for l in range(nz):
                x=i-k*u[i,j,l]; y=j-k*v[i,j,l]; z=l-k*w[i,j,l]
                a=np.floor(x);b=np.floor(y);c=np.floor(z); fx=x-a;fy=y-b;fz=z-c
                i0=int(a)%nx;j0=int(b)%ny;l0=int(c)%nz; i1=(i0+1)%nx;j1=(j0+1)%ny;l1=(l0+1)%nz
                o[i,j,l]=((f[i0,j0,l0]*(1-fz)+f[i0,j0,l1]*fz)*(1-fy)+(f[i0,j1,l0]*(1-fz)+f[i0,j1,l1]*fz)*fy)*(1-fx)+((f[i1,j0,l0]*(1-fz)+f[i1,j0,l1]*fz)*(1-fy)+(f[i1,j1,l0]*(1-fz)+f[i1,j1,l1]*fz)*fy)*fx
    return o
@njit(parallel=True,fastmath=True,cache=True)
def corr(f,a,b): # MacCormack con limite locale
    nx,ny,nz=f.shape; o=np.empty_like(f)
    for i in prange(nx):
        for j in range(ny):
            for l in range(nz):
                e=0.5*(f[i,j,l]-b[i,j,l]); m=0.35*abs(a[i,j,l])+0.02
                o[i,j,l]=a[i,j,l]+min(m,max(-m,e))
    return o
def mc(f,u,v,w,k):
    a=adv(f,u,v,w,k); b=adv(a,u,v,w,-k); return corr(f,a,b)
@njit(parallel=True,fastmath=True,cache=True)
def getti(u,v,w,d,E,t,h,OX,OY,LZ,RUM):
    nx,ny,nz=u.shape
    for i in prange(nx):
        for j in range(ny):
            for l in range(nz):
                X=i*h-OX;Y=j*h-OY;Z=l*h-LZ/2
                for e in range(E.shape[0]):
                    x0,y0,z0,r,dx,dy,dz,vel,hue,t0,t1=E[e]
                    if t<t0 or t>t1: continue
                    q=((X-x0)**2+(Y-y0)**2+(Z-z0)**2)/(r*r)
                    if q<1.0:
                        s=1-q*q*q
                        n=np.sin(X*61+t*9+e*1.7)*np.sin(Y*57-t*7+e)*np.sin(Z*66+t*8+2*e)
                        n2=np.sin(X*27-t*5+e*2.7)*np.sin(Y*31+t*4+e*.3)*np.sin(Z*29-t*6+e)
                        f=vel*(1+RUM*(n+n2))
                        u[i,j,l]+=s*0.6*(dx*f+RUM*.6*vel*np.sin(Y*43+t*11+e)-u[i,j,l]); v[i,j,l]+=s*0.6*(dy*f+RUM*.6*vel*np.sin(Z*47+t*9)-v[i,j,l]); w[i,j,l]+=s*0.6*(dz*f+RUM*.6*vel*np.sin(X*45-t*10+e)-w[i,j,l])
                        d[i,j,l]=max(d[i,j,l],s)
kx=np.fft.fftfreq(NX)[:,None,None].astype(np.float32);ky=np.fft.fftfreq(NY)[None,:,None].astype(np.float32);kz=np.fft.rfftfreq(NZ)[None,None,:].astype(np.float32)
s2=np.sin(2*np.pi*kx)**2+np.sin(2*np.pi*ky)**2+np.sin(2*np.pi*kz)**2; s2=np.where(s2<1e-6,1,s2).astype(np.float32)
sx,sy,sz=(np.sin(2*np.pi*k).astype(np.float32) for k in (kx,ky,kz)); spegni=np.exp(-((np.abs(kx)/.46)**12+(np.abs(ky)/.46)**12+(np.abs(kz)/.46)**12)).astype(np.float32)*np.exp(-VIS*(kx**2+ky**2+kz**2)).astype(np.float32)
def proj(u,v,w):
    U,V,W=(sf.rfftn(a,workers=4) for a in (u,v,w)); D=(sx*U+sy*V+sz*W)/s2
    return [sf.irfftn((a-s*D)*spegni,s=u.shape,workers=4).astype(np.float32) for a,s in ((U,sx),(V,sy),(W,sz))]
@njit(parallel=True,fastmath=True,cache=True)
def forze(u,v,w,d,eps,g):
    nx,ny,nz=u.shape; ox=np.empty_like(u);oy=np.empty_like(u);oz=np.empty_like(u);m=np.empty_like(u)
    for i in prange(nx):
        a,b=(i-1)%nx,(i+1)%nx
        for j in range(ny):
            c,e=(j-1)%ny,(j+1)%ny
            for l in range(nz):
                f,k=(l-1)%nz,(l+1)%nz
                X=(w[i,e,l]-w[i,c,l]-v[i,j,k]+v[i,j,f])*.5; Y=(u[i,j,k]-u[i,j,f]-w[b,j,l]+w[a,j,l])*.5; Z=(v[b,j,l]-v[a,j,l]-u[i,e,l]+u[i,c,l])*.5
                ox[i,j,l]=X;oy[i,j,l]=Y;oz[i,j,l]=Z;m[i,j,l]=np.sqrt(X*X+Y*Y+Z*Z)
    U=u.copy();V=v.copy();W=w.copy()
    for i in prange(nx):
        a,b=(i-1)%nx,(i+1)%nx
        for j in range(ny):
            c,e=(j-1)%ny,(j+1)%ny
            for l in range(nz):
                f,k=(l-1)%nz,(l+1)%nz
                gx=m[b,j,l]-m[a,j,l];gy=m[i,e,l]-m[i,c,l];gz=m[i,j,k]-m[i,j,f]; q=1/np.sqrt(gx*gx+gy*gy+gz*gz+1e-6); gx*=q;gy*=q;gz*=q
                U[i,j,l]+=eps*(gy*oz[i,j,l]-gz*oy[i,j,l]); V[i,j,l]+=eps*(gz*ox[i,j,l]-gx*oz[i,j,l])+g*d[i,j,l]; W[i,j,l]+=eps*(gx*oy[i,j,l]-gy*ox[i,j,l])
    return U,V,W
u,v,w,d=(np.zeros((NX,NY,NZ),np.float32) for _ in range(4))
SC=32767/4.0
H=np.lib.format.open_memmap(NOME+'.npy','w+',np.int16,(PASSI,NX,NY,NZ,3)); t0=time.time()
for n in range(PASSI):
    t=n*dt; getti(u,v,w,d,E,t,h,OX,OY,LZ,RUM); u,v,w=forze(u,v,w,d,CON,GAL); u,v,w=proj(u,v,w)
    for c,a in enumerate((u,v,w)): H[n,...,c]=np.clip(a*SC,-32767,32767)
    k=dt/h; u2,v2,w2=(mc(a,u,v,w,k)*0.9985 for a in (u,v,w)); d=mc(d,u,v,w,k); d=np.clip(d,0,1)*0.999; u,v,w=u2,v2,w2
    if n%30==0: print(n,round(time.time()-t0,1),'vmax',round(float(np.sqrt(u*u+v*v+w*w).max()),2),'pieno',round(float((d>.2).mean()),3),flush=True)
np.savez(NOME+'_info.npz',forma=(NX,NY,NZ),h=h,dt=dt,passi=PASSI,sc=SC,O=(OX,OY,LZ),d=d.astype(np.float16))
print('fine',NX,NY,NZ,round(time.time()-t0,1))

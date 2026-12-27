# contorno della montatura: due superellissi inclinate fuse con un minimo morbido
import numpy as np, json
import contourpy
CX,A,B_,E,INC=1.50,1.16,.98,2.7,np.radians(7)
def sd(x,y,g):
    m=np.sign(x);m[m==0]=1;u=x*m-CX;v=y-.02;c,s=np.cos(INC),np.sin(INC);p=u*c+v*s;q=-u*s+v*c
    # leggera goccia: piu' larga in alto
    q2=q;p2=p/(1+.07*q/B_)
    r=(np.abs(p2/(A+g))**E+np.abs(q2/(B_+g))**E)**(1/E);return (r-1)*(min(A,B_)+g)
x=np.linspace(-3.6,3.6,1441);y=np.linspace(-2,2,801);X,Y=np.meshgrid(x,y)
o=sd(X,Y,.33)
ponte=np.hypot(X,(Y-.36)*1.5)-.42           # ponte sul naso
k=.32;h=np.clip(.5+.5*(ponte-o)/k,0,1);o=ponte*(1-h)+o*h-k*h*(1-h)
def cont(F):
    out=[]
    for l in contourpy.contour_generator(x,y,F).lines(0):
        d=np.r_[0,np.cumsum(np.hypot(*np.diff(l,axis=0).T))];n=360;t=np.linspace(0,d[-1],n,endpoint=False);q=np.c_[np.interp(t,d,l[:,0]),np.interp(t,d,l[:,1])]
        for _ in range(6):q=.25*np.roll(q,1,0)+.5*q+.25*np.roll(q,-1,0)
        out.append(q.round(5).tolist())
    return sorted(out,key=len)
est=max(cont(o),key=lambda q:np.ptp(np.array(q)[:,0]));L=[q for q in cont(np.where(np.abs(X)<.05,1,sd(X,Y,0)))]
print(len(L),np.ptp(np.array(est),0));json.dump({'est':est,'lenti':L},open('/tmp/claude-0/s/628897985262/scratchpad/v12/contorno.json','w'))

import numpy as np,sys
from PIL import Image
from scipy import ndimage as nd
B='/tmp/claude-0/s/628897985262/scratchpad/v6/rossacampagna'
def taglia(f,nome,scala=1,minarea=4000,soglia=14,ombra=True):
    im=Image.open(f).convert('RGB')
    if scala!=1: im=im.resize((int(im.width*scala),int(im.height*scala)),Image.LANCZOS)
    a=np.asarray(im).astype('f4'); mn=a.min(2); mx=a.max(2); sat=mx-mn
    # alfa: quanto il pixel si stacca dal bianco; i grigi neutri (ombre, riflessi del piano) non contano
    d=255-mn
    al=np.maximum(np.clip((sat-soglia)/70,0,1),np.clip((255-mx-60)/60,0,1))
    duro=nd.binary_fill_holes(nd.binary_closing(al>.5,iterations=3)); dentro=nd.binary_erosion(duro,iterations=3)
    al=np.where(dentro,1,al)
    if nome=='spl': al[2498:]=0; al[~nd.binary_dilation(duro,iterations=4)]=0
    if nome!='pom':
        bi=nd.binary_opening((mn>228)&(sat<16),iterations=2); l2,n2=nd.label(bi); a2=nd.sum(bi,l2,range(1,n2+1)); g=np.isin(l2,[i+1 for i in range(n2) if a2[i]>350]); al[nd.binary_dilation(g,iterations=4)&(sat<40)&(mn>170)]=0
    lb,n=nd.label(al>.2); ob=nd.find_objects(lb); ar=nd.sum(al>.2,lb,range(1,n+1)); out=[]
    # colore senza bianco ai bordi
    A=al[...,None]; c=np.clip((a-255*(1-A))/np.maximum(A,.06),0,255); c=np.where(A>.98,a,c); ro=c[...,0]>c[...,1]*1.35; c[...,2]=np.where(ro,np.minimum(c[...,2],c[...,1]*.8+c[...,0]*.02),c[...,2])
    for i in np.argsort(-ar):
        if ar[i]<minarea: break
        s=ob[i]; y0,y1,x0,x1=max(0,s[0].start-6),s[0].stop+6,max(0,s[1].start-6),s[1].stop+6
        m=al[y0:y1,x0:x1]*(nd.binary_dilation(lb[y0:y1,x0:x1]==i+1,iterations=3)); o=np.dstack([c[y0:y1,x0:x1],m*255]).clip(0,255).astype('u1')
        k=len(out); Image.fromarray(o,'RGBA').save(f'{B}/rit/{nome}{k}.png'); out.append((k,x0,y0,x1-x0,y1-y0))
    print(nome,out)
taglia(B+'/env-pom/f.jpg','pom',.6,4000,40); taglia(B+'/env-spl/f.jpg','spl',1,300); taglia(B+'/env-dat/f.jpg','dat',.5)

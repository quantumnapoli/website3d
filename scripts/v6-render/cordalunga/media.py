import cv2, numpy as np, json, os
from PIL import Image
W='/tmp/claude-0/s/628897985262/scratchpad/v6/cordalunga/'
co=json.load(open(W+'work/corde.json'))
a=cv2.imread(W+'work/f_rgb.png'); al=np.load(W+'work/f_al.npy')
o=cv2.imread(W+'dl/fronte/a.jpg')
# via le corde fra capotasto e ponticello: tono interpolato fra i bordi della corda + trama vera della striscia accanto
H=7
src=a.astype(np.float32); bassa=cv2.GaussianBlur(src,(0,0),7); hp=src-bassa
for k,f in co.items():
    xs=np.arange(1062,3846); yc=np.polyval(f,xs)
    up=np.stack([cv2.GaussianBlur(src[:,1062:3846],(9,3),0)[np.round(yc).astype(int)-H-2,xs-1062]]) [0]
    dn=cv2.GaussianBlur(src[:,1062:3846],(9,3),0)[np.round(yc).astype(int)+H+2,xs-1062]
    for d in range(-H,H+1):
        t=(d+H)/(2*H); y=np.round(yc).astype(int)+d
        lato=-(2*H+4) if d<0 else (2*H+4)      # trama dalla striscia sopra o sotto
        a[y,xs]=np.clip(up*(1-t)+dn*t+np.clip(hp[y+lato,xs],-14,14)*.9,0,255).astype(np.uint8)
X0,X1,Y0,Y1=100,5100,230,1900
def esporta(rgb,alpha,w,nome,q=82):
    h=round(rgb.shape[0]*w/rgb.shape[1]); 
    p=rgb.astype(np.float32)*(alpha[...,None]/255.); p=cv2.resize(p,(w,h),interpolation=cv2.INTER_AREA); l=cv2.resize(alpha,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)
    c=np.clip(p/np.maximum(l[...,None]/255.,1e-3),0,255).astype(np.uint8); c[l<1]=0
    im=Image.fromarray(np.dstack([c[...,::-1],l.astype(np.uint8)])); im.save(W+'media/'+nome,quality=q,method=6,alpha_quality=90); print(nome,im.size,os.path.getsize(W+'media/'+nome)//1024,'KB')
def ombra(alpha,w,nome,sf):
    h=round(alpha.shape[0]*w/alpha.shape[1]); pad=round(w*.08); l=cv2.resize(alpha,(w,h),interpolation=cv2.INTER_AREA); l=cv2.copyMakeBorder(l,pad,pad,pad,pad,cv2.BORDER_CONSTANT,value=0)
    l=cv2.GaussianBlur(l.astype(np.float32),(0,0),sf); z=np.zeros(l.shape+(4,),np.uint8); z[...,:3]=(20,14,40); z[...,3]=l
    Image.fromarray(z).save(W+'media/'+nome,quality=60,method=6,alpha_quality=60); print(nome,z.shape,os.path.getsize(W+'media/'+nome)//1024,'KB')
if __name__=='__main__':
    A=a[Y0:Y1,X0:X1]; L=al[Y0:Y1,X0:X1]
    esporta(A,L,4000,'violino.webp',86); esporta(A,L,2200,'violino-p.webp',84); ombra(L,700,'violino-ombra.webp',9)
    cv2.imwrite(W+'occhio/senza.jpg',a[600:1050,2500:4100])
    s=cv2.imread(W+'work/s_rgb.png'); sl=np.load(W+'work/s_al.npy')
    ys,xs=np.nonzero(sl>40); print('riccio bbox',xs.min(),xs.max(),ys.min(),ys.max()); y0,y1,x1=ys.min()-20,ys.max()+20,xs.max()+20
    esporta(s[y0:y1,0:x1],sl[y0:y1,0:x1],2600,'riccio.webp',86); esporta(s[y0:y1,0:x1],sl[y0:y1,0:x1],1500,'riccio-p.webp',84); ombra(sl[y0:y1,0:x1],500,'riccio-ombra.webp',9)
    r=cv2.imread(W+'work/r_rgb.png'); rl=np.load(W+'work/r_al.npy')
    r=cv2.rotate(r,cv2.ROTATE_90_COUNTERCLOCKWISE); rl=cv2.rotate(rl,cv2.ROTATE_90_COUNTERCLOCKWISE)
    # tono piu vicino al fronte
    lab=cv2.cvtColor(r,cv2.COLOR_BGR2LAB).astype(np.float32); L0=lab[...,0]/255; lab[...,0]=255*np.power(L0,.80); lab[...,1]=128+(lab[...,1]-128)*1.22; lab[...,2]=128+(lab[...,2]-128)*1.12
    r=cv2.cvtColor(np.clip(lab,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
    ys,xs=np.nonzero(rl>40); print('retro bbox',xs.min(),xs.max(),ys.min(),ys.max()); q=20; r=r[ys.min()-q:ys.max()+q,xs.min()-q:xs.max()+q]; rl=rl[ys.min()-q:ys.max()+q,xs.min()-q:xs.max()+q]
    esporta(r,rl,3000,'fondo.webp',84); esporta(r,rl,1700,'fondo-p.webp',82); ombra(rl,600,'fondo-ombra.webp',9)
    # versioni con le corde originali della foto
    a0=cv2.imread(W+'work/f_rgb.png'); A0=a0[Y0:Y1,X0:X1]
    esporta(A0,L,2400,'violino-corde.webp',84)
    v=cv2.rotate(A0,cv2.ROTATE_90_CLOCKWISE); lv=cv2.rotate(L,cv2.ROTATE_90_CLOCKWISE); esporta(v,lv,600,'violino-v.webp',84)
    v=cv2.rotate(r,cv2.ROTATE_90_CLOCKWISE); lv=cv2.rotate(rl,cv2.ROTATE_90_CLOCKWISE); esporta(v,lv,620,'fondo-v.webp',82)

# Nota: le tre ombre esportate qui sopra avevano pochi livelli di trasparenza (bande visibili).
# Le versioni pubblicate sono state sfumate di nuovo (gaussiana, sigma 5) e salvate in webp senza perdita.

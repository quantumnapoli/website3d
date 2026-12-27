import numpy as np,json,math
from PIL import Image
from scipy import ndimage as nd
D='/tmp/claude-0/s/628897985262/scratchpad/v6/terramossa/ritagli/';M='/home/user/website3d/sites/terramossa/media/';info={}
T=dict(lampone=560,celadon=560,senape=560,cobalto=560,sabbia=560,nuvola=560,muschio=560,rosso=1040,spirale=920,ambra=700,nero=700,moka=460)
for n,z in T.items():
  im=np.asarray(Image.open(D+n+'-src.png').convert('RGB'),np.float32);m=np.asarray(Image.open(D+n+'-m.png'),np.float32)/255
  lab,k=nd.label(m>.5);s=nd.sum(m>.5,lab,range(1,k+1));b=lab==1+int(np.argmax(s))
  if n in('rosso','ambra','nero','spirale','moka'):  # stacca eventuali vicini
    pass
  m=np.where(nd.binary_dilation(b,iterations=4),m,0)
  if n in('moka','spirale','rosso','ambra','nero'): m=np.maximum(m,nd.binary_fill_holes(m>.5) if n!='rosso' else 0)
  m=nd.grey_erosion(m,size=(5,5));m=np.clip((nd.gaussian_filter(m,1.5)-.3)/.6,0,1)
  solid=m>.97;idx=nd.distance_transform_edt(~solid,return_distances=False,return_indices=True);im=im[tuple(idx)]
  q=4;dt=nd.distance_transform_edt(np.pad(m[::q,::q]>.5,1));i=np.unravel_index(np.argmax(dt),dt.shape);cy,cx,r=(i[0]-1)*q,(i[1]-1)*q,dt.max()*q
  ys,xs=np.where(m>.5);dd=np.hypot(ys-cy,xs-cx);R=int(dd.max()+6);far=dd>r*1.25;ang=math.degrees(math.atan2((ys[far]-cy).mean(),(xs[far]-cx).mean())) if far.sum()>500 else 0
  o=np.zeros((2*R,2*R,4),np.float32);y0,x0=cy-R,cx-R
  a=(max(0,y0),max(0,x0));e=(min(im.shape[0],cy+R),min(im.shape[1],cx+R))
  o[a[0]-y0:e[0]-y0,a[1]-x0:e[1]-x0,:3]=im[a[0]:e[0],a[1]:e[1]];o[a[0]-y0:e[0]-y0,a[1]-x0:e[1]-x0,3]=m[a[0]:e[0],a[1]:e[1]]*255
  I=Image.fromarray(o.astype(np.uint8)).resize((z,z),Image.LANCZOS)
  A=np.asarray(I).astype(np.float32);
  if n in T and n in('lampone','celadon','senape','cobalto','sabbia','nuvola','muschio'):
    g=A[...,:3].mean(2,keepdims=True);A[...,:3]=np.clip((g+(A[...,:3]-g)*1.16-128)*1.06+134,0,255);I=Image.fromarray(A.astype(np.uint8))
  I.save(M+n+'.webp',quality=86,method=6);info[n]=dict(r=round(r/R,3),a=round(ang,1));print(n,R,info[n])
open(D+'pezzi.json','w').write(json.dumps(info))
W=Image.new('RGB',(6*300,2*300),(33,63,214))
for i,n in enumerate(T): t=Image.open(M+n+'.webp').resize((290,290));W.paste(t,((i%6)*300+5,(i//6)*300+5),t)
W.save(D+'foglio2.jpg',quality=92)

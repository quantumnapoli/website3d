from PIL import Image; import numpy as np; from scipy import ndimage as nd
im=Image.open('f3/sella.jpg').convert('RGB').resize((1473,2000),Image.LANCZOS); a=np.asarray(im).astype(float); l=a.min(2)
w=l>236; lab,n=nd.label(w); keep=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
o=nd.find_objects(lab)
for i,s in enumerate(o):
    m=(lab[s]==i+1).sum()
    if m>250 and s[0].start>520 and i+1 not in keep: keep.add(i+1); print(m,s)
bg=np.isin(lab,list(keep)); al=np.clip((250-l)/60,0,1); fg=~nd.binary_dilation(bg,iterations=3); al=np.where(fg,1,np.where(bg,0,al))
lab2,n2=nd.label(al>.3); s2=nd.sum(al>.3,lab2,range(1,n2+1)); al=np.where(lab2==1+int(np.argmax(s2)),al,0)
rgb=np.clip((a-(1-al[...,None])*255)/np.maximum(al[...,None],.05),0,255); I=Image.fromarray(np.dstack([rgb,al*255]).astype(np.uint8)); I=I.crop(I.getchannel('A').getbbox()); I.save('f3/sella.png')
b=Image.new('RGB',I.size,(242,96,46)); b.paste(I,(0,0),I); b.resize((560,720)).save('f3/p.jpg')
M='/home/user/website3d/sites/criniera/media/'; I.resize((1000,round(1000*I.height/I.width)),Image.LANCZOS).save(M+'sella.webp',quality=84,method=6)
b=Image.open('f1/bimba.png'); A=np.asarray(b).copy(); L,_=nd.label(A[...,3]>60); z=nd.sum(A[...,3]>60,L,range(1,L.max()+1)); m=nd.binary_dilation(L==1+int(np.argmax(z)),iterations=6); A[...,3]=np.where(m,A[...,3],0); b=Image.fromarray(A); b=b.crop(b.getchannel('A').getbbox()); print(b.size); b.resize((round(1250*b.width/b.height),1250),Image.LANCZOS).save(M+'bimba.webp',quality=82,method=6)
g=Image.open('f2/gruppo.jpg'); g.resize((2000,1333),Image.LANCZOS).save(M+'gruppo.webp',quality=74,method=6); g.crop((1750,0,3950,3481)).resize((860,1361),Image.LANCZOS).save(M+'gruppo-p.webp',quality=74,method=6)

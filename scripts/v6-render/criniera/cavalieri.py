from PIL import Image; import numpy as np; from scipy import ndimage as nd
M='/home/user/website3d/sites/criniera/media/'
for n in ('adulto','torna'):
    A=np.asarray(Image.open(f'f2/{n}.png')).copy(); a=np.clip((A[...,3]/255.-.08)/.84,0,1); L,c=nd.label(a>.3); z=nd.sum(a>.3,L,range(1,c+1)); m=nd.binary_dilation(L==1+int(np.argmax(z)),iterations=5); A[...,3]=a*m*255
    b=Image.fromarray(A); b=b.crop(b.getchannel('A').getbbox()); print(n,b.size); b=b.resize((round(1250*b.width/b.height),1250),Image.LANCZOS); b.save(M+n+'.webp',quality=82,method=6); print(b.size)
    p=Image.new('RGB',b.size,(255,255,255)); p.paste(b,(0,0),b); p.resize((b.width*7//12,729)).save(f'lo/{n}.jpg')

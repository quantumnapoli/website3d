# scontorna.py: dalle foto originali ai PNG con trasparenza (BiRefNet + filtro guidato sul bordo)
import sys,numpy as np,cv2,onnxruntime as ort
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
W='/tmp/claude-0/s/628897985262/scratchpad/v6/montezucchero/'
o=ort.SessionOptions(); o.intra_op_num_threads=3; o.enable_cpu_mem_arena=False; o.enable_mem_pattern=False
s=ort.InferenceSession('/tmp/claude-0/s/628897985262/scratchpad/v6/criniera/mod/biref.onnx',o,providers=['CPUExecutionProvider'])
def bi(im,z=1024):
    x=np.asarray(im.resize((z,z),Image.LANCZOS),np.float32)/255; x=(x-[.485,.456,.406])/[.229,.224,.225]
    y=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None].astype(np.float32)})[0].squeeze(); y=1/(1+np.exp(-y))
    return cv2.resize(y.astype(np.float32),im.size,interpolation=cv2.INTER_CUBIC).clip(0,1)
def guida(I,p,r,e):
    b=lambda a:cv2.boxFilter(a,-1,(r*2+1,)*2); g=I.mean(2); mg,mp=b(g),b(p); a=(b(g*p)-mg*mp)/(b(g*g)-mg*mg+e); q=mp-a*mg; return (b(a)*g+b(q)).clip(0,1)
J={'nozze3':('p1',None),'due':('p2',None),'pist':('p3',None),'sez':('p4',None),'cara':('p6',None),'frutti':('p7',None)}
def fai(n,im,H=2200):
    if im.height>H: im=im.resize((round(im.width*H/im.height),H),Image.LANCZOS)
    a=bi(im); I=np.asarray(im,np.float32)/255; g=guida(I,a,6,1e-4); a=np.where((a>.97)|(a<.03),a,g); a=((a-.06)/.88).clip(0,1)
    im=im.copy(); im.putalpha(Image.fromarray((a*255).astype(np.uint8))); im.save(f'{W}foto/{n}.png',compress_level=2); print(n,im.size,flush=True)
for n in (sys.argv[1:] or J):
    if n=='fette':
        im=Image.open(W+'dl/p5/s.jpg').convert('RGB'); w,h=im.size
        for i,(x,y) in enumerate([(0,0),(1,0),(0,1),(1,1),(0,2),(1,2)]):
            fai(f'f{i}',im.crop((x*w//2+(0 if x==0 else int(.02*w)),int(h*(y+.0)/3*.98),(x+1)*w//2+(0 if x else -int(.01*w)),int(h*((y+1)/3*.98-.01+(.03 if y==2 else 0))))),1500)
    else: fai(n,Image.open(f'{W}dl/{J[n][0]}/s.jpg').convert('RGB'))

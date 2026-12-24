# scontorna le prese (BiRefNet) dai fotogrammi 4K e dalla foto; ombra a parte
import sys, os, numpy as np, onnxruntime as ort
from PIL import Image
W='/tmp/claude-0/s/628897985262/scratchpad/v6/presasicura/'
o=ort.SessionOptions(); o.intra_op_num_threads=2; o.enable_cpu_mem_arena=False
s=ort.InferenceSession('/tmp/claude-0/s/628897985262/scratchpad/v6/criniera/mod/biref.onnx',o,providers=['CPUExecutionProvider'])
def ma(im):
    x=np.asarray(im.resize((1024,1024),Image.BILINEAR),np.float32)/255; x=(x-[.485,.456,.406])/[.229,.224,.225]
    y=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None].astype(np.float32)})[0].squeeze(); y=1/(1+np.exp(-y))
    return Image.fromarray((np.clip(y,0,1)*255).astype(np.uint8)).resize(im.size,Image.BICUBIC)
K=3.84
V={'rossa':('2.9',635,358,840,527),'arco-blu':('8.7',572,175,697,295),'verde':('15.3',833,283,947,387),'verde2':('8.7',443,325,527,410),'giallo':('15.3',472,86,602,140),
'blu2':('15.3',472,135,552,218),'blu3':('15.3',148,135,238,227),'rosso2':('8.7',635,374,730,421),'arancio':('2.9',26,6,80,114),'verde3':('0.1',508,158,565,222)}
F={'f-rosso':(60,100,95,133),'f-giallo':(205,123,243,174),'f-panna':(312,148,343,190),'f-blu':(433,85,472,134),'f-rosso2':(149,224,192,276),'f-verde':(396,218,432,273),'f-viola':(267,498,314,560),'f-prugna':(168,565,221,630),'f-panna2':(29,620,76,653),'f-arancio':(292,627,354,671),'f-arancio2':(434,581,482,620)}
os.makedirs(W+'cut',exist_ok=True)
foto=Image.open(W+'f1/a.jpg').convert('RGB'); kf=3264/500
for n in (sys.argv[1:] or [*V,*F]):
    if os.path.exists(W+f"cut/{n}.png"): continue
    if n in V: t,a,b,c,d=V[n]; im=Image.open(W+f'k/{t}.jpg').convert('RGB'); k=K
    else: a,b,c,d=F[n]; im=foto; k=kf
    m=.22*max(c-a,d-b); q=tuple(int(v*k) for v in (max(0,a-m),max(0,b-m),c+m,d+m)); q=(q[0],q[1],min(q[2],im.width),min(q[3],im.height))
    r=im.crop(q); al=ma(r); r.putalpha(al); r.save(W+f'cut/{n}.png'); print(n,r.size,flush=True)

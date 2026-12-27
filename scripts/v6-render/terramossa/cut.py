import sys,numpy as np,cv2,onnxruntime as ort
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
D='/tmp/claude-0/s/628897985262/scratchpad/v6/terramossa/'
import os
o=ort.SessionOptions();o.enable_cpu_mem_arena=False;o.enable_mem_pattern=False;o.intra_op_num_threads=2
S=ort.InferenceSession(D+'../criniera/mod/biref.onnx',o,providers=['CPUExecutionProvider'])
def matte(im,z=1024):
    x=np.asarray(im.resize((z,z),Image.BILINEAR),np.float32)/255;x=(x-[.485,.456,.406])/[.229,.224,.225]
    y=S.run(None,{S.get_inputs()[0].name:x.transpose(2,0,1)[None].astype(np.float32)})[0].squeeze();y=1/(1+np.exp(-y))
    return np.asarray(Image.fromarray((y*255).astype(np.uint8)).resize(im.size,Image.BICUBIC),np.float32)/255
def job(src,k,items):
    for n,b in items.items():
        if os.path.exists(D+f'ritagli/{n}-m.png'): continue
        I=Image.open(D+src+'/a.jpg');c=I.crop([int(v*k) for v in b]).convert('RGB');I.close();del I;a=matte(c)
        c.save(D+f'ritagli/{n}-src.png');Image.fromarray((a*255).astype(np.uint8)).save(D+f'ritagli/{n}-m.png');print(n,c.size,a.mean(),flush=True)
k=3888/1050
job('tazze',k,dict(lampone=(265,285,605,560),celadon=(585,295,865,615),senape=(675,545,945,865),cobalto=(565,830,900,1100),sabbia=(310,870,630,1145),nuvola=(140,680,402,1020),muschio=(98,432,390,725)))
k=8192/1400
job('vasi',k,dict(bottiglia=(215,330,475,745),goccia=(820,470,995,775),torre=(1050,305,1170,725),cono=(560,535,780,760)))
k=7360/1400
job('piatti',k,dict(rosso=(195,225,740,775),spirale=(720,440,1180,895),ambra=(660,78,1010,425),nero=(1020,210,1365,545),moka=(605,745,790,925)))

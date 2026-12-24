# matte.py <modello> <img> <out.png> : prova di scontorno
import sys, time, numpy as np, onnxruntime as ort
from PIL import Image
def sess(m,t=3):
    o=ort.SessionOptions(); o.intra_op_num_threads=t; return ort.InferenceSession(m,o,providers=['CPUExecutionProvider'])
def biref(s,im,z=1024):
    x=np.asarray(im.resize((z,z),Image.BILINEAR),np.float32)/255; x=(x-[.485,.456,.406])/[.229,.224,.225]
    y=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None].astype(np.float32)})[0].squeeze(); y=1/(1+np.exp(-y)); 
    return Image.fromarray((np.clip(y,0,1)*255).astype(np.uint8)).resize(im.size,Image.BICUBIC)
if __name__=='__main__':
    s=sess(sys.argv[1]); im=Image.open(sys.argv[2]).convert('RGB'); t=time.time(); a=biref(s,im); print(time.time()-t)
    bg=Image.new('RGB',im.size,(238,96,46)); bg.paste(im,(0,0),a); bg.save(sys.argv[3])

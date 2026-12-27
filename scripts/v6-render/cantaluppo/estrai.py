import subprocess,numpy as np,os,sys
from PIL import Image
B='/tmp/claude-0/s/628897985262/scratchpad/v6/cantaluppo'; W,H=1216,1440; os.makedirs(B+'/fr',exist_ok=True)
p=subprocess.Popen(['ffmpeg','-v','error','-i',B+'/env-video/v.mov','-an','-vf',r"select='not(mod(n\,7))',crop=1824:2160:1056:0,scale=%d:%d:flags=lanczos"%(W,H),'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
k=0; x=np.linspace(0,1,W)[None,:,None]; ker=np.ones(41)/41
while True:
    b=p.stdout.read(W*H*3)
    if len(b)<W*H*3: break
    a=np.frombuffer(b,'u1').reshape(H,W,3).astype('f4')
    L=np.median(a[:,2:22],axis=1); R=np.median(a[:,-22:-2],axis=1)
    L=np.stack([np.convolve(np.pad(L[:,c],20,'edge'),ker,'valid') for c in range(3)],1); R=np.stack([np.convolve(np.pad(R[:,c],20,'edge'),ker,'valid') for c in range(3)],1)
    bg=L[:,None]*(1-x)+R[:,None]*x
    o=np.clip(a/bg*255*1.012,0,255).astype('u1'); Image.fromarray(o).save(f'{B}/fr/{k:03d}.png',compress_level=1); k+=1
print('N',k)

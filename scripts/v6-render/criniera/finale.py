# finale.py <clip> <cartella> <specchia 0|1> <inizio> <fine> <passo> : fotogrammi dalla ripresa, ritaglio attorno al cavallo, scontorno BiRefNet. Salta i file già fatti.
import sys,os,subprocess,numpy as np,onnxruntime as ort
sys.path.insert(0,'/tmp/claude-0/s/628897985262/scratchpad/v6/criniera/script')
from PIL import Image; from matte import biref
clip,out,sp,a,b,st=sys.argv[1],sys.argv[2],int(sys.argv[3]),*map(int,sys.argv[4:7]); box=eval(sys.argv[7]) if len(sys.argv)>7 else None
os.makedirs(out,exist_ok=True); fr=list(range(a,b,st)); tmp=out+'/src'; os.makedirs(tmp,exist_ok=True)
if not all(os.path.exists(f'{tmp}/{f:03d}.jpg') for f in fr):
    subprocess.run(['ffmpeg','-v','error','-i',clip,'-vf',f"select='between(n,{a},{b-1})*not(mod(n-{a},{st}))'",'-fps_mode','passthrough','-q:v','1','-start_number','0','-y',tmp+'/t%03d.jpg'],check=True)
    for i,f in enumerate(fr): os.rename(f'{tmp}/t{i:03d}.jpg',f'{tmp}/{f:03d}.jpg')
o=ort.SessionOptions(); o.intra_op_num_threads=3; o.enable_cpu_mem_arena=False; o.enable_mem_pattern=False; s=None
for f in fr:
    d=f'{out}/{f:03d}.png'
    if os.path.exists(d): continue
    s=s or ort.InferenceSession('mod/biref.onnx',o,providers=['CPUExecutionProvider'])
    im=Image.open(f'{tmp}/{f:03d}.jpg').convert('RGB'); x0,y0,x1,y1=box(f) if box else (0,0,*im.size); x0,y0=max(0,int(x0)),max(0,int(y0)); x1,y1=min(im.width,int(x1)),min(im.height,int(y1))
    c=im.crop((x0,y0,x1,y1)); m=biref(s,c); c.putalpha(m)
    F=Image.new('RGBA',im.size); F.paste(c,(x0,y0)); F=F.crop((x0,y0,x1,y1)); F=F.transpose(0) if sp else F; F.save(d+'.tmp','PNG',compress_level=1); os.rename(d+'.tmp',d); print(f,flush=True)

import sys; sys.path.insert(0,'/tmp/claude-0/s/628897985262/scratchpad/v6/criniera/script')
import onnxruntime as ort; from matte import biref; from PIL import Image
o=ort.SessionOptions(); o.intra_op_num_threads=3; o.enable_cpu_mem_arena=False; s=ort.InferenceSession('mod/biref.onnx',o,providers=['CPUExecutionProvider'])
im=Image.open('f2/gruppo.jpg').convert('RGB'); k=im.width/1400
for n,b in (('adulto',(630,105,940,870)),('torna',(1085,165,1355,860))):
    c=im.crop([int(v*k) for v in b]); c.putalpha(biref(s,c)); c.save(f'f2/{n}.png')

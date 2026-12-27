import subprocess,numpy as np,os,sys
from PIL import Image
B='/tmp/claude-0/s/628897985262/scratchpad/v6/rossacampagna'; S='/home/user/website3d/sites/rossacampagna/media'
PRO=len(sys.argv)>1
def riduci(W,H,crop): 
    p=subprocess.Popen(['ffmpeg','-v','error','-i',B+'/env-video/v.mov','-an','-vf',f'crop={crop},hqdn3d=3:2:4:3,scale={W}:{H}:flags=lanczos','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE); k=0
    while True:
        b=p.stdout.read(W*H*3)
        if len(b)<W*H*3: break
        yield k,np.frombuffer(b,'u1').reshape(H,W,3).astype('f4')/255; k+=1
bg={}
def colore(a):
    lin=a**2.2; r,g,b=lin[...,0],lin[...,1],lin[...,2]
    # il fondo (rosso scuro, g quasi zero) diventa rosso passata; i chiari restano chiari
    R=1-np.exp(-r*3.4); G=1-np.exp(-(g*2.6+r*.055)); Bc=1-np.exp(-(b*2.2+r*.018)); o=np.stack([R,G,Bc],-1).clip(0,1)**(1/2.2)
    return (o*255).astype('u1')
# indici: lento prima del tuffo, fitto nella corona
SEQ=sorted(set([round(x) for x in np.concatenate([np.linspace(24,104,18),np.linspace(107,168,28),np.linspace(173,262,16)])]))
if PRO:
    t=[]
    for k,a in riduci(720,405,'3392:1908:148:246'):
        if k in (60,90,112,120,135,150,170,200,262): t.append(colore(a))
    Image.fromarray(np.vstack([np.hstack(t[i:i+3]) for i in (0,3,6)])).save(B+'/film.jpg',quality=88)
else:
    for d,W,H,crop,q in (('g',1408,792,'3392:1908:148:246',80),('p',720,1152,'1192:1908:1248:246',74)):
        os.makedirs(f'{S}/{d}',exist_ok=True)
        for k,a in riduci(W,H,crop):
            if k in SEQ: Image.fromarray(colore(a)).save(f'{S}/{d}/{SEQ.index(k):02d}.webp',quality=q,method=5)
        print(d,len(SEQ),flush=True)

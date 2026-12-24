from PIL import Image
W="/tmp/claude-0/s/628897985262/scratchpad/v6/salidritto"
a=Image.open(W+"/porta/a.jpg").convert("RGB");a.thumbnail((800,1200))
b=Image.open(W+"/casa/a.jpg").convert("RGB");b.thumbnail((900,600))
c=Image.open(W+"/osp/a.jpg").convert("RGB");c.thumbnail((900,600))
o=Image.new("RGB",(1700,1220));o.paste(a,(0,0));o.paste(b,(800,0));o.paste(c,(800,605));o.save(W+"/shot/foto.jpg")
im=Image.open(W+"/porta/a.jpg").convert("RGB")
s=im.crop((900,850,2100,1500)); s.save(W+"/shot/p1.jpg")
s=im.crop((900,3500,2100,4000)); s.save(W+"/shot/p2.jpg")
b=Image.open(W+"/casa/a.jpg").convert("RGB").crop((2150,350,3500,1700)); b.save(W+"/shot/ball.jpg")
import numpy as np
n=np.asarray(im).astype(float).mean(2)
r=n[2500]; print([int(x) for x in r[930:1030:4]]); print([int(x) for x in r[1900:2000:4]]); print([int(x) for x in r[1430:1480:3]])
c=n[:,1200]; print([int(x) for x in c[1340:1420:4]]); print([int(x) for x in c[3660:3760:4]])

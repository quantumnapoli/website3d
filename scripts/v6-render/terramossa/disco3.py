import cv2,glob,numpy as np
from scipy.optimize import least_squares
fs=sorted(glob.glob('/tmp/claude-0/s/628897985262/scratchpad/v6/terramossa/disco/full/*.jpg'))[24:]
out=[]
for f in fs:
  g=cv2.GaussianBlur(cv2.cvtColor(cv2.imread(f),cv2.COLOR_BGR2GRAY),(9,9),0).astype(np.float32)
  best=out[-1] if out else (1069,515,488)
  for it in range(4):
    pts=[]
    for a in np.concatenate([np.linspace(-1.0,1.0,60),np.linspace(np.pi+.05,np.pi+.9,30)]):
      r=np.arange(best[2]-30,best[2]+30);x=best[0]+r*np.cos(a);y=best[1]+r*np.sin(a)
      ok=(x>6)&(x<g.shape[1]-6)&(y>6)&(y<g.shape[0]-6)
      if ok.sum()<55: continue
      p=g[y.astype(int),x.astype(int)];d=np.abs(p[8:]-p[:-8]);k=int(np.argmax(d))
      if d[k]>9: pts.append((x[k+4],y[k+4]))
    pts=np.array(pts)
    s=least_squares(lambda v:np.hypot(pts[:,0]-v[0],pts[:,1]-v[1])-v[2],best,loss='soft_l1',f_scale=3);best=tuple(s.x)
  out.append(best)
o=np.array(out);print(o[::9].round(1))
t=np.arange(len(o));sm=np.stack([np.polyval(np.polyfit(t,o[:,k],5 if k<2 else 0),t) for k in range(3)],1)
print(np.abs(o-sm).max(0));np.save('/tmp/claude-0/s/628897985262/scratchpad/v6/terramossa/disco/c.npy',sm)
from PIL import Image
W=Image.new('RGB',(4*420,420))
for j,i in enumerate([0,40,80,len(fs)-1]):
  im=Image.open(fs[i]);x,y,r=sm[i];R=505;W.paste(im.crop((int(x-R),int(y-R),int(x+R),int(y+R))).resize((420,420)),(j*420,0))
W.save('/tmp/claude-0/s/628897985262/scratchpad/v6/terramossa/disco/v.jpg')

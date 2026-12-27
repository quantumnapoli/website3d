# «O» ferma: calda (apertura senza video, pulsante, movimento ridotto) e fredda (piede)
import cv2,numpy as np,sys
W,S=sys.argv[1:3]; im=cv2.imread(W+'/sq/130.png').astype(np.float32)/255; c=im[...,::-1]; n=1080
yy,xx=np.mgrid[0:n,0:n]; r=np.hypot(xx-539.5,yy-539.5)/528; a=np.clip((1-r)*528/2.2,0,1); st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rs=np.clip(c[...,0]-np.maximum(c[...,1],c[...,2])*1.05,0,1)[...,None]; bi=st(.55,.92,c.min(2))[...,None]; R=r[...,None]
h=c**np.array([.64,.70,.82])+np.array([.26,.075,0])*rs*(1.05-.5*R)+np.array([.12,.05,0])*(1-st(.2,1,R)); h=h*(1-bi*.9)+np.array([1,.985,.95])*bi*.9
def out(f,x,s,q): o=np.dstack([np.clip(x,0,1)[...,::-1],a]); o=cv2.resize((o*255).astype(np.uint8),(s,s),interpolation=cv2.INTER_AREA); cv2.imwrite(f'{S}/media/{f}',o,[cv2.IMWRITE_WEBP_QUALITY,q])
out('o-calda.webp',h,1080,86); cv2.imwrite(S+'/media/bolla.jpg',im*255,[cv2.IMWRITE_JPEG_QUALITY,88])
l=(c@np.array([.35,.5,.15]))[...,None]; an=np.exp(-((R-.61)/.055)**2); sp=.16+.34*st(.6,1,R)+.42*an+.75*(1-l)**1.6; cuore=rs*st(.42,.30,R) if 0 else 0
f=np.array([.95,.965,.965])*np.exp(-np.array([2.6,.42,.55])*sp); f=f*(1-bi*.85)+bi*.85; out('o-fredda.webp',f,720,84)

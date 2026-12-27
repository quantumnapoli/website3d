import sys,numpy as np,cv2; from PIL import Image
W,S=sys.argv[1:3]
f=cv2.imread(f'{W}/f3/w.png').astype(np.float32); a=cv2.imread(f'{W}/f3/a0.png',0).astype(np.float32)/255
def P(p,s=1.6):
    m=np.zeros(a.shape,np.uint8); cv2.fillPoly(m,[(np.array(p,np.float32)*s).astype(int)],255,cv2.LINE_AA); return m.astype(np.float32)/255
inn=P([(196,608),(250,445),(335,325),(415,262),(545,165),(645,136),(755,115),(900,120),(985,133),(1206,208),(1206,240),(1056,734),(1000,715),(850,672),(812,788),(196,632)]); a=np.maximum(a,cv2.GaussianBlur(inn,(0,0),2)*(inn>0))
ring=P([(858,676),(960,712),(960,760),(930,830),(885,868),(840,850),(806,800),(822,797)]); bgc=np.array([112,103,92],np.float32)
L=f.mean(2); 
dd=np.abs(f-cv2.GaussianBlur(f,(0,0),1)).sum(2)*0+np.linalg.norm(f/np.maximum(L,1)[...,None]-np.array([1.08,1.0,.92]),axis=2)*200
gr=((L>30)&(L<118)&(dd<34)).astype(np.float32); gr=cv2.morphologyEx(gr,cv2.MORPH_OPEN,np.ones((7,7))); k=cv2.GaussianBlur(gr*ring,(0,0),1.3); a=a*(1-np.clip(k*1.2,0,1)); a=np.clip((a-.1)/.85,0,1)
im=Image.fromarray(np.dstack([f[...,::-1],a*255]).clip(0,255).astype(np.uint8)).crop((290,150,1970,1430)); im=im.resize((1600,round(1600*im.height/im.width)),Image.LANCZOS); im.save(f'{S}/media/campioni.webp',quality=84,method=6)
v=Image.new('RGB',im.size,'#8fd3c0'); v.paste(im,(0,0),im); v.save(f'{W}/shot/camp.jpg')
def cr(n,x,o,w=1020):
    i=Image.open(f'{W}/shot/{n}.png').convert('RGB').crop((x,0,x+w,1080)); y=np.asarray(i).astype(np.float32); m=y.mean(2,keepdims=True); y=m+(y-m)*1.18; y=255*np.power(np.clip(y/255,0,1),.86); Image.fromarray(y.clip(0,255).astype(np.uint8)).save(f'{S}/media/{o}.webp',quality=82,method=6)
cr('corsi',560,'corsi'); 
def tav(c,o,w,h):
    i=Image.open(f'{W}/shot/tavolo.png').convert('RGB').crop(c).resize((w,h),Image.LANCZOS); y=np.asarray(i).astype(np.float32); y=y+.5*(y-cv2.GaussianBlur(y,(0,0),1.6)); m=y.mean(2,keepdims=True); y=255*np.power(np.clip((m+(y-m)*1.2)/255,0,1),.84); Image.fromarray(y.clip(0,255).astype(np.uint8)).save(f'{S}/media/{o}.webp',quality=82,method=6)
tav((4,484,566,1079),'restauro',1020,1080); tav((1190,470,1790,1053),'tesi',1080,1050)
# anello pulito
i=Image.open(f'{S}/media/campioni.webp'); q=np.asarray(i).astype(np.float32).copy(); m=np.zeros(q.shape[:2],np.uint8)
cv2.fillPoly(m,[np.array([(1028,893),(1150,938),(1166,985),(1170,1050),(1140,1118),(1085,1170),(1040,1163),(985,1125),(938,1070),(966,1078),(1005,965)])],255,cv2.LINE_AA); m=cv2.GaussianBlur(m,(0,0),1.2)/255.
q[...,3]*=1-m; q[1115:1175,1080:1172,3]*=np.where(q[1115:1175,1080:1172,:3].std(2)<9,(q[1115:1175,1080:1172,:3].mean(2)>95),1)
Image.fromarray(q.astype(np.uint8)).save(f'{S}/media/campioni.webp',quality=86,method=6)
# chiusura: la foto raddrizzata, fascicoli orizzontali
Image.MAX_IMAGE_PIXELS=None
f=cv2.imread(f'{W}/f1/a.jpg'); c=(685*4,505*4); M=cv2.getRotationMatrix2D(c,-13.0,1); r=cv2.warpAffine(f,M,(6000,4000),flags=cv2.INTER_CUBIC)
x0,x1,y0,y1=300*4,1100*4,int(330*4),int(690*4); t=r[y0:y1,x0:x1]; cv2.imwrite(f'{W}/shot/coda.jpg',cv2.resize(t,(1600,720)))
Image.fromarray(cv2.resize(t,(2000,900),interpolation=cv2.INTER_AREA)[...,::-1]).save(f'{S}/media/coda.webp',quality=80,method=6)
Image.fromarray(cv2.resize(f[360*4:640*4,430*4:790*4],(1700,1322),interpolation=cv2.INTER_AREA)[...,::-1]).save(f'{S}/media/piega.webp',quality=80,method=6)

# trama continua della parete: fori veri (ritagliati dal fotogramma 8.7) su una griglia, macchie e segni di scarpa
import numpy as np, cv2
W='/tmp/claude-0/s/628897985262/scratchpad/v6/presasicura/'; S='/home/user/website3d/sites/presasicura/media/'
rs=np.random.RandomState(34); im=cv2.imread(W+'k/8.7.jpg').astype(np.float32)[560:1220,3000:3830]
im/=cv2.GaussianBlur(im,(0,0),90)
H,L=1080,1440
def rum(s,a):
    n=rs.randn(H,L); f=np.fft.fft2(n); y=np.fft.fftfreq(H)[:,None]*s; x=np.fft.fftfreq(L)[None]*s
    r=np.fft.ifft2(f*np.exp(-(x*x+y*y)*20)).real; return r/r.std()*a
t=1+rum(60,.010)+rum(14,.006)+rum(3,.004); t=np.repeat(t[:,:,None],3,2)
def incolla(p,cx,cy):
    h,w=p.shape[:2]; yy=(np.arange(h)+cy-h//2)%H; xx=(np.arange(w)+cx-w//2)%L
    d=np.hypot(*np.meshgrid(np.linspace(-1,1,w),np.linspace(-1,1,h))); m=np.clip((1-d)*4,0,1)[:,:,None]
    g=np.ix_(yy,xx); t[g]=t[g]*(1-m+m*np.minimum(p,1.02))
fori=[.7+.3*im[y-17:y+17,x-17:x+17] for y,x in ((38,256),(586,428))]
for r in range(6):
    for c in range(8): incolla(cv2.resize(fori[(r+c)%2],(22,22),interpolation=cv2.INTER_AREA),c*180+(90 if r%2 else 0)+45,r*180+90)
# puntini veri della parete sparsi
pt=[(162,486),(248*2,542),(202*2,560),(250,500),(98,196),(56,30)]
for _ in range(150):
    x,y=rs.randint(0,L),rs.randint(0,H); a=rs.rand(); s=rs.randint(1,3); cv2.circle(t,(x,y),s,(1-.35*a,)*3,-1,cv2.LINE_AA)
for _ in range(26):
    o=np.zeros((H,L),np.float32); x,y=rs.randint(120,L-120),rs.randint(120,H-120); an=rs.rand()*3.1; l=rs.randint(20,70)
    cv2.line(o,(x,y),(int(x+l*np.cos(an)),int(y+l*np.sin(an))),1,rs.randint(4,12)); o=cv2.GaussianBlur(o,(0,0),5); t*=1-(.06*o*(.6+.4*rs.rand(H,L)))[:,:,None]
t=np.clip(cv2.GaussianBlur(t.astype(np.float32),(0,0),.6)*np.array([240,239,237]),0,255)
cv2.imwrite(S+'muro.webp',t.astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,62])

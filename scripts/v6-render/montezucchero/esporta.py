exec(open('/tmp/claude-0/s/628897985262/scratchpad/v6/montezucchero/py/colori.py').read())
import json
# il cioccolato della torta a due piani è un po' violaceo: si riporta al bruno
_due=due
def due():
    a=_due(); return a
MIS={}
def bruno(a,m): o=a.copy(); o[...,:3]=a[...,:3]*(1-m[...,None])+a[...,:3]*np.array([1.0,.93,.80],np.float32)*m[...,None]; return o
def mac():
    im=np.asarray(Image.open(W+'dl/p8/s.jpg').convert('RGB'),np.float32)/255; im=cv2.resize(im,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); s=im.max(-1)-im.min(-1); m=(s>.13).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
    u=im.shape[1]/1000; R,G,B=im[...,0],im[...,1],im[...,2]; cor=(R-G>.25)&(B>.18); gia=(R-B>.4)&(G>.5)&(R>.8); ver=(G-R>-.02)&(G-B>.2); vio=(B-G>.02)&(R<.62); D={}
    for nome,(x0,y0,x1,y1,k) in dict(corallo=(50,75,280,320,cor),giallo=(690,645,905,875,gia),steso=(465,115,691,305,cor),verde=(685,55,930,305,ver),lime=(685,370,920,605,ver)).items():
        q=np.zeros_like(m); f=np.s_[int(y0*u):int(y1*u),int(x0*u):int(x1*u)]; q[f]=(m*k)[f]; q=cv2.morphologyEx(q,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(25,25))); q=cv2.morphologyEx(q,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(31,31))); n,l,st,_=cv2.connectedComponentsWithStats(q); q=(l==1+int(np.argmax(st[1:,4]))).astype(np.uint8); v=cv2.findContours(q,0,1)[0]; q=cv2.fillPoly(q*0,[cv2.convexHull(max(v,key=len))],1)*(cv2.GaussianBlur(im.max(-1)-im.min(-1),(0,0),2)>.22).astype(np.uint8)
        al=sfuma(cv2.erode(q,np.ones((5,5),np.uint8)),1.3); y,x=np.where(al>.02); D[nome]=np.dstack([im,al])[y.min():y.max()+1,x.min():x.max()+1]
    return D
M=mac()
for n,c in dict(corallo='#',giallo='',steso='',verde='',lime='').items(): salva(M[n],'pezzi/mac_'+n,w=420)
# fragola e mirtilli dalla torta a due piani, alla risoluzione dell'originale
P2=Image.open(W+'dl/p2/s.jpg').convert('RGB'); k=P2.width/1952
def ritaglia(im,k,pts,n,w,kb=(1,1,1),s=1.6):
    xs=[p[0] for p in pts]; ys=[p[1] for p in pts]; b=[int((min(xs)-6)*k),int((min(ys)-6)*k),int((max(xs)+6)*k),int((max(ys)+6)*k)]; a=np.asarray(im.crop(b),np.float32)/255*np.array(kb,np.float32); m=poli(a.shape[:2],[[(x*k-b[0],y*k-b[1]) for x,y in pts]],7); m=sfuma((m>.5).astype(np.float32),s); salva(np.dstack([a,m]),n,w=w)
cer=lambda x,y,r,ry=None:[(x+r*np.cos(t),y+(ry or r)*np.sin(t)) for t in np.linspace(0,6.283,60)]
ritaglia(P2,k,[(901,1236),(904,1212),(915,1180),(926,1158),(938,1135),(952,1119),(972,1110),(992,1109),(1008,1117),(1019,1131),(1034,1148),(1041,1166),(1041,1190),(1031,1214),(1022,1228),(1006,1237),(975,1239),(945,1241),(920,1245)],'pezzi/fragola',460,(1.03,1,.97))
ritaglia(P2,k,cer(794,1214.5,34.5,33.5),'pezzi/mirtillo',240); ritaglia(P2,k,cer(638,1183,32,32.5),'pezzi/mirtillo2',240)
P3=Image.open(W+'dl/p3/s.jpg').convert('RGB'); k3=2800/2200
R={'ciuffo1':[(736,452),(745,466),(760,480),(800,495),(832,515),(848,540),(847,575),(842,605),(820,618),(795,618),(775,630),(750,627),(728,632),(700,625),(678,628),(655,600),(640,585),(637,560),(646,530),(670,507),(700,487),(722,470),(731,455)],
'ciuffo2':[(1110,482),(1118,502),(1150,532),(1188,552),(1203,567),(1208,590),(1208,622),(1193,647),(1170,650),(1150,647),(1135,669),(1110,666),(1085,663),(1070,669),(1050,656),(1030,653),(1024,635),(1010,605),(1007,575),(1022,552),(1050,527),(1085,514),(1102,502)],
'ciuffo3':[(1325,470),(1336,490),(1365,507),(1393,527),(1410,552),(1417,580),(1412,603),(1393,626),(1370,628),(1350,634),(1320,633),(1295,630),(1270,630),(1250,613),(1222,600),(1216,580),(1217,550),(1232,527),(1262,507),(1300,492),(1316,486)],
'lampone1':[(872,512),(900,493),(930,494),(958,512),(978,541),(988,570),(990,608),(978,633),(940,646),(900,646),(867,638),(850,614),(845,585),(852,550)],
'lampone2':[(1414,560),(1418,512),(1437,483),(1470,458),(1510,448),(1543,458),(1558,490),(1566,540),(1563,588),(1548,616),(1510,623),(1465,620),(1432,606)]}
for n,p in R.items(): ritaglia(P3,k3,p,'pezzi/'+n,300 if 'c' in n else 240,(1.06,1.05,1.0))
# torta intera al pistacchio e la sua sezione
salva(bianco(pist(),[1.07,1.05,1.03]),'torte/pistacchio',w=1500); sz=bordo(bianco(apri('sez'),[.99,1.0,1.0])); salva(sz,'torte/sezione',w=1500,q=72)
for n,g in (('f0','ciliegia'),('f3','limone'),('f4','cacao')): salva(bordo(bianco(apri(n),[1.02,1.0,.95])),f'torte/{g}',w=1600,q=74)
f=frutti(); d=due()[149:1920,475:1410]; c=cara()[403:1820,528:2381]; n=nozze()[274:1782,455:1485]; Q=m_due(d); d=bruno(d,Q[0])
def tutte2():
    g=globals(); s=tutte.__globals__; 
for (nn,img) in ((x,y) for x,y in tutte()):
    if nn.startswith('due') and nn.endswith('fondente'): img=bruno(img,Q[0])
    salva(img,'torte/'+nn,w=1200 if nn[:3]!='noz' and nn[:3]!='due' else None,h=1450,q=84)
    if nn.startswith('due'):
        h=img.shape[0]; o=img.copy()
        def posa(m,cx,by,w,rot):
            z=Image.fromarray((M[m]*255).astype(np.uint8)).rotate(rot,3,expand=True); z=z.crop(z.getbbox()); z=z.resize((w,round(z.height*w/z.width)),3); z=np.asarray(z,np.float32)/255; H,L=z.shape[:2]; x0=int(cx-L/2); y0=int(by-H)
            e=ell(o.shape[:2],cx,by-6,L*.52,16)*.5; e=sfuma(e,8)*o[...,3]; o[...,:3]*=(1-e)[...,None]; z=z.copy(); z[...,:3]*=np.array([.97,.93,.90]); a=z[...,3:4]; o[y0:y0+H,x0:x0+L,:3]=o[y0:y0+H,x0:x0+L,:3]*(1-a)+z[...,:3]*a; o[y0:y0+H,x0:x0+L,3:4]=np.maximum(o[y0:y0+H,x0:x0+L,3:4],a)
        posa('corallo',212,1088,128,6); posa('lime',392,1112,122,-8); posa('giallo',690,1086,122,8); posa('steso',560,336,150,0); posa('giallo',300,336,112,-12)
        salva(o,'torte/'+nn.replace('due','duemac'),h=1450,q=84)

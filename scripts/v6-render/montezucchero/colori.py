exec(open('/tmp/claude-0/s/628897985262/scratchpad/v6/montezucchero/py/pezzi.py').read())
def m_frutti(a):
    q=1298/1200; P=[(225,90),(240,165),(280,200),(285,235),(330,240),(350,246),(355,262),(398,267),(405,317),(425,317),(434,264),(520,264),(540,274),(585,272),(590,290),(617,298),(645,287),(655,270),(690,280),(712,291),(739,299),(768,289),(775,264),(808,264),(812,285),(837,293),(862,283),(870,270),(890,275),(930,252),(960,257),(995,250),(1017,252),(1040,247),(1060,242),(1110,254),(1160,150),(1000,50),(580,-15),(400,-15)]
    f=poli(a.shape[:2],[[(x*q,y*q) for x,y in P]]); c,r,L,s,y=maschere_scura(a,0); corpo=np.where(y<790,((np.mgrid[:a.shape[0],:a.shape[1]][1]>256)&(np.mgrid[:a.shape[0],:a.shape[1]][1]<1166)).astype(np.float32),ell(a.shape[:2],712,790,456,178)); g=c*(1-f)*((y<700)|(corpo>0)|(r<2)); g*= (np.mgrid[:a.shape[0],:a.shape[1]][1]>180)
    g=np.where((y>985),0,g); centro=f*sm(L,.62,.75)*(1-sm(s,.1,.25))*((y>140)&(y<215)); return g,(1-c)*np.maximum(1-f,centro)*sfuma(corpo,1.5)
def m_due(a):
    q=935/740; T=[(140,250),(160,254),(195,251),(205,237),(230,257),(285,259),(290,264),(318,274),(345,264),(360,242),(420,257),(470,264),(478,252),(500,252),(520,232),(560,237),(567,200),(520,85),(400,28),(330,-6),(290,28),(168,82),(162,160),(148,200)]
    B=[(5,655),(15,740),(30,792),(60,827),(100,847),(140,852),(150,857),(210,860),(225,864),(250,874),(285,867),(300,860),(325,864),(338,870),(395,866),(440,852),(455,850),(490,854),(508,850),(580,847),(600,817),(625,832),(650,834),(680,822),(690,797),(720,797),(745,745),(745,680),(705,640),(680,655),(560,690),(380,700),(200,705),(100,672)]
    t=poli(a.shape[:2],[[(x*q,y*q) for x,y in T]]); b=poli(a.shape[:2],[[(x*q,y*q) for x,y in B]]); c,r,L,s,y=maschere_scura(a,0)
    z=(((r>0)|(c>.5))&(b>.3)).astype(np.uint8); z=cv2.morphologyEx(z,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(31,31))); inv=(z==0).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(inv); 
    for i in range(1,n):
        if st[i,4]<4000: z[l==i]=1
    X=np.mgrid[:a.shape[0],:a.shape[1]][1]; z[(L>.55)&(s<.125)&(X<860)&(X>255)&(y<925)]=0; z=cv2.morphologyEx(z,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats((z==0).astype(np.uint8))
    for i in range(1,n):
        if st[i,4]<60: z[l==i]=1
    z[(X>868)&(y>830)&(y<955)&(a[...,3]>.02)]=1
    # il cioccolato liscio sotto la frutta non è frutta
    f=np.maximum(t,sfuma(z,1.1)*b); return c*(1-f),(1-c)*(1-f)
def D(P,k,ox=966,oy=0): return [((x-ox)*k,(y-oy)*k) for x,y in P]
def m_cara(a):
    k=1.937; X=D([(1135,60),(1143,185),(1160,201),(1238,201),(1285,212),(1350,216),(1360,202),(1400,207),(1560,210),(1600,202),(1612,217),(1680,223),(1695,206),(1720,217),(1785,231),(1798,190),(1700,90),(1560,-10),(1290,-10)],k); F=D([(1740,640),(1745,615),(1760,590),(1755,520),(1780,505),(1782,460),(1930,440),(1930,680),(1780,662)],k)
    C=D([(960,100),(960,590),(985,630),(1010,655),(1060,682),(1130,694),(1220,706),(1300,706),(1400,702),(1500,695),(1600,682),(1700,660),(1742,645),(1760,560),(1800,440),(1830,100)],k)
    n=(1-poli(a.shape[:2],[X]))*(1-poli(a.shape[:2],[F])); c=a[...,:3]; d=c[...,0]-c[...,2]; g=sm(d,.16,.34); y=np.mgrid[:a.shape[0],:a.shape[1]][0]; return g*n,(1-g)*n*poli(a.shape[:2],[C])*np.where(y<440,sm(1-d,.0,.9),1)
def m_nozze(a):
    k=1.5765; F=D([(1340,1010),(1350,990),(1385,985),(1430,995),(1500,1010),(1515,1050),(1555,1055),(1605,1100),(1605,1215),(1560,1270),(1500,1275),(1500,1290),(1450,1335),(1430,1325),(1430,1280),(1390,1275),(1330,1250),(1300,1222),(1180,1220),(1175,1160),(1230,1155),(1280,1140),(1290,1105),(1330,1070),(1350,1060)],k,966,966)
    im=(a[...,:3].clip(0,1)*255).astype(np.uint8)[...,::-1].copy(); G=np.full(a.shape[:2],cv2.GC_BGD,np.uint8); p=poli(a.shape[:2],[F],.1); G[cv2.dilate((p>.5).astype(np.uint8),np.ones((25,25)))>0]=cv2.GC_PR_BGD; G[p>.5]=cv2.GC_PR_FGD; G[cv2.erode((p>.5).astype(np.uint8),np.ones((41,41)))>0]=cv2.GC_FGD
    cv2.grabCut(im,G,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK); f=((G==1)|(G==3)).astype(np.uint8); f=cv2.morphologyEx(f,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); return None,1-sfuma(f,1.2)
def tutte():
    f=frutti(); d=due()[149:1920,475:1410]; c=cara()[403:1820,528:2381]; n=nozze()[274:1782,455:1485]
    F,D2,C,N=m_frutti(f),m_due(d),m_cara(c),m_nozze(n)
    for cr in CREME:
        for col in ('fondente','caramello'):
            x=crema(f,F[1],cr); yield f'frutti_{cr}_{col}',(x if col=='fondente' else cola(x,F[0],CARAMELLO,.05,.50))
            x=crema(d,D2[1],cr); yield f'due_{cr}_{col}',(x if col=='fondente' else cola(x,D2[0],CARAMELLO,.07,.62))
            x=crema(c,C[1],cr); yield f'cara_{cr}_{col}',(x if col=='caramello' else cola(x,C[0],FONDENTE,.28,.95))
        yield f'nozze_{cr}',crema(n,N[1],cr)

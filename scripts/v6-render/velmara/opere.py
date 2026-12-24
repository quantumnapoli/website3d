# vetrina: una sola inquadratura lunga (ortografica) divisa in riquadri. uso: opere.py <lato px> <campioni> <cartella> <riquadri 0..3> [altezza px]
import sys,os; exec(open(os.path.dirname(os.path.abspath(__file__))+'/lib.py').read())
W,SPP,OUT,TI=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3],sys.argv[4]; H=int(W*.8); random.seed(3)
motore(W,H,SPP,False,10,.035); mondo('#7d6458','#fbf3ec',.55)
ARG='#ad7c66'
def argilla(n,h,b=.10):
    m,t,p=nodi(n); p.inputs['Roughness'].default_value=.8; p.inputs['Specular IOR Level'].default_value=.2; a=noise(t,1.1,7); r=N(t,'ShaderNodeValToRGB'); c=np.array(lin(h)); r.color_ramp.elements[0].color=(*(c[:3]*.90),1); r.color_ramp.elements[1].color=(*(c[:3]*1.06),1); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.7; t.links.new(a.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],p.inputs['Base Color']); g=noise(t,48,4); bb=N(t,'ShaderNodeBump'); bb.inputs['Strength'].default_value=b; bb.inputs['Distance'].default_value=.03; t.links.new(g.outputs[0],bb.inputs['Height']); t.links.new(bb.outputs[0],p.inputs['Normal']); return m
MF=argilla('fondo',ARG,.05); MB=argilla('blocco','#bd8c76',.16)
prof=[(-30,0),(6,0)]+[(6+4*math.sin(a),4-4*math.cos(a)) for a in np.linspace(0,pi/2,20)[1:]]+[(10,40)]; k=len(prof)
mesh('fondale',[(x,y,z) for x in (-50,70) for y,z in prof],[(i,i+1,k+i+1,k+i) for i in range(k-1)],MF,None,80)
def blocco(x,y,lx,ly,h): bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,h/2)); o=bpy.context.object; o.scale=(lx,ly,h); bpy.ops.object.transform_apply(scale=True); o.data.materials.append(MB); bevel(o,.05,4); return h
OR={k:oro(k,k) for k in METALLI}
def in_piedi(x,y,z,az,ri=RI,t=.155): e=vuoto('e'); e.location=(x,y,z+ri+t); e.rotation_euler=(0,0,R(az)); return e
PASSO=4.9
# 1 fidanzamento: solitario con zaffiro ovale, oro bianco
h=blocco(0,.3,3.0,2.4,.7); e=in_piedi(-.1,.1,h,28); gambo('g',OR['bianco'],e); castone('c',OR['bianco'],e,.42,ZP,1); g=brillante('p',gemma('g1','zaffiro',.42),e); g.scale=(.42,.42,.42); g.location.z=ZP; g.rotation_euler[2]=pi/8
# 2 fedi: due fedi intrecciate, una appoggiata all'altra
h=blocco(PASSO-.1,.2,3.3,2.6,.38)
f=gambo('f1',OR['giallo'],None,.42,.42,.13,.13,220,.93); f.location=(PASSO-.45,.1,h+1.06); f.rotation_euler=(0,0,R(24))
f=gambo('f2',OR['bianco'],None,.34,.34,.12,.12,220,.80); f.rotation_euler=(R(90),0,0); f.location=(PASSO+.86,-.52,h+.17); 
# 3 veretta: giro completo di brillanti, in piedi, oro rosa
h=blocco(PASSO*2,.35,2.6,2.3,1.05); e=in_piedi(PASSO*2,.1,h,34,.90,.20); gambo('v',OR['rosa'],e,.25,.25,.105,.105,220,.90); gm=gemma('gp','diamante',.13); gm.node_tree.nodes['Principled BSDF'].inputs['Transmission Dispersion Scale'].default_value=.25; n=25
proto=brillante('pp',gm,None); proto.hide_render=True
for i in range(n):
    a=2*pi*i/n; o=link(proto.data,'pp',None,e); o.scale=(.125,)*3; o.location=(1.065*math.sin(a),0,1.065*math.cos(a)); o.rotation_euler=(0,a,0)
    for s in (1,-1): b=a+pi/n; q=(1.0*math.sin(b),s*.085,1.0*math.cos(b)); q2=(1.095*math.sin(b),s*.085,1.095*math.cos(b)); tubo('gr',curva([q,((q[0]+q2[0])/2,q[1],(q[2]+q2[2])/2),q2],8),[.026]*7+[.021,.008],OR['rosa'],e,12)
# 4 rimessa a modello: l'anello nuovo con lo smeraldo, accanto alla vecchia pietra… montato basso in oro giallo
h=blocco(PASSO*3,.2,3.2,2.5,.55); e=in_piedi(PASSO*3-.15,.1,h,-30); gambo('r',OR['giallo'],e,.32,.30); TE=vuoto('t',e); TE.rotation_euler[2]=pi/2
sm=smeraldo('sm',gemma('gs','smeraldo',.42),TE); sm.scale=(.38,)*3; zz=RI+.15+.27; sm.location.z=zz
for a in (1,-1):
    for b in (1,-1):
        c=curva([(a*.16,b*.08,RI+.10),(a*.33,b*.20,zz-.12),(a*.435,b*.305,zz-.01),(a*.43,b*.30,zz+.06),(a*.36,b*.25,zz+.115)],30); r=[.036]*31
        for i in range(4): r[30-i]=.036*math.sqrt(max(.02,1-((3-i)/3.4)**2))
        tubo('gr',c,r,OR['giallo'],TE,18)
def cornice(lx,ly,z,s): 
    c=.10; P=[(lx-c,-ly),(lx,-ly+c),(lx,ly-c),(lx-c,ly),(-lx+c,ly),(-lx,ly-c),(-lx,-ly+c),(-lx+c,-ly)]; P=[(x,y,z) for x,y in P]; P.append(P[0]); tubo('co',P,[s]*9,OR['giallo'],TE,14,1,False)
cornice(.36,.235,zz-.13,.032)
for x in (-1.5,PASSO*1.5,PASSO*3.4): pannello('sx',(x-5,-5,6),(x,0,.8),4,7,420,(1,.97,.93))
for x in (0,PASSO,PASSO*2,PASSO*3): pannello('st',(x+2.6,-6,4.5),(x,0,1),.6,5,95,(.97,.98,1)); pannello('p',(x-.7,-6,9),(x,0,2),.45,.45,90); pannello('p',(x+1.6,-3,9),(x,0,2),.45,.45,70)
pannello('top',(PASSO*1.5,0,10),(PASSO*1.5,0,0),22,3,700); pannello('ctr',(PASSO*1.5,5,7),(PASSO*1.5,0,1),22,1.2,260,(1,.93,.85))
co=camera(100); co.data.type='ORTHO'; co.data.ortho_scale=PASSO
for i in TI.split(','): guarda(co,(PASSO*int(i),-20*math.cos(R(17)),1.62+20*math.sin(R(17))),(PASSO*int(i),0,1.62)); scatta(f'{OUT}/{i}.png')

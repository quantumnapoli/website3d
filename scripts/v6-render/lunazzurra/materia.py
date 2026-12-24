# ── terra a strati: colore secondo la quota, con confini irregolari
def terra():
    m=M('terra'); n1=m.rum(.55,4); n2=m.rum(3.2,6,ro=.62); n3=m.rum(17,5,ro=.65); z=m.ma('ADD',m.z,m.ma('ADD',m.ma('MULTIPLY',m.ma('SUBTRACT',n1,.5),.75),m.ma('MULTIPLY',m.ma('SUBTRACT',n2,.5),.3)))
    strati=[(-.26,lin('#3d2a1e'),.10),(-1.0,lin('#7d5539'),.2),(-1.85,lin('#a9764a'),.22),(-2.6,lin('#9c8064'),.16),(-3.3,lin('#b9a68a'),.1)]
    c=strati[0][1]
    for i in range(1,5): q=strati[i-1][0]; c=m.mix(m.ma('SUBTRACT',1,m.ss(z,q-strati[i][2]*.5,q+strati[i][2]*.5)),c,strati[i][1])
    # venature e sassi
    lam=m.rum(1,6,v=m.vec(m.ma('MULTIPLY',m.x,.5),m.ma('MULTIPLY',m.y,.5),m.ma('MULTIPLY',m.z,9)),ro=.6)
    v=m.ma('ADD',.52,m.ma('ADD',m.ma('MULTIPLY',n3,.62),m.ma('MULTIPLY',lam,.5)))
    sa=m.vor(7.5,v=m.vec(m.x,m.y,m.ma('MULTIPLY',m.z,1.5))); sc_=m.vor(7.5,v=m.vec(m.x,m.y,m.ma('MULTIPLY',m.z,1.5)),out='Color'); q=m.N('ShaderNodeSeparateColor'); m.L(sc_,q.inputs[0])
    prof=m.ma('SUBTRACT',1,m.ss(z,-2.5,-.6)); sas=m.ma('MULTIPLY',m.ss(sa,m.ma('MULTIPLY_ADD',q.outputs[2],.3,.16),m.ma('MULTIPLY_ADD',q.outputs[2],.3,.08)),m.ma('LESS_THAN',q.outputs[0],m.ma('MULTIPLY_ADD',prof,.22,.04)))
    c=m.val(c,v); c=m.mix(sas,c,m.val(m.mix(q.outputs[1],lin('#c9bda6'),lin('#8f8170')),m.ma('MULTIPLY_ADD',n3,.6,.7)))
    m.set(col=c,rough=.95,spec=.15); m.bump(m.ma('ADD',m.ma('MULTIPLY',n3,1),m.ma('ADD',m.ma('MULTIPLY',sas,m.ma('SUBTRACT',1.3,m.ma('MULTIPLY',sa,2.2))),m.ma('MULTIPLY',n2,1.2))),.9,.035); return m.m
TERRA=terra()
def erba(n,a,b,c):
    m=M(n); f=m.rum(.45,3); g=m.rum(5,3); r=m.attr('vz','GEOMETRY'); k=m.mix(m.ss(f,.3,.72),a,b); k=m.mix(m.ma('MULTIPLY',m.ss(g,.58,.8),.6),k,c); k=m.val(k,m.ma('MULTIPLY_ADD',m.ss(m.z,-.01,.07),.75,.5)); m.set(col=k,rough=.55,spec=.25)
    tl=m.N('ShaderNodeBsdfTranslucent'); m.L(k,tl.inputs[0]); mx=m.N('ShaderNodeMixShader'); mx.inputs[0].default_value=.35; m.L(m.b.outputs[0],mx.inputs[1]); m.L(tl.outputs[0],mx.inputs[2]); m.L(mx.outputs[0],m.o.inputs[0]); return m.m
ERBA=erba('erba',lin('#6f9a3a'),lin('#9bbb52'),lin('#c9c27a'))
def fogliame(n,a,b,alto=0):
    m=M(n); f=m.rum(2.5,3); gi=m.g.outputs['Random Per Island']; k=m.mix(gi,a,b); k=m.val(k,m.ma('MULTIPLY_ADD',f,.8,.62)); m.set(col=k,rough=.5,spec=.3); tl=m.N('ShaderNodeBsdfTranslucent'); m.L(k,tl.inputs[0]); mx=m.N('ShaderNodeMixShader'); mx.inputs[0].default_value=.3; m.L(m.b.outputs[0],mx.inputs[1]); m.L(tl.outputs[0],mx.inputs[2]); m.L(mx.outputs[0],m.o.inputs[0]); return m.m
OLIVO=fogliame('olivo',lin('#6c7f4c'),lin('#a9b48d')); CIPR=fogliame('cipr',lin('#2f4d2a'),lin('#4a6b35')); SIEPE=fogliame('siepe',lin('#3f6b2a'),lin('#6f963f')); GAMBI=fogliame('gambi',lin('#7e9159'),lin('#9dab78')); FIORI=fogliame('fiori',lin('#6a55b0'),lin('#9a86d6'))
LEGNO=semplice('tronco',lin('#6f5c48'),.9,.3,9,.9)
def cemento():
    m=M('cemento'); f=m.rum(2.2,6,ro=.6); g=m.rum(38,4); vo=m.vor(26); po=m.ma('LESS_THAN',vo,.13); inerti=m.vor(30,out='Color'); q=m.N('ShaderNodeSeparateColor'); m.L(inerti,q.inputs[0])
    v=m.ma('ADD',.7,m.ma('ADD',m.ma('MULTIPLY',f,.42),m.ma('ADD',m.ma('MULTIPLY',g,.22),m.ma('MULTIPLY',po,-.18)))); m.set(col=m.val(m.mix(m.ma('MULTIPLY',q.outputs[0],.35),lin('#b9b8b3'),lin('#8f918f')),v),rough=.88,spec=.25); m.bump(m.ma('SUBTRACT',g,m.ma('MULTIPLY',po,1.4)),.45,.012); return m.m
CEM=cemento(); MAGR=semplice('magrone',lin('#a9a49a'),.95,.25,14,.8); FERRO=semplice('ferro',lin('#6b5247'),.5,.25,30,.4,metal=.5)
def ghiaia():
    m=M('ghiaia'); d=m.vor(17); c=m.vor(17,out='Color'); q=m.N('ShaderNodeSeparateColor'); m.L(c,q.inputs[0]); m.set(col=m.val(m.mix(q.outputs[0],lin('#cfc6b6'),lin('#8c8478')),m.ma('SUBTRACT',1.25,m.ma('MULTIPLY',d,1.2))),rough=.9); m.bump(m.ma('MULTIPLY',d,-1),1,.05); return m.m
GHIA=ghiaia()
# ── rivestimento: tessere vere (una tinta per tessera), posa progressiva, caustiche sott'acqua
RIVS=dict(azzurro=dict(p=.05,f=.0035,c=['#2b93ad','#5cbccb','#a5dfe0','#17708f'],fu='#e6f1f0',ru=.16,var=.22,ass=(.30,.78,.88),den=.45),
 verde=dict(p=.05,f=.0035,c=['#2b7a63','#5da08a','#9fcab6','#1b5c4e'],fu='#e2ece2',ru=.16,var=.22,ass=(.36,.84,.80),den=.45),
 sabbia=dict(p=1.5,f=.006,c=['#ddd2bd','#e0d5c1','#dacfb9','#dfd4bf'],fu='#c6b99f',ru=.45,var=.05,ass=(.27,.80,.93),den=.5),
 pietra=dict(p=.6,f=.004,c=['#7d8a90','#8b979b','#717e85','#97a2a5'],fu='#59646a',ru=.4,var=.16,ass=(.32,.76,.86),den=.5))
def rivestimento(nome):
    r=RIVS[nome]; m=M('riv_'+nome); uv=m.N('ShaderNodeUVMap'); uv.uv_map='UV'; q=m.N('ShaderNodeSeparateXYZ'); m.L(uv.outputs[0],q.inputs[0]); p=r['p']
    u=m.ma('DIVIDE',q.outputs[0],p); v_=m.ma('DIVIDE',q.outputs[1],p*(1 if nome!='pietra' else .5)); 
    if nome=='pietra': u=m.ma('ADD',u,m.ma('MULTIPLY',m.ma('FLOOR',v_),.5))
    cella=m.vec(m.ma('FLOOR',u),m.ma('FLOOR',v_),0); a=m.cas(cella); b=m.cas(m.vec(m.ma('FLOOR',v_),m.ma('FLOOR',u),3)); g=r['f']/p
    fu=lambda k: m.ma('ABSOLUTE',m.ma('SUBTRACT',m.ma('FRACT',k),.5)); bordo=m.ma('MAXIMUM',fu(u),fu(v_)); fuga=m.ss(bordo,.5-g*1.5,.5-g*.7)
    c=[lin(x) for x in r['c']]; mac=m.rum(.8,3); k=m.mix(m.ma('GREATER_THAN',a,.34),c[0],c[1]); k=m.mix(m.ma('GREATER_THAN',a,.82),k,c[2]); k=m.mix(m.ma('GREATER_THAN',a,.93),k,c[3]); k=m.val(k,m.ma('ADD',1-r['var'],m.ma('ADD',m.ma('MULTIPLY',b,r['var']*1.3),m.ma('MULTIPLY',mac,r['var']))))
    if nome in('pietra','sabbia'): k=m.val(k,m.ma('MULTIPLY_ADD',m.rum(7 if nome=='pietra' else 30,6,ro=.65),.5 if nome=='pietra' else .12,.75 if nome=='pietra' else .95))
    k=m.mix(fuga,k,lin(r['fu'])); po=m.attr('posa'); posato=m.ma('LESS_THAN',m.ma('ADD',m.x,m.ma('MULTIPLY',b,.55)),po); mal=m.val(lin('#c5c4be'),m.ma('MULTIPLY_ADD',m.rum(9,5),.4,.8)); k=m.mix(posato,mal,k)
    # caustiche proiettate lungo il sole rifratto
    li=m.attr('livello'); wt_=m.attr('tempo'); cs=m.attr('caus'); dz=m.ma('SUBTRACT',li,m.z); X=m.ma('SUBTRACT',m.x,m.ma('MULTIPLY',dz,.42)); Y=m.ma('SUBTRACT',m.y,m.ma('MULTIPLY',dz,.29)); P0=m.vec(X,Y,0)
    dn=m.N('ShaderNodeTexNoise'); dn.noise_dimensions='4D'; dn.inputs['Scale'].default_value=1.7; dn.inputs['Detail'].default_value=2; m.L(P0,dn.inputs['Vector']); m.L(wt_,dn.inputs['W']); va=m.N('ShaderNodeVectorMath'); va.operation='SCALE'; m.L(dn.outputs['Color'],va.inputs[0]); va.inputs[3].default_value=.55; vs=m.N('ShaderNodeVectorMath'); m.L(P0,vs.inputs[0]); m.L(va.outputs[0],vs.inputs[1]); PV=vs.outputs[0]
    def rete(s,l): d=m.vor(s,'SMOOTH_F1' if 0 else 'DISTANCE_TO_EDGE',v=PV,dim='4D',w=wt_); return m.ma('POWER',m.ma('SUBTRACT',1,m.ss(d,0,l)),2.2)
    ca=m.ma('ADD',m.ma('MULTIPLY',rete(2.9,.17),.85),m.ma('MULTIPLY',rete(5.6,.22),.35)); su=m.N('ShaderNodeSeparateXYZ'); m.L(m.g.outputs['Normal'],su.inputs[0]); fac=m.ma('MULTIPLY_ADD',su.outputs[2],.62,.38); sotto=m.ss(dz,.0,.12)
    ff=m.ma('MULTIPLY',m.ma('MULTIPLY',m.ma('MULTIPLY',ca,fac),sotto),m.ma('MULTIPLY',cs,.45 if nome=='sabbia' else 1)); m.set(col=k,rough=m.ma('MULTIPLY_ADD',fuga,.5,r['ru']) if nome!='sabbia' else r['ru'],em=k,emf=ff,spec=.5); m.bump(m.ma('SUBTRACT',m.ma('MULTIPLY',b,.5),fuga),.35 if nome!='sabbia' else .05,.004); return m.m
RIVM=rivestimento(RIV)
def acqua():
    r=RIVS[RIV]; m=M('acqua'); wt_=m.attr('tempo'); PP=m.vec(m.x,m.ma('MULTIPLY',m.y,1.15),m.ma('MULTIPLY',m.z,.4)); h=m.ma('ADD',m.rum(1.5,2,v=PP,dim='4D',w=wt_),m.ma('MULTIPLY',m.rum(4.2,3,v=PP,dim='4D',w=wt_),.32)); m.set(col=(1,1,1),rough=0,tras=1,ior=1.333)
    # increspature solo sulla superficie: il taglio frontale resta un vetro
    sn=m.N('ShaderNodeSeparateXYZ'); m.L(m.g.outputs['True Normal'],sn.inputs[0]); su=m.ma('GREATER_THAN',m.ma('ABSOLUTE',sn.outputs[2]),.5); m.bump(m.ma('MULTIPLY',h,m.ma('MULTIPLY_ADD',su,.96,.04)),1,.075)
    lp=m.N('ShaderNodeLightPath'); tr=m.N('ShaderNodeBsdfTransparent'); mx=m.N('ShaderNodeMixShader'); m.L(m.ma('MAXIMUM',lp.outputs['Is Shadow Ray'],lp.outputs['Is Diffuse Ray']),mx.inputs[0]); m.L(m.b.outputs[0],mx.inputs[1]); m.L(tr.outputs[0],mx.inputs[2]); m.L(mx.outputs[0],m.o.inputs[0])
    va=m.N('ShaderNodeVolumeAbsorption'); va.inputs['Color'].default_value=(*r['ass'],1); va.inputs['Density'].default_value=r['den']; m.L(va.outputs[0],m.o.inputs['Volume']); return m.m
ACQUA=acqua()
def lastra(n,c,p=1):
    m=M(n); oi=m.N('ShaderNodeObjectInfo'); off=m.vec(m.ma('ADD',m.x,m.ma('MULTIPLY',oi.outputs['Random'],40)),m.y,m.z); f=m.rum(3,6,v=off,ro=.62); g=m.rum(45,4,v=off); ve=m.rum(1.2,5,v=m.vec(m.ma('MULTIPLY',m.x,1.2),m.ma('MULTIPLY',m.ma('ADD',m.y,m.ma('MULTIPLY',oi.outputs['Random'],9)),7),0)); m.set(col=m.val(c,m.ma('ADD',m.ma('MULTIPLY_ADD',oi.outputs['Random'],.08,.6),m.ma('ADD',m.ma('MULTIPLY',f,.2),m.ma('MULTIPLY',ve,.26)))),rough=.62,spec=.35); m.bump(m.ma('ADD',g,ve),.25,.004); return m.m
TRAV=lastra('trav',lin('#e9dfcd')); TELA=semplice('tela',lin('#f6f3ec'),.9,.04,30,.3); TEAK=semplice('teak',lin('#a9733f'),.55,.25,8,.3); BIANCO=semplice('bianco',lin('#f2f2ef'),.4,.04)

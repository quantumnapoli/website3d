# MATERIALI ─ il taglio "cut": ogni pezzo cresce dal basso, con il bordo irregolare dei mattoni posati
def rete(m):
    t=m.node_tree; return t,t.nodes.new,t.links.new,t.nodes['Principled BSDF'],t.nodes['Material Output']
def mat(n,col,rough=.5,metal=0,var=.12,bump=0,corsi=0,buchi=0,sporco=0,sss=0,coat=0,trasm=0,scala=3,taglio=0,ior=1.45,col2=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; t,N,L,b,out=rete(m)
    tc=N('ShaderNodeNewGeometry'); P=tc.outputs['Position']; oi=N('ShaderNodeObjectInfo')
    def ma(op,a,c=None,d=None,cl=False):
        x=N('ShaderNodeMath'); x.operation=op; x.use_clamp=cl
        for i,v in enumerate((a,c,d)):
            if v is None: continue
            if isinstance(v,(int,float)): x.inputs[i].default_value=v
            else: L(v,x.inputs[i])
        return x.outputs[0]
    def rum(sc,det=5): x=N('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=sc; x.inputs['Detail'].default_value=det; L(P,x.inputs['Vector']); return x.outputs['Fac']
    g=rum(scala); f=rum(scala*9,4); v=ma('ADD',ma('MULTIPLY',ma('SUBTRACT',g,.5),var*3),ma('ADD',ma('MULTIPLY',ma('SUBTRACT',f,.5),var*1.6),ma('MULTIPLY_ADD',oi.outputs['Random'],var*.7,1-var*.35)))
    h=None; sep=N('ShaderNodeSeparateXYZ'); L(P,sep.inputs[0])
    if corsi:   # filari di pietra: scanalature orizzontali, tono diverso per filare
        q=ma('DIVIDE',sep.outputs[2],corsi); fr=ma('FRACT',q); sn=N('ShaderNodeSeparateXYZ'); L(tc.outputs['True Normal'],sn.inputs[0]); sc_=ma('MULTIPLY',ma('LESS_THAN',fr,.09),ma('LESS_THAN',ma('ABSOLUTE',sn.outputs[2]),.6)); wn=N('ShaderNodeTexWhiteNoise'); wn.noise_dimensions='3D'; cb=N('ShaderNodeCombineXYZ')
        off=ma('MULTIPLY',ma('FLOOR',q),.37); L(ma('FLOOR',ma('ADD',ma('DIVIDE',sep.outputs[0],corsi*2.1),off)),cb.inputs[0]); L(ma('FLOOR',ma('ADD',ma('DIVIDE',sep.outputs[1],corsi*2.1),off)),cb.inputs[1]); L(ma('FLOOR',q),cb.inputs[2]); L(cb.outputs[0],wn.inputs['Vector'])
        v=ma('SUBTRACT',ma('ADD',v,ma('MULTIPLY',ma('SUBTRACT',wn.outputs['Value'],.5),var*1.5)),ma('MULTIPLY',sc_,.22)); h=ma('MULTIPLY',sc_,-1)
    if buchi:   # fori e vaiolature della pietra antica
        vo=N('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=buchi; L(P,vo.inputs['Vector']); bu_=ma('MULTIPLY',ma('LESS_THAN',vo.outputs['Distance'],.17),ma('GREATER_THAN',g,.5)); v=ma('SUBTRACT',v,ma('MULTIPLY',bu_,.4)); h=ma('SUBTRACT',h or 0,ma('MULTIPLY',bu_,1.4))
    if sporco:
        ao=N('ShaderNodeAmbientOcclusion'); ao.samples=3; ao.inputs['Distance'].default_value=.12; v=ma('MULTIPLY',v,ma('MULTIPLY_ADD',ma('POWER',ao.outputs['AO'],1.4),sporco,1-sporco))
    hs=N('ShaderNodeHueSaturation'); L(v,hs.inputs['Value'])
    if col2: mx=N('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(*col,1); mx.inputs[7].default_value=(*col2,1); L(ma('MULTIPLY_ADD',ma('SUBTRACT',g,.5),3.2,.45,True),mx.inputs[0]); L(mx.outputs[2],hs.inputs['Color'])
    else: hs.inputs['Color'].default_value=(*col,1)
    L(hs.outputs[0],b.inputs['Base Color'])
    for k,x in {'Roughness':rough,'Metallic':metal,'Coat Weight':coat,'Coat Roughness':.08,'IOR':ior,'Transmission Weight':trasm,'Subsurface Weight':sss,'Subsurface Scale':.05}.items(): b.inputs[k].default_value=x
    if bump:
        bn=N('ShaderNodeBump'); bn.inputs['Strength'].default_value=bump; bn.inputs['Distance'].default_value=.006; hh=ma('MULTIPLY',f,.9); L(ma('ADD',hh,h) if h else hh,bn.inputs['Height']); L(bn.outputs[0],b.inputs['Normal'])
    # taglio
    at=N('ShaderNodeAttribute'); at.attribute_type='OBJECT'; at.attribute_name='cut'; vc=N('ShaderNodeTexVoronoi'); vc.inputs['Scale'].default_value=9; L(P,vc.inputs['Vector']); sx=N('ShaderNodeSeparateColor'); L(vc.outputs['Color'],sx.inputs[0])
    via=ma('GREATER_THAN',ma('ADD',sep.outputs[2],ma('MULTIPLY',sx.outputs[0],taglio)),at.outputs['Fac']); a2=N('ShaderNodeAttribute'); a2.attribute_type='OBJECT'; a2.attribute_name='segno'; a3=N('ShaderNodeAttribute'); a3.attribute_type='OBJECT'; a3.attribute_name='cutx'; via=ma('MAXIMUM',via,ma('GREATER_THAN',ma('MULTIPLY',ma('ABSOLUTE',sep.outputs[0]),a2.outputs['Fac']),a3.outputs['Fac'])); tr=N('ShaderNodeBsdfTransparent'); mi=N('ShaderNodeMixShader'); L(via,mi.inputs[0]); L(b.outputs[0],mi.inputs[1]); L(tr.outputs[0],mi.inputs[2]); L(mi.outputs[0],out.inputs['Surface'])
    return m
mix=lambda a,b,t:[x+(y-x)*t for x,y in zip(a,b)]
F=mat('ferro',[.045,.05,.06],rough=.35,metal=.7,var=.05); V=mat('vetro',[.012,.016,.022],rough=.06,var=0); ORO=mat('oro',[.75,.42,.12],rough=.25,metal=1,var=.05)
if ID=='eiffel':
    k=dict(rough=.42,metal=.35,var=.2,bump=.12,sporco=.55,scala=1.6); A=lin('#a5381d'); MAT=dict(c=mat('c',A,**k),chiaro=mat('ch',lin('#b5482a'),**k),pietra=mat('pi',lin('#cfc4b4'),rough=.8,bump=.5,corsi=.012,var=.1),scuro=mat('sc',lin('#5c1e10'),**k))
elif ID=='colosseo':
    k=dict(rough=.85,bump=.9,buchi=26,sporco=.6,var=.2,scala=2.2,corsi=.03,taglio=.05); MAT=dict(c=mat('c',lin('#cf9148'),col2=lin('#e6bd80'),**k),chiaro=mat('ch',lin('#e3b973'),col2=lin('#f1d6a8'),**k),pietra=mat('pi',lin('#e2bd80'),col2=lin('#c99a52'),**k),scuro=F)
elif ID=='towerbridge':
    k=dict(rough=.8,bump=.6,sporco=.5,var=.13,corsi=.022,scala=2.5,taglio=.04); MAT=dict(c=mat('c',lin('#1450d2'),rough=.32,coat=.4,var=.1,sporco=.35,taglio=.01),chiaro=mat('ch',lin('#e3e6ea'),**k),pietra=mat('pi',lin('#c4c9d2'),**k),scuro=mat('sc',lin('#0d2f86'),rough=.35))
elif ID=='tajmahal':
    k=dict(rough=.42,bump=.1,sporco=.35,sss=.15,scala=2.6,coat=.05,taglio=.03); MAT=dict(c=mat('c',lin('#e27f9f'),col2=lin('#efa9bb'),var=.08,**k),chiaro=mat('ch',lin('#fadfe2'),col2=lin('#f3c6cf'),var=.05,**k),pietra=mat('pi',lin('#f6cfd6'),col2=lin('#efb9c5'),var=.06,**{**k,'corsi':.05}),scuro=mat('sc',lin('#b03a62'),rough=.3))
else:
    MAT=dict(c=mat('c',lin('#0c9c8a'),col2=lin('#19b8a0'),rough=.34,coat=.25,bump=.12,corsi=.034,var=.1,sporco=.35,scala=2),chiaro=mat('ch',lin('#e2ebe7'),rough=.7,bump=.3,var=.06,sporco=.3),pietra=mat('pi',lin('#c3d6cf'),rough=.75,bump=.4,var=.08,sporco=.4,corsi=.05),scuro=mat('sc',lin('#04463d'),rough=.4))
MAT.update(ferro=F,vetro=V,oro=ORO,testo=MAT['scuro'])

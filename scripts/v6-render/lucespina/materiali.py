# materiali procedurali: coordinate in metri (posizione dell'oggetto)
M={}; FIN={}
class Mater:
    def __init__(s,n):
        s.m=bpy.data.materials.new(n); s.m.use_nodes=True; s.t=s.m.node_tree; s.b=s.t.nodes['Principled BSDF']; s.o=s.t.nodes['Material Output']; s.P=s.n('ShaderNodeTexCoord').outputs['Object']
    def n(s,k,**a):
        x=s.t.nodes.new(k)
        for i,v in a.items(): setattr(x,i,v)
        return x
    def l(s,a,b): s.t.links.new(a,b)
    def ma(s,op,a,c=None,d=None,cl=False):
        x=s.n('ShaderNodeMath'); x.operation=op; x.use_clamp=cl
        for i,v in enumerate((a,c,d)):
            if v is None: continue
            if isinstance(v,(int,float)): x.inputs[i].default_value=v
            else: s.l(v,x.inputs[i])
        return x.outputs[0]
    def mappa(s,sc,rot=(0,0,0)): x=s.n('ShaderNodeMapping'); x.inputs['Scale'].default_value=sc; x.inputs['Rotation'].default_value=rot; s.l(s.P,x.inputs[0]); return x.outputs[0]
    def rum(s,sc,det=4,v=None,ro=.5): x=s.n('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=sc; x.inputs['Detail'].default_value=det; x.inputs['Roughness'].default_value=ro; s.l(v or s.P,x.inputs['Vector']); return x.outputs['Fac']
    def rampa(s,f,*c):
        x=s.n('ShaderNodeValToRGB'); e=x.color_ramp.elements
        while len(e)<len(c): e.new(.5)
        for i,(p,k) in enumerate(c): e[i].position=p; e[i].color=(*lin(k),1)
        s.l(f,x.inputs[0]); return x.outputs[0]
    def set(s,**k):
        for a,v in k.items(): s.b.inputs[a.replace('_',' ')].default_value=v
    def bump(s,h,st=.2,d=.001): x=s.n('ShaderNodeBump'); x.inputs['Strength'].default_value=st; x.inputs['Distance'].default_value=d; s.l(h,x.inputs['Height']); s.l(x.outputs[0],s.b.inputs['Normal'])
def liscio(n,c,ro=.35,me=0,coat=0,gr=0,bm=0,var=.03):
    r=Mater(n); r.set(Roughness=ro,Metallic=me,Coat_Weight=coat,Coat_Roughness=.12); 
    if var<=.05: r.b.inputs['Base Color'].default_value=(*lin(c),1); return r.m if not bm else (r.bump(r.rum(gr,1),bm,.0004),r.m)[1]
    a=r.rum(9,2); h=r.n('ShaderNodeHueSaturation'); h.inputs['Color'].default_value=(*lin(c),1); r.l(r.ma('MULTIPLY_ADD',a,var*2,1-var),h.inputs['Value']); r.l(h.outputs[0],r.b.inputs['Base Color'])
    if bm: r.bump(r.rum(gr,2),bm,.0004)
    return r.m
M['pvc']=liscio('pvc','#f1f1ee',.30,0,.25,900,.03,.012)
M['bianco']=liscio('bianco','#efece6',.45)
M['zinco']=liscio('zinco','#a9b1b8',.34,1,0,260,.25,.10)
M['acciaio']=liscio('acciaio','#c9ccd0',.22,1,0,0,0,.04)
M['metalloB']=liscio('metalloB','#d5d6d6',.30,.9)
M['maniglia']=liscio('maniglia','#202326',.32,.6,.3,700,.04,.02)
M['gomma']=liscio('gomma','#16181a',.55,0,0,0,0,.05)
M['canalina']=liscio('canalina','#3b3f42',.5)
def vetro():
    r=Mater('vetro'); g=r.n('ShaderNodeNewGeometry'); sn=r.n('ShaderNodeSeparateXYZ'); r.l(r.n('ShaderNodeTexCoord').outputs['Normal'],sn.inputs[0]); costa=r.ma('LESS_THAN',r.ma('ABSOLUTE',sn.outputs[1]),.5)
    fr=r.n('ShaderNodeFresnel'); fr.inputs['IOR'].default_value=1.38; tr=r.n('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.965,.985,.98,1); gl=r.n('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.004; mx=r.n('ShaderNodeMixShader'); fac=r.ma('MULTIPLY',fr.outputs[0],r.ma('SUBTRACT',1,g.outputs['Backfacing'])); r.l(fac,mx.inputs[0]); r.l(tr.outputs[0],mx.inputs[1]); r.l(gl.outputs[0],mx.inputs[2])
    r.set(Roughness=.12,Base_Color=(*lin('#4f9c86'),1),Coat_Weight=.4,Emission_Color=(*lin('#5fc0a6'),1),Emission_Strength=.03); m2=r.n('ShaderNodeMixShader'); r.l(costa,m2.inputs[0]); r.l(mx.outputs[0],m2.inputs[1]); r.l(r.b.outputs[0],m2.inputs[2]); r.l(m2.outputs[0],r.o.inputs[0]); return r.m
M['vetro']=vetro()
def muro(n='muro',a='#f3d38a',b='#f6d995'):
    r=Mater(n); f=r.rum(2.2,3,None,.6); r.l(r.rampa(f,(.30,a),(.70,b)),r.b.inputs['Base Color']); r.set(Roughness=.88,Specular_IOR_Level=.25)
    r.bump(r.rum(15,4,r.mappa((1,1,1.7)),.66),.34,.006); return r.m
M['muro']=muro()
def pietra(n,a,b,c):
    r=Mater(n); v=r.mappa((3,4,9)); w=r.rum(5,4,v,.62); p=r.rum(70,3); r.l(r.rampa(r.ma('ADD',r.ma('MULTIPLY',w,.85),r.ma('MULTIPLY',p,.15)),(.25,a),(.52,b),(.8,c)),r.b.inputs['Base Color']); r.set(Roughness=.42); r.bump(p,.12,.001); return r.m
M['pietra']=pietra('pietra','#cfc6ba','#e2dbd0','#ece7de'); M['pietraF']=pietra('pietraF','#a9a49b','#bcb7ad','#c9c4ba')
def legno(n,a,b,c,asse='x',ro=.42,sc=1,coat=.1,doghe=0):
    r=Mater(n); sq={'x':(.9,16,16),'z':(16,16,.9),'y':(16,.9,16)}[asse]; P=r.mappa(sq)
    if doghe:
        se=r.n('ShaderNodeSeparateXYZ'); r.l(r.P,se.inputs[0]); q=r.ma('DIVIDE',se.outputs[1],doghe); id_=r.ma('FLOOR',q); wn=r.n('ShaderNodeTexWhiteNoise'); wn.noise_dimensions='1D'; r.l(id_,wn.inputs['W']); ad=r.n('ShaderNodeVectorMath'); ad.operation='ADD'; cb=r.n('ShaderNodeCombineXYZ'); r.l(r.ma('MULTIPLY',wn.outputs[0],40),cb.inputs[0]); r.l(r.ma('MULTIPLY',wn.outputs[0],90),cb.inputs[2]); r.l(P,ad.inputs[0]); r.l(cb.outputs[0],ad.inputs[1]); P=ad.outputs[0]
    g=r.rum(1.3*sc,5,P,.55); di=r.n('ShaderNodeTexNoise'); an=r.ma('FRACT',r.ma('MULTIPLY',r.rum(.55*sc,2,P,.4),7)); an=r.ma('ABSOLUTE',r.ma('SUBTRACT',an,.5)); fi=r.rum(9*sc,3,P,.6)
    f=r.ma('ADD',r.ma('ADD',r.ma('MULTIPLY',an,.55),r.ma('MULTIPLY',g,.5)),r.ma('MULTIPLY',fi,.3)); co=r.rampa(f,(.28,a),(.52,b),(.78,c))
    if doghe:
        fz=r.ma('LESS_THAN',r.ma('ABSOLUTE',r.ma('SUBTRACT',r.ma('FRACT',q),.5)),.492); hs=r.n('ShaderNodeHueSaturation'); r.l(co,hs.inputs['Color']); r.l(r.ma('MULTIPLY',r.ma('MULTIPLY_ADD',wn.outputs[0],.26,.86),r.ma('MULTIPLY_ADD',fz,.6,.4)),hs.inputs['Value']); co=hs.outputs[0]
    r.l(co,r.b.inputs['Base Color']); r.set(Roughness=ro,Coat_Weight=coat,Coat_Roughness=.2); r.bump(r.ma('ADD',fi,r.ma('MULTIPLY',an,.6)),.16,.0006); return r.m
M['parquet']=legno('parquet','#94704a','#b8936a','#ccab82','x',.42,2.2,.12,.14)
def lino():
    r=Mater('lino'); r.set(Roughness=.95,Specular_IOR_Level=.1,Base_Color=(*lin('#fbfaf6'),1)); tl=r.n('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value=(*lin('#fffdf8'),1); a=r.n('ShaderNodeMixShader'); a.inputs[0].default_value=.45; r.l(r.b.outputs[0],a.inputs[1]); r.l(tl.outputs[0],a.inputs[2]); tr=r.n('ShaderNodeBsdfTransparent'); b=r.n('ShaderNodeMixShader'); b.inputs[0].default_value=.10; r.l(a.outputs[0],b.inputs[1]); r.l(tr.outputs[0],b.inputs[2]); r.l(b.outputs[0],r.o.inputs[0])
    return r.m
M['lino']=lino(); M['erba']=liscio('erba','#7f9a55',.9)

M['rovereC']=legno('rovereC','#a07a50','#bf996c','#d6b58b','y',.45,2,.08)
M['ceramica']=liscio('ceramica','#26527a',.28,0,.5,40,.05,.08)
def limone():
    r=Mater('limone'); r.set(Roughness=.38,Subsurface_Weight=.15,Subsurface_Scale=.01); r.l(r.rampa(r.rum(9,3),(.3,'#e8b400'),(.7,'#f7d51d')),r.b.inputs['Base Color']); r.bump(r.rum(420,2),.35,.0012); return r.m
M['limone']=limone()
FIN['bianco']=M['pvc']
FIN['rovere']=tuple(legno('rovere'+a,'#8d6c47','#b39168','#cdb18a',a,.5,2.6,.06) for a in 'zx')
FIN['noce']=tuple(legno('noce'+a,'#3a2618','#5d4230','#7d5f49',a,.46,2.6,.08) for a in 'zx')
FIN['antracite']=liscio('antracite','#33383c',.5,.15,0,1500,.22,.03)
FIN['salvia']=liscio('salvia','#8fa38c',.48,0,.05,1500,.18,.02)
FIN['bronzo']=liscio('bronzo','#7a6048',.36,.85,0,900,.10,.05)

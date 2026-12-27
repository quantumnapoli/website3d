# palla: gomma cucita + feltro di fibre vere. uso: palla.py <out> <lato> <spp> <n fibre> <k,k,…> <quanti>
import sys,os; B=os.path.dirname(os.path.abspath(__file__)); exec(open(B+'/comune.py').read())
OUT,L,SPP,NF,KK,NK=sys.argv[1:7]; NF=int(NF); rng=np.random.default_rng(2)
R=1.
# cucitura: curva chiusa sulla sfera
t=np.linspace(0,2*math.pi,900,endpoint=False); a=.44; b_=1-a
S=np.c_[a*np.cos(t)*1+b_*np.cos(3*t)*.0,np.zeros(900),np.zeros(900)]
A,Bq=.75,.25; S=np.c_[A*np.cos(t)+Bq*np.cos(3*t),A*np.sin(t)-Bq*np.sin(3*t),2*math.sqrt(A*Bq)*np.sin(2*t)]; S/=np.linalg.norm(S,axis=1)[:,None]
bpy.ops.mesh.primitive_uv_sphere_add(segments=256,ring_count=128,radius=R); ob=bpy.context.object; me=ob.data; v=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',v); v=v.reshape(-1,3)
def dist(p):
    d=np.full(len(p),-1.)
    for i in range(0,len(p),20000): d[i:i+20000]=(p[i:i+20000]@S.T).max(1)
    return np.arccos(np.clip(d,-1,1))
dv=dist(v/np.linalg.norm(v,axis=1)[:,None]); v*=(1-.022*np.exp(-(dv/.03)**2))[:,None]; me.vertices.foreach_set('co',v.reshape(-1)); me.shade_smooth()
at=me.attributes.new('cuc','FLOAT','POINT'); at.data.foreach_set('value',dv.astype('f4'))
m,tr,b=prin('base',lin('#dbe61c'),.95); g=G(tr); x=g.n('Attribute',attribute_name='cuc'); f=g.m('LESS_THAN',x.outputs['Fac'],.03); g.l(g.mix(f,lin('#cfdb16'),(.62,.65,.58)),b.inputs['Base Color']); me.materials.append(m)
# feltro: fibre corte, pettinate a ciuffi e arruffate
p=rng.normal(size=(NF,3)); p/=np.linalg.norm(p,axis=1)[:,None]; d=dist(p); ok=d>.034+rng.random(NF)*.012; p=p[ok]; d=d[ok]; n=len(p)
q=np.sin(p*7.3+1.7)[:,[1,2,0]]+.6*np.sin(p*17.1+.4)[:,[2,0,1]]; tan=q-(q*p).sum(1)[:,None]*p; tan/=np.linalg.norm(tan,axis=1)[:,None]+1e-6
ra=rng.normal(size=(n,3)); ra-=(ra*p).sum(1)[:,None]*p; ra/=np.linalg.norm(ra,axis=1)[:,None]; di=tan*.45+ra*.85; bi=np.cross(p,di)
lu=(.02+.034*rng.random(n)**2)*np.clip(d/.09,.55,1); al=.25+.45*rng.random(n); K=5; P=np.zeros((n,K,3)); cu=rng.normal(size=n)*.8
for j in range(K):
    s=j/(K-1); P[:,j]=p*(.996+(lu*al*np.sin(s*math.pi*.62)))[:,None]+di*(lu*s)[:,None]+bi*(lu*cu*s*s)[:,None]
Ra=np.tile(np.linspace(.0021,.0010,K),(n,1))
mf,tr,b=prin('fibra',lin('#e6ee22'),.8,**{'Sheen Weight':.4}); g=G(tr); hi=g.n('HairInfo'); c=g.mix(hi.outputs['Random'],lin('#d6e312'),lin('#f2f75a')); g.l(c,b.inputs['Base Color']); tl=g.n('BsdfTranslucent'); g.l(c,tl.inputs[0]); mx=g.n('MixShader'); mx.inputs[0].default_value=.4; g.l(b.outputs[0],mx.inputs[1]); g.l(tl.outputs[0],mx.inputs[2]); g.l(mx.outputs[0],tr.nodes['Material Output'].inputs['Surface'])
h=capelli('feltro',P,Ra,mf); h.parent=ob
mondo((.62,.8,1),.5); area('chiave',(-3.4,4.2,3.6),(0,0,0),2.6,330,(1,.98,.93)); area('retro',(3.4,1.5,-2.2),(0,0,0),2.4,190,(.8,.9,1)); area('basso',(1.5,-4,3),(0,0,0),3,45,(.6,.78,1))
cam=bpy.data.cameras.new('c'); co=nuovo('c',cam); sc.camera=co; motore(int(L),int(L),int(SPP)); D=9; co.location=(0,0,D); cam.angle=2*math.atan(1.09/math.sqrt(D*D-1)); bpy.context.scene.cycles_curves.shape='RIBBONS' if hasattr(sc,'cycles_curves') else 'RIBBONS'
ob.rotation_mode='QUATERNION'; base=Matrix.Rotation(.5,3,'X')@Matrix.Rotation(.9,3,'Z')
for k in KK.split(','):
    f=f'{OUT}_{int(k):02d}.png'
    if os.path.exists(f): continue
    ob.rotation_quaternion=(Matrix.Rotation(-2*math.pi*int(k)/int(NK),3,'X')@base).to_quaternion(); scatta(f)

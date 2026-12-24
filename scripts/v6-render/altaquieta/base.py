# LUNAZZURRA ─ attrezzi comuni: nodi, materiali, maglie
import bpy, bmesh, math, os, sys, time
import numpy as np
from mathutils import Vector, Matrix, noise as mn
R=np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
def liscia(x): x=min(1,max(0,x)); return x*x*(3-2*x)
def sp(t,a,b): return min(1,max(0,(t-a)/(b-a)))
class M:
    """costruttore di nodi: m.ma('ADD',a,b), m.rum(scala), m.mix(f,a,b)…"""
    def __init__(s,n):
        s.m=bpy.data.materials.new(n); s.m.use_nodes=True; s.t=s.m.node_tree; s.N=s.t.nodes.new; s.L=s.t.links.new; s.b=s.t.nodes['Principled BSDF']; s.o=s.t.nodes['Material Output']
        s.g=s.N('ShaderNodeNewGeometry'); s.P=s.g.outputs['Position']; q=s.N('ShaderNodeSeparateXYZ'); s.L(s.P,q.inputs[0]); s.x,s.y,s.z=q.outputs
    def put(s,v,i):
        if isinstance(v,(int,float)): i.default_value=v if not hasattr(i.default_value,'__len__') else (v,)*len(i.default_value)
        elif isinstance(v,(tuple,list)): i.default_value=(*v,1)[:len(i.default_value)]
        else: s.L(v,i)
    def ma(s,op,a,b=None,c=None,cl=False):
        n=s.N('ShaderNodeMath'); n.operation=op; n.use_clamp=cl
        for i,v in enumerate((a,b,c)):
            if v is not None: s.put(v,n.inputs[i])
        return n.outputs[0]
    def ss(s,v,a,b):
        n=s.N('ShaderNodeMapRange'); n.interpolation_type='SMOOTHSTEP'; s.put(v,n.inputs[0]); s.put(a,n.inputs[1]); s.put(b,n.inputs[2]); return n.outputs[0]
    def vec(s,x,y,z): n=s.N('ShaderNodeCombineXYZ'); [s.put(v,n.inputs[i]) for i,v in enumerate((x,y,z))]; return n.outputs[0]
    def rum(s,sc,det=4,v=None,dim='3D',w=0,ro=.5):
        n=s.N('ShaderNodeTexNoise'); n.noise_dimensions=dim; s.put(sc,n.inputs['Scale']); n.inputs['Detail'].default_value=det; n.inputs['Roughness'].default_value=ro; s.L(v or s.P,n.inputs['Vector'])
        if dim=='4D': s.put(w,n.inputs['W'])
        return n.outputs['Fac']
    def vor(s,sc,feat='F1',v=None,out='Distance',rnd=1,dim='3D',w=0):
        n=s.N('ShaderNodeTexVoronoi'); n.voronoi_dimensions=dim; n.feature=feat; s.put(sc,n.inputs['Scale']); n.inputs['Randomness'].default_value=rnd; s.L(v or s.P,n.inputs['Vector'])
        if dim=='4D': s.put(w,n.inputs['W'])
        return n.outputs[out]
    def cas(s,v,out='Value'): n=s.N('ShaderNodeTexWhiteNoise'); s.L(v,n.inputs['Vector']); return n.outputs[out]
    def mix(s,f,a,b,op='MIX'):
        n=s.N('ShaderNodeMix'); n.data_type='RGBA'; n.blend_type=op; s.put(f,n.inputs[0]); s.put(a,n.inputs[6]); s.put(b,n.inputs[7]); return n.outputs[2]
    def val(s,c,v): n=s.N('ShaderNodeHueSaturation'); s.put(c,n.inputs['Color']); s.put(v,n.inputs['Value']); return n.outputs[0]
    def bump(s,h,k=.5,d=.01): n=s.N('ShaderNodeBump'); n.inputs['Strength'].default_value=k; n.inputs['Distance'].default_value=d; s.L(h,n.inputs['Height']); s.L(n.outputs[0],s.b.inputs['Normal'])
    def attr(s,n,ty='OBJECT',out='Fac'): a=s.N('ShaderNodeAttribute'); a.attribute_type=ty; a.attribute_name=n; return a.outputs[out]
    def set(s,**k):
        for a,v in k.items(): s.put(v,s.b.inputs[{'col':'Base Color','rough':'Roughness','metal':'Metallic','coat':'Coat Weight','tras':'Transmission Weight','ior':'IOR','sss':'Subsurface Weight','em':'Emission Color','emf':'Emission Strength','spec':'Specular IOR Level','alpha':'Alpha','sheen':'Sheen Weight'}[a]])
        return s.m
def semplice(n,c,rough=.5,var=.12,sc=6,bump=0,**k):
    m=M(n); f=m.rum(sc,5); m.set(col=m.val(c,m.ma('MULTIPLY_ADD',f,var*2,1-var)),rough=rough,**k)
    if bump: m.bump(m.rum(sc*12,4),bump,.004)
    return m.m
def maglia(n,v,f,mat=None,smooth=False,uv=None,coll=None):
    me=bpy.data.meshes.new(n); v=np.asarray(v,'f4').reshape(-1,3); f=np.asarray(f,'i4'); k=f.shape[1]
    me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,k,dtype='i4')); me.polygons.foreach_set('loop_total',np.full(len(f),k,'i4'))
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
    if uv is not None: me.uv_layers.new(name='UV').data.foreach_set('uv',np.asarray(uv,'f4').ravel())
    me.update(calc_edges=True)
    if mat: me.materials.append(mat)
    ob=bpy.data.objects.new(n,me); sc.collection.objects.link(ob); return ob
def rimaglia(ob,v,f):
    old=ob.data; o2=maglia('tmp',v,f,old.materials[0] if old.materials else None,smooth=len(old.polygons)>0 and old.polygons[0].use_smooth); me=o2.data; bpy.data.objects.remove(o2); ob.data=me; bpy.data.meshes.remove(old)
def scatola(n,c,d,mat,bev=.01,rot=(0,0,0),seg=2):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=d,verts=bm.verts)
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(bev,min(d)*.45),segments=seg,profile=.5,affect='EDGES')
    me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=.6); me.materials.append(mat); o=bpy.data.objects.new(n,me); o.location=c; o.rotation_euler=rot; sc.collection.objects.link(o); return o
def tubo(n,pts,r,mat,seg=10,cap=True):
    cu=bpy.data.curves.new(n,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=max(1,seg//4); cu.use_fill_caps=cap; s=cu.splines.new('POLY'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_smooth=True; o=bpy.data.objects.new(n,cu); cu.materials.append(mat); sc.collection.objects.link(o); return o
def lame(P,h,w,piega,ang,seg=2):
    """fili d'erba / foglie: strisce triangolari curve. P (n,3) radice, h altezza, w larghezza, piega, ang direzione"""
    n=len(P); d=np.c_[np.cos(ang),np.sin(ang),np.zeros(n)]; l=np.c_[-np.sin(ang),np.cos(ang),np.zeros(n)]; z=np.array([0,0,1.])
    a=P-l*w[:,None]/2; b=P+l*w[:,None]/2; m=P+z*h[:,None]*.6+d*(piega*h*.3)[:,None]; c=m-l*w[:,None]*.36; e=m+l*w[:,None]*.36; t=P+z*h[:,None]*(1-.25*piega[:,None]**2)+d*(piega*h)[:,None]
    v=np.stack([a,b,c,e,t],1).reshape(-1,3); i=np.arange(n)[:,None]*5; f=np.concatenate([i+[0,1,3],i+[0,3,2],i+[2,3,4]],0); return v,f
def foglie(C,D,L,W):
    """foglioline: rombo piegato lungo D"""
    n=len(C); D=D/np.linalg.norm(D,axis=1)[:,None]; q=R.normal(size=(n,3)); S=np.cross(D,q); S/=np.linalg.norm(S,axis=1)[:,None]; U=np.cross(S,D)
    a=C; b=C+D*(L*.45)[:,None]+S*(W/2)[:,None]+U*(W*.2)[:,None]; c=C+D*L[:,None]; d=C+D*(L*.45)[:,None]-S*(W/2)[:,None]+U*(W*.2)[:,None]
    v=np.stack([a,b,c,d],1).reshape(-1,3); i=np.arange(n)[:,None]*4; return v,np.concatenate([i+[0,1,2],i+[0,2,3]],0)

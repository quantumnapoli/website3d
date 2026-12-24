import bpy, bmesh, math, os, sys, time
import numpy as np
from mathutils import Vector, Matrix
def lin(h): h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def nuovo(n,me): ob=bpy.data.objects.new(n,me); sc.collection.objects.link(ob); return ob
def prin(n,col,rough=.5,metal=0,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): b.inputs[a].default_value=v
    return m,m.node_tree,b
class G:  # aiuto per i nodi
    def __init__(s,t): s.t=t
    def n(s,k,**p):
        x=s.t.nodes.new('ShaderNode'+k)
        for a,v in p.items(): setattr(x,a,v)
        return x
    def l(s,a,b): s.t.links.new(a,b)
    def m(s,op,*a,cl=False):
        x=s.n('Math'); x.operation=op; x.use_clamp=cl
        for i,v in enumerate(a):
            if isinstance(v,(int,float)): x.inputs[i].default_value=v
            else: s.l(v,x.inputs[i])
        return x.outputs[0]
    def mix(s,f,a,b):
        x=s.n('Mix',data_type='RGBA')
        for i,v in ((0,f),(6,a),(7,b)):
            if isinstance(v,(int,float)): x.inputs[i].default_value=v
            elif isinstance(v,(list,tuple)): x.inputs[i].default_value=(*v[:3],1)
            else: s.l(v,x.inputs[i])
        return x.outputs[2]
    def rum(s,P,sca,det=3,rug=.5):
        x=s.n('TexNoise'); x.inputs['Scale'].default_value=sca; x.inputs['Detail'].default_value=det; x.inputs['Roughness'].default_value=rug; s.l(P,x.inputs['Vector']); return x.outputs['Fac']
def area(n,loc,tgt,size,e,col=(1,1,1),sy=None):
    l=bpy.data.lights.new(n,'AREA'); l.energy=e; l.color=col; l.size=size
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=nuovo(n,l); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def mondo(col,forza):
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(*col,1); b.inputs[1].default_value=forza; return b
def motore(W,H,spp,trasp=True,bounce=5):
    sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=bounce; c.diffuse_bounces=2; c.glossy_bounces=3; c.transparent_max_bounces=60; c.caustics_reflective=c.caustics_refractive=False; c.use_adaptive_sampling=True; c.adaptive_threshold=.03
    sc.render.use_persistent_data=True; sc.render.film_transparent=trasp; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA' if trasp else 'RGB'; c.sample_clamp_indirect=4
def scatta(f): a=time.time(); sc.render.filepath=f; bpy.ops.render.render(write_still=True); print('RESO',f,round(time.time()-a,1),flush=True)
def capelli(n,P,R,mat,sup=None):   # P: (curve,punti,3)  R: (curve,punti)
    N,K,_=P.shape; h=bpy.data.hair_curves.new(n); h.add_curves([K]*N); h.points.foreach_set('position',P.reshape(-1).astype('f4')); h.points.foreach_set('radius',R.reshape(-1).astype('f4')); h.materials.append(mat); return nuovo(n,h)

# uso: mascherina.py <uscita.png> <larghezza> <campioni> : sei denti superiori dentro la mascherina trasparente (solo mascherina)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from comune import *
F,W,SPP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); s=inizio(W,int(W*.30),SPP); camera(s,7.6); luci()
bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=1.5
L=[(1.0,1.42,.12),(1.02,1.40,.03),(1.24,1.58,0),(1.24,1.58,0),(1.02,1.40,.03),(1.0,1.42,.12)]; tot=sum(w for w,_,_ in L); x=-tot/2; ob=[]
for i,(w,h,p) in enumerate(L):
    o=dente(f'm{i}',w*1.075,h*1.05,None,seme=40+i,punta=p,gonfia=.09); o.location=(x+w/2,0,-(1.58-h)*-.5+.0); x+=w; ob.append(o)
bpy.ops.object.select_all(action='DESELECT')
for o in ob: o.select_set(True)
bpy.context.view_layer.objects.active=ob[0]; bpy.ops.object.join(); o=bpy.context.object
r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.022; r.use_smooth_shade=True
k=o.modifiers.new('s','SMOOTH'); k.factor=.6; k.iterations=9
v=o.modifiers.new('v','SOLIDIFY'); v.thickness=-.035
m=bpy.data.materials.new('pet'); m.use_nodes=True; t=m.node_tree; L2=t.links.new; out=[n for n in t.nodes if n.type=='OUTPUT_MATERIAL'][0]
g=t.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.07; tr=t.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(1,1,1,1); f=t.nodes.new('ShaderNodeFresnel'); f.inputs[0].default_value=1.5; mx=t.nodes.new('ShaderNodeMixShader'); L2(f.outputs[0],mx.inputs[0]); L2(tr.outputs[0],mx.inputs[1]); L2(g.outputs[0],mx.inputs[2]); L2(mx.outputs[0],out.inputs['Surface'])
o.data.materials.clear(); o.data.materials.append(m)
area((-3,-10,5),(0,0,0),7,1.0,500); area((3,-9,-5),(0,0,0),9,.7,260)
scatta(s,F)

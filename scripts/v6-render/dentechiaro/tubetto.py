# uso: tubetto.py <uscita.png> <altezza> <campioni> : tubetto di dentifricio con il beccuccio in basso
import sys,os,random; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from comune import *
from mathutils import noise
F,H,SPP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); s=inizio(int(H*.62),H,SPP); camera(s,15.4,(0,-20,3.5)); luci()
rosa=mat('rosa','ff5f9e',.24,.05,.35); bianco=mat('bianco','fffdf8',.28,.2,.3)
m=rosa; t=m.node_tree; p=t.nodes['Principled BSDF']; L=t.links.new
c=t.nodes.new('ShaderNodeTexCoord'); se=t.nodes.new('ShaderNodeSeparateXYZ'); L(c.outputs['Object'],se.inputs[0]); r=t.nodes.new('ShaderNodeValToRGB'); mr=t.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-7; mr.inputs[2].default_value=7; wv=t.nodes.new('ShaderNodeMath'); wv.operation='SINE'; mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=1.5; L(se.outputs[0],mu.inputs[0]); L(mu.outputs[0],wv.inputs[0]); ad=t.nodes.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.45; L(wv.outputs[0],ad.inputs[0]); L(se.outputs[2],ad.inputs[2]); L(ad.outputs[0],mr.inputs[0]); L(mr.outputs[0],r.inputs[0])
r.color_ramp.interpolation='CONSTANT'; e=r.color_ramp.elements; e[0].position=0; e[0].color=srgb('fffaf2'); e[1].position=.30; e[1].color=srgb('ff5f9e')
for q,col in ((.40,'fffaf2'),(.46,'0f9f66'),(.52,'fffaf2'),(.56,'ff5f9e')):
    k=e.new(q); k.color=srgb(col)
L(r.outputs[0],p.inputs['Base Color'])
R=bpy.data.objects.new('R',None); s.collection.objects.link(R); sez=[]
for i in range(150):
    q=i/149; z=-4.2+10.6*q; sch=ss(.05,.9,q); ru=1.62+.62*sch; rv=1.62*(1-sch)+.07; sez.append(((0,0,z),(1,0,0),(0,1,0),ru,rv,2.0+.3*sch))
o=loft('corpo',sez,rosa,120)
for v in o.data.vertices:
    k=ss(-3.8,-2.5,v.co.z)*(1-ss(4.6,5.6,v.co.z)); n=noise.noise(Vector((v.co.x*.55,2.,v.co.z*.42)))+.5*noise.noise(Vector((v.co.x*1.1,7.,v.co.z*1.0+3))); v.co.y+=n*.42*k*(1 if v.co.y<0 else -1)
o.data.update(); o.parent=R
# piega in fondo, con le righe
sez=[]
for i in range(60):
    q=i/59; z=6.35+.95*q; sez.append(((0,0,z),(1,0,0),(0,1,0),2.26,.10+.025*math.sin(q*math.pi*18),6))
loft('piega',sez,rosa,60).parent=R
# spalla e beccuccio
sez=[((0,0,-4.2),(1,0,0),(0,1,0),1.64,1.64,2),((0,0,-4.32),(1,0,0),(0,1,0),1.66,1.66,2),((0,0,-4.42),(1,0,0),(0,1,0),1.6,1.6,2),((0,0,-5.0),(1,0,0),(0,1,0),.72,.72,2),((0,0,-5.1),(1,0,0),(0,1,0),.62,.62,2)]
for i in range(70):
    q=i/69; z=-5.12-1.25*q; f=.56+(.05*max(0,math.sin(q*math.pi*2*4.5)) if q<.8 else -.03); sez.append(((0,0,z),(1,0,0),(0,1,0),f,f,2))
sez.append(((0,0,-6.42),(1,0,0),(0,1,0),.46,.46,2)); loft('becco',sez,bianco,72).parent=R
R.rotation_euler=(math.radians(8),math.radians(0),math.radians(-14)); R.rotation_euler.rotate_axis('Y',math.radians(-20))
scatta(s,F)

# uso: python -I scena.py <id> <cartella> <LxA> <campioni> <t0,t1,...>   t: 0 → 0.7 costruzione, 0.7 → 1 giro finale
import bpy, bmesh, json, sys, math, os, time
import numpy as np
from mathutils import Vector, Matrix
BASE=os.path.dirname(os.path.abspath(__file__)); ID,OUT,RES,SPP,FR=sys.argv[1:6]
W,H=map(int,RES.split('x')); J=json.load(open(f'{BASE}/geo/{ID}.json')); B=open(f'{BASE}/geo/{ID}.bin','rb').read(); M=J['m']; SC=M['scala']
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def lin(h): h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
exec(open(f'{BASE}/materiali.py').read())
PZ=[]
for k,p in enumerate(J['P']):
    vs=[];fs=[];mi=[];ms=[];o=0
    for g in p['G']:
        v=np.frombuffer(B,'f4',g['nv']*3,g['v']).reshape(-1,3).astype('f8')*SC; i=np.frombuffer(B,'u4',g['ni'],g['i']).reshape(-1,3); vs.append(np.c_[v[:,0],-v[:,2],v[:,1]]); fs.append(i+o); o+=len(v)
        if g['t'] not in ms: ms.append(g['t'])
        mi+=[ms.index(g['t'])]*len(i)
    v=np.concatenate(vs); zb=v[:,2]; zb[zb<zb.min()+1e-5]+=.0012+.0007*(k%5);  # le basi non coincidono mai con ciò che sta sotto
    f=np.concatenate(fs); me=bpy.data.meshes.new(f'p{k}'); me.from_pydata(v.tolist(),[],f.tolist())
    for t in ms: me.materials.append(MAT[t])
    me.polygons.foreach_set('material_index',mi); ob=bpy.data.objects.new(f'p{k}',me); sc.collection.objects.link(ob)
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-6); bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-6); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    if p['leva']:
        piv=Vector((p['perno'][0]*SC,0,p['perno'][1]*SC)); me.transform(Matrix.Translation(-piv)); ob.location=piv
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(32)); ob['cut']=99.; ob['segno']=0.; ob['cutx']=9.; PZ.append((ob,p,v[:,2].min(),v[:,2].max())); p['bb']=(v.min(0),v.max(0)); p['t0']=p['t']
# nessun pezzo parte prima che sia finito quello che lo regge
WP=.07
for _ in range(12):
    mosso=False
    for ob,p,z0,z1 in PZ:
        if p['via']: continue
        a0,a1=p['bb']; e=.5*SC
        for o2,r,y0,y1 in PZ:
            if r is p or r['via'] or abs(y1-z0)>1.6*SC or y0>=z0-e: continue
            b0,b1=r['bb']
            if a0[0]<b1[0]-e and b0[0]<a1[0]-e and a0[1]<b1[1]-e and b0[1]<a1[1]-e and p['t']<r['t']+WP-1e-6 and r['t']<p['t']+.25: p['t']=r['t']+WP; mosso=True
    if not mosso: break
tm=max(1,max(p['t'] for _,p,_,_ in PZ)); print('ORDINE',ID,_,round(tm,2))
for _,p,_,_ in PZ: p['t']/=tm
ZMAX=max(z1 for *_,z1 in PZ); w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; wt=w.node_tree; bg=wt.nodes['Background']; bg.inputs[0].default_value=(.9,.95,1,1); bg.inputs[1].default_value=.62
lp=wt.nodes.new('ShaderNodeLightPath'); b2=wt.nodes.new('ShaderNodeBackground'); b2.inputs[1].default_value=1.4; mx=wt.nodes.new('ShaderNodeMixShader'); wt.links.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); wt.links.new(bg.outputs[0],mx.inputs[1]); wt.links.new(b2.outputs[0],mx.inputs[2]); wt.links.new(mx.outputs[0],wt.nodes['World Output'].inputs[0])
l=bpy.data.lights.new('l','SUN'); l.energy=3.3; l.color=(1,.93,.82); l.angle=.05; SOLE=bpy.data.objects.new('l',l); sc.collection.objects.link(SOLE)
bpy.ops.mesh.primitive_circle_add(radius=60,fill_type='NGON',vertices=64); pl=bpy.context.object; pl.location.z=-.16
pm=bpy.data.materials.new('pav'); pm.use_nodes=True; q=pm.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value=(.95,.95,.95,1); q.inputs['Roughness'].default_value=1; q.inputs['Specular IOR Level'].default_value=0; pl.data.materials.append(pm)
exec(open(f'{BASE}/contesto.py').read())
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.lens=70; cam.dof.use_dof=True; cam.dof.aperture_fstop=INQ.get('f',.5)
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=int(SPP); cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=4; cy.diffuse_bounces=2; cy.glossy_bounces=2; cy.transparent_max_bounces=160; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.05; sc.render.use_persistent_data=True
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='Standard'; sc.view_settings.exposure=INQ.get('exp',0)
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGB'
def stato(t):
    c=min(1,t/.7)
    for ob,p,z0,z1 in PZ:
        w_=WP; s=min(1,max(0,(c*(1+w_)-p['t'])/w_)); ob.hide_render= s<=0 or (p['via'] and c>.985)
        if p['via'] and c>.88: s=min(s,(.985-c)/.105)
        ob['cut']=float(z0+(z1-z0+.06)*s) if s<1 else 99.; ob.update_tag()
        if ID=='eiffel': zc=ZMAX*(.62*c+.38*c*c)*1.03-.03; ob['cut']=float(zc) if c<1 else 99.; ob.hide_render=bool(zc<=z0)
        if ID=='towerbridge' and not p['via']:
            x0,x1=sorted((abs(p['bb'][0][0]),abs(p['bb'][1][0]))); T5=p['t0']*5; gr=None
            if T5>2.45 and p['bb'][1][0]-p['bb'][0][0]>12*SC and not (3.3<T5<3.38):
                gr=(.47,.62,-31,0) if T5<3.2 else (.84,.97,-31,0) if p['leva'] else (.64,.76,47,118) if p['bb'][1][2]<13*SC else (.74,.87,47,118)
            if gr:
                k=min(1,max(0,(c-gr[0])/(gr[1]-gr[0]))); X=(gr[2]+(gr[3]-gr[2])*k)*SC; ob['cut']=99.; ob['segno']=1. if gr[2]>0 else -1.; ob['cutx']=float(X) if k<1 else 99.; ob.hide_render=bool(k<=0)
        if p['leva']: a=min(1,max(0,(t-.72)/.12)); ob.rotation_euler[1]=-p['leva']*1.2*a*a*(3-2*a)
    if 'vivo' in globals(): vivo(t)
def camera(t):
    a=INQ['a0']+(INQ['a1']-INQ['a0'])*t; d=INQ['d']*70/36; T=Vector((0,INQ.get('y',0),INQ['z'])); el=INQ['el']; cam.dof.focus_distance=d-.4
    co.location=T+Vector((math.sin(-a)*math.cos(el),-math.cos(a)*math.cos(el),math.sin(el)))*d; co.rotation_euler=(T-co.location).to_track_quat('-Z','Y').to_euler()
    s=Vector((-7,-4.5,7)); s.rotate(Matrix.Rotation(-a*.6,3,'Z')); SOLE.rotation_euler=(-s).to_track_quat('-Z','Y').to_euler()
for t in FR.split(','):
    k=t; f=f'{OUT}/{ID}_{t}.png'
    if os.path.exists(f): continue
    t=int(t)/63; a=time.time(); stato(t); camera(t); sc.render.filepath=f; bpy.ops.render.render(write_still=True); print('RESO',ID,t,round(time.time()-a,1),flush=True)

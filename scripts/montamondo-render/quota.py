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
    v=np.concatenate(vs); f=np.concatenate(fs); me=bpy.data.meshes.new(f'p{k}'); me.from_pydata(v.tolist(),[],f.tolist())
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
ZMAX=max(z1 for *_,z1 in PZ); 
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

r=[]
for n in range(64):
    stato(n/63); r.append(int(round(max([0]+[min(z1,ob['cut']) for ob,p,z0,z1 in PZ if not p['via'] and not ob.hide_render])/SC)))
r=[min(x,M['metri']) for x in r]
for a in range(1,64): r[a]=max(r[a],r[a-1])
if ID!='eiffel' or 1: r=[x if n<44 else M['metri'] for n,x in enumerate(r)]
print('QUOTA',json.dumps({ID:r}))

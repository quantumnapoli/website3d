# converte DROID.obj in droid.bin + droid.json (parti per materiale, posizioni int16 quantizzate, normali int8)
import numpy as np, json, sys
# uso: python3 convert.py sorgente.obj cartella-di-uscita
SRC, OUT = sys.argv[1], sys.argv[2]
V=[];N=[];objs=[];cur=None;mtl=None
for line in open(SRC):
    t=line.split()
    if not t: continue
    if t[0]=='v': V.append([float(x) for x in t[1:4]])
    elif t[0]=='vn': N.append([float(x) for x in t[1:4]])
    elif t[0]=='o': cur={'name':t[1],'groups':{}};objs.append(cur)
    elif t[0]=='usemtl': mtl=t[1]
    elif t[0]=='f':
        c=[(int(a.split('/')[0])-1,int(a.split('/')[2])-1) for a in t[1:]]
        g=cur['groups'].setdefault(mtl,[])
        for i in range(1,len(c)-1): g.append((c[0],c[i],c[i+1]))
V=np.array(V,np.float32);N=np.array(N,np.float32)
objs=[o for o in objs if not o['name'].startswith(('FLOOR','ENV'))]
allv=np.concatenate([V[[a for f in g for a,_ in f]] for o in objs for g in o['groups'].values()])
lo=allv.min(0);hi=allv.max(0);scale=(hi-lo).max()/65000.0
pos=[];nor=[];idx=[];parts=[];vbase=0
for o in objs:
    for m,f in o['groups'].items():
        key={};lp=[];ln=[];li=[]
        for tri in f:
            for c in tri:
                k=key.get(c)
                if k is None:
                    k=key[c]=len(lp);lp.append(V[c[0]]);ln.append(N[c[1]])
                li.append(k)
        lp=np.array(lp);ln=np.array(ln)
        q=np.round((lp-lo)/scale-32500).astype(np.int16)
        nn=np.round(ln/np.linalg.norm(ln,axis=1,keepdims=True).clip(1e-6)*127).astype(np.int8)
        parts.append({'obj':o['name'].split('_')[0],'mtl':m,'v0':len(pos) and sum(len(p) for p in pos),'vn':len(lp),'i0':sum(len(i) for i in idx),'in':len(li)})
        pos.append(q);nor.append(nn);idx.append(np.array(li,np.uint16 if len(lp)<65536 else np.uint32))
assert all(i.dtype==np.uint16 for i in idx)
P=np.concatenate(pos);Nn=np.concatenate(nor);I=np.concatenate(idx)
# pivot di anca e ginocchio dalle geometrie
def pts(name):
    o=[o for o in objs if o['name'].split('_')[0]==name][0]
    return V[list({a for g in o['groups'].values() for f in g for a,_ in f})]
piv={}
for k in '1234':
    th=pts('THIGH.00'+k);sh=pts('SHIN.00'+k)
    side=np.sign(th[:,0].mean())
    d=th[:,0]*side
    hip=th[d<d.min()+0.15].mean(0); knee=th[d>d.max()-0.25].mean(0)
    foot=sh[sh[:,1]<sh[:,1].min()+0.1].mean(0)
    piv[k]={'hip':hip.round(4).tolist(),'knee':knee.round(4).tolist(),'foot':foot.round(4).tolist()}
buf=P.tobytes()+Nn.tobytes()
pad=(-len(buf))%4; buf+=b'\0'*pad
off_i=len(buf); buf+=I.tobytes()
open(OUT + '/droid.bin','wb').write(buf)
json.dump({'lo':lo.tolist(),'scale':float(scale),'vcount':len(P),'icount':len(I),'nOff':len(P)*6,'iOff':off_i,'parts':parts,'legs':piv},open(OUT + '/droid.json','w'),indent=1)
print(len(P),len(I),len(buf)/1e6,'MB');print(json.dumps(piv,indent=0))

import csv,json,math,struct,sys
S='/home/user/website3d/sites/voltastella/dati/'
R=math.radians
rows=[r for r in csv.DictReader(open('hyg/hyg.csv')) if r['proper']!='Sol']
def f(r,k): return float(r[k]) if r[k] else 0.
# posizioni kepleriane approssimate JPL (1800-2050)
def pos(el,T):
    a,e,I,L,w,O=[x+y*T for x,y in el]; M=(L-w+180)%360-180; om=w-O; E=R(M)
    for _ in range(12): E-= (E-e*math.sin(E)-R(M))/(1-e*math.cos(E))
    x=a*(math.cos(E)-e); y=a*math.sqrt(1-e*e)*math.sin(E); co,so,cO,sO,cI,sI=math.cos(R(om)),math.sin(R(om)),math.cos(R(O)),math.sin(R(O)),math.cos(R(I)),math.sin(R(I))
    return ((co*cO-so*sO*cI)*x+(-so*cO-co*sO*cI)*y,(co*sO+so*cO*cI)*x+(-so*sO+co*cO*cI)*y,so*sI*x+co*sI*y)
EL={'terra':[(1.00000261,.00000562),(.01671123,-.00004392),(-.00001531,-.01294668),(100.46457166,35999.37244981),(102.93768193,.32327364),(0,0)],
'saturno':[(9.53667594,-.0012506),(.05386179,-.00050991),(2.48599187,.00193609),(49.95424423,1222.49362201),(92.59887831,-.41897216),(113.66242448,-.28867794)]}
T=(2461649.5-2451545)/36525 # 1 set 2027 0h UT
import datetime
jd=(datetime.datetime(2027,9,1)-datetime.datetime(2000,1,1,12)).total_seconds()/86400+2451545; T=(jd-2451545)/36525
t=pos(EL['terra'],T);s=pos(EL['saturno'],T);v=[b-a for a,b in zip(t,s)];d=math.sqrt(sum(x*x for x in v));e=R(23.43928)
q=(v[0],math.cos(e)*v[1]-math.sin(e)*v[2],math.sin(e)*v[1]+math.cos(e)*v[2]); ra=math.atan2(q[1],q[0])%(2*math.pi); de=math.asin(q[2]/d)
print('Saturno RA h',ra*12/math.pi,'dec',math.degrees(de),'dist UA',d,'km',d*149597870.7)
u=[x/d for x in q]
buf=bytearray(); n=0; deep=0; rows.sort(key=lambda r:f(r,'mag'))
for r in rows:
    m=f(r,'mag'); a,b=f(r,'rarad'),f(r,'decrad'); x,y,z=math.cos(b)*math.cos(a),math.cos(b)*math.sin(a),math.sin(b)
    near=x*u[0]+y*u[1]+z*u[2]>math.cos(R(5))
    if m>7.9 and not (near and m<=11): continue
    if m>7.9: deep+=1
    buf+=struct.pack('<hhhBB',round(x*32767),round(y*32767),round(z*32767),max(0,min(255,round((m+1.5)*20))),max(0,min(255,round((f(r,'ci')+.4)*100)))); n+=1
open(S+'stelle.bin','wb').write(buf); print(n,'stelle, profonde',deep,len(buf))
FIG={
'scorpione':('Sco','Bet-1 Del Pi Sig Alp Tau Eps Mu-1 Zet-2 Eta The Iot-1 Kap Lam','0-1 1-2 1-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-11 11-12 12-13'),
'cigno':('Cyg','Alp Gam Eta Bet-1 Del Eps Zet','0-1 1-2 2-3 1-4 1-5 5-6'),
'cassiopea':('Cas','Bet Alp Gam Del Eps','0-1 1-2 2-3 3-4'),
'orione':('Ori','Alp Gam Del Eps Zet Kap Bet Lam','0-7 7-1 0-4 1-2 2-3 3-4 4-5 2-6'),
'lira':('Lyr','Alp Zet-1 Bet Gam Del-2','0-1 1-2 2-3 3-4 4-1'),
'aquila':('Aql','Alp Gam Bet Del Zet The Lam','1-0 0-2 0-3 3-4 3-6 2-5'),
'orsa':('UMa','Eta Zet Eps Del Gam Bet Alp','0-1 1-2 2-3 3-4 4-5 5-6 6-3'),
'pegaso':('Peg','Alp Bet Gam Eps The Zet','0-1 0-2 0-5 5-4 4-3'),
'toro':('Tau','Alp Gam Eps Bet Zet Lam','1-0 1-2 2-3 0-4 1-5'),
'sagittario':('Sgr','Gam-2 Del Eps Zet Tau Sig Phi Lam','0-1 1-2 2-0 2-3 3-4 4-5 5-6 6-3 6-7 7-1'),
}
idx={}
for r in rows:
    if r['bayer'] and r['con']: idx.setdefault((r['con'],r['bayer']),r)
out={}
for k,(c,st,ed) in FIG.items():
    V=[]
    for b in st.split():
        r=idx.get((c,b)) or idx.get((c,b.split('-')[0])) or idx.get((c,b+'-1'))
        if not r: print('MANCA',c,b); continue
        V.append([round(f(r,'rarad'),5),round(f(r,'decrad'),5),f(r,'mag'),r['proper'],round(f(r,'ci'),2),round(f(r,'dist')*3.26156)])
    E=[[int(a) for a in x.split('-')] for x in ed.split()]
    if k=='pegaso': # Alpheratz chiude il quadrato
        r=idx[('And','Alp')]; V.append([round(f(r,'rarad'),5),round(f(r,'decrad'),5),f(r,'mag'),r['proper'],round(f(r,'ci'),2),round(f(r,'dist')*3.26156)]); E+=[[1,6],[2,6]]
    out[k]={'s':V,'l':E}; print(k,[(v[3],v[2]) for v in V])
open(S+'figure.js','w').write('// Generato da scripts/v6-render/voltastella/dati.py dal catalogo HYG 4.1 (CC BY-SA 4.0): [ascensione retta, declinazione, magnitudine, nome, indice di colore, anni luce]\nexport const FIGURE = '+json.dumps(out,separators=(',',':'),ensure_ascii=False)+';\n')

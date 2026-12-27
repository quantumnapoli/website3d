# anello che gira, fondo trasparente. uso: giro.py eroe|metallo|pietra <LxA> <campioni> <cartella> <nome> <angoli>
import sys,os; exec(open(os.path.dirname(os.path.abspath(__file__))+'/lib.py').read())
MODO,RES,SPP,OUT,NOME,AN=sys.argv[1:7]; W,H=map(int,RES.split('x'))
motore(W,H,int(SPP),True,12,.025); mondo("#6b6a66","#f6f5f2",.7)
NOMI=NOME.split(','); NOME=NOMI[0]
me=NOME if MODO=='metallo' else 'bianco' if MODO=='pietra' else NOME.split('-')[0]; pi_=NOME if MODO=='pietra' else 'diamante' if MODO=='metallo' else NOME.split('-')[1]
exec(open(os.path.dirname(os.path.abspath(__file__))+'/studio.py').read())
e,met,gem=anello(me,pi_); co=camera(190,1.6)
if MODO=='eroe': guarda(co,(0,-17.6,8.2),(0,0,.17),(0,-.3,.9)); co.data.lens=212
else:
    el=R(24.5); guarda(co,(0,-19*math.cos(el),.255+19*math.sin(el)),(0,0,.255),(0,-.3,.9)); co.data.lens=36*19/3.2
    if MODO=='metallo':
        gem.is_holdout=True; p=mesh('terra',[(-9,-9,-RI-.155),(9,-9,-RI-.155),(9,9,-RI-.155),(-9,9,-RI-.155)],[(0,1,2,3)],None,None,0); p.is_shadow_catcher=True; p.visible_glossy=False; p.visible_transmission=False
    else:
        for o in met: o.is_holdout=True
# le altre varianti si ottengono cambiando il materiale agli stessi oggetti
for n in NOMI:
    if MODO=='metallo': m=oro('o'+n,n); [o.data.materials.clear() or o.data.materials.append(m) for o in met]
    if MODO=='pietra': gem.data.materials.clear(); gem.data.materials.append(gemma('g'+n,n,.42))
    os.makedirs(f'{OUT}/{n}',exist_ok=True)
    for a in AN.split(','): e.rotation_euler[2]=R(float(a)); scatta(f'{OUT}/{n}/{a}.png')

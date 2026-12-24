# pietre sciolte per l'apertura, fondo trasparente. uso: sciolte.py <lato> <campioni> <cartella> [nomi]
import sys,os; exec(open(os.path.dirname(os.path.abspath(__file__))+'/lib.py').read())
S,SPP,OUT=sys.argv[1:4]; motore(int(S),int(S),int(SPP),True,12,.02); mondo("#5b5e5a","#f6f5f2",.75)
exec(open(os.path.dirname(os.path.abspath(__file__))+'/studio.py').read()); 
for i in range(9): a=i*2.4; pannello('p',(5*math.cos(a),-6+5*math.sin(a),6+i*.5),(0,0,0),.35,.35,70)
co=camera(190); guarda(co,(0,-17,8),(0,0,0)); 
Q={'smeraldo':(smeraldo,'smeraldo',(.62,.62,.62),(48,14,28)),'zaffiro':(brillante,'zaffiro',(.95,.70,.72),(38,-18,20)),'rubino':(brillante,'rubino',(.72,.72,.72),(62,22,0)),'diamante':(brillante,'diamante',(.74,.74,.74),(30,-24,8)),'diamante2':(brillante,'diamante',(.72,.72,.72),(118,10,20))}
for n in (sys.argv[4].split(',') if len(sys.argv)>4 else Q):
    f,g,s,r=Q[n]; o=f('g',gemma('g',g,s[0]*1.25)); o.scale=s; o.rotation_euler=[R(x) for x in r]; o.location=(0,0,.12); co.data.lens=250; scatta(f'{OUT}/{n}.png'); bpy.data.objects.remove(o)

# gruppo.py <vista> <out> <LxA> <spp> <riv:notte> …  un solo turno in coda per poche immagini ferme; salta quelle già fatte
import sys, os, subprocess; B=os.path.dirname(os.path.abspath(__file__)); v,o,d,s=sys.argv[1:5]
for x in sys.argv[5:]:
    r,n=x.split(':'); f=f'{o}/{v}_{r}{"_n" if n=="1" else ""}_1.0000.png'
    if not os.path.exists(f): subprocess.run([sys.executable,'-I',B+'/scena.py',v,o,d,s,'1.0','riv='+r,'notte='+n])

# i sei oggetti finali in un solo turno di coda
import subprocess,sys,os
W='/tmp/claude-0/s/628897985262/scratchpad/v6/nerobosco/'
for n,r in (('salsa','900x1180'),('taglia','1400x700'),('ciotola','1200x1000'),('burro','1000x900'),('olio','640x1180'),('sale','900x1180')):
    if not os.path.exists(W+f'fin/{n}.png'): subprocess.run([sys.executable,'-I',W+'py/scena.py',n,W+'fin',r,'22'],check=True)

# un turno di coda, più lavori di fila: ogni finitura vuole un processo suo
import subprocess,sys,os
for a in sys.argv[1:]:
    v,o,r,n,l=a.split(':'); l=','.join(j for j in l.split(',') if not os.path.exists(f'{o}/{j}.png'))
    if l: subprocess.run([sys.executable,'-I','scena.py',v,o,r,n,l])

# più lavori brevi nello stesso turno di coda: gruppo.py "film.py g … " "opere.py …"
import sys,subprocess
for j in sys.argv[1:]: subprocess.run([sys.executable,'-I',*j.split()])

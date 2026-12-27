# un solo turno di coda per più lavori brevi: gruppo.py "arg1 arg2 …" "arg1 …"
import sys, subprocess
for a in sys.argv[1:]: subprocess.run([sys.executable, '-I', *a.split()])

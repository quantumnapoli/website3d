#!/bin/bash
# tutti i finali, a turni di pochi minuti: salta quelli già fatti
cd "$(dirname "$0")"
L(){ ../rend.sh finale lotto.py "$@" 2>&1 | grep -E "RESO|Error" >> fin.log; }
s(){ seq -f "$1%03g" -s, $2 $3 $4; }
G=1400x860; P=640x1280; C=d:fin/c:1400x1000:13
while pgrep -f "scena.py d fin/d 1400x860 9 m002" >/dev/null; do sleep 2; done
L d:fin/d:$G:9:$(s m 2 2 24),$(s m 25 2 49)
L $C:crovere $C:cbianco $C:cantracite $C:csalvia $C:cnoce $C:cbronzo
L d:fin/d:$G:12:s1,s2,s3,a000 d:fin/d:$G:9:$(s a 2 2 16)
L m:fin/m:$P:9:$(s m 2 2 20),$(s m 21 2 39) m:fin/m:$P:12:s1,s2,s3,a000
L m:fin/m:$P:9:$(s a 2 2 12),$(s m 1 2 20),$(s m 22 2 38)
L d:fin/d:$G:9:$(s m 1 2 24)
L d:fin/d:$G:9:$(s m 26 2 48)
L d:fin/d:$G:9:$(s a 1 2 16) m:fin/m:$P:9:$(s a 1 2 12)
echo FINE >> fin.log

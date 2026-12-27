cd "$(dirname "$0")"; mkdir -p still2; for i in eiffel colosseo towerbridge tajmahal sydney; do ../bpyenv/bin/python -I scena.py $i still2 2000x1600 32 1 2>&1 | grep -E "Error"; done; echo FINE

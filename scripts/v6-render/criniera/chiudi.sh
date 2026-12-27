cd /tmp/claude-0/s/628897985262/scratchpad/v6/criniera
for k in p g t; do rm -f pronti/$k/*.png; python3 -I script/monta.py $k; done; rm -f /home/user/website3d/sites/criniera/media/cav/*.webp /home/user/website3d/sites/criniera/media/cav-p/*.webp; python3 -I script/impacca.py g t p; echo CHIUSO

from PIL import Image; import glob,os
B='/tmp/claude-0/s/628897985262/scratchpad/v6/scatolone/cut/'; O='/home/user/website3d/sites/scatolone/media/'
t=0
for f in glob.glob(B+'*.png'):
    n=os.path.basename(f)[:-4]; Image.open(f).save(O+n+'.webp',quality=86,method=6,alpha_quality=92); t+=os.path.getsize(O+n+'.webp')
Image.open(B+'cartone.jpg').save(O+'cartone.webp',quality=82,method=6); print(t)

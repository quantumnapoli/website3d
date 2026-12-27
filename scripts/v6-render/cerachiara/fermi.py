from PIL import Image
B='/tmp/claude-0/s/628897985262/scratchpad/v6/cerachiara/fissi/'; M='/home/user/website3d/sites/cerachiara/media/'
for n in ('fermo','fermo-p','fermo2'): Image.open(B+n+'.png').convert('RGB').save(M+n+'.webp',quality=86,method=6)
Image.open(B+'thumb.png').convert('RGB').resize((1200,750)).save(M+'thumb.jpg',quality=88)

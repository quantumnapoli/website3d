import sys; from PIL import Image
S='/home/user/website3d/sites/filabianca/media/'
def w(src,dst,W,q=84):
    im=Image.open(src); im=im.convert('RGBA' if im.mode=='RGBA' else 'RGB'); h=round(im.height*W/im.width); im.resize((W,h),Image.LANCZOS).save(S+dst,quality=q,method=6,alpha_quality=92); import os; print(dst,(W,h),os.path.getsize(S+dst)//1024,'KB')
w('cut_t1.png','treccia.webp',1900); w('cut_t1.png','treccia-p.webp',1000); w('cut_t2.png','treccia2.webp',1100)
w('cut_p1.png','palla.webp',1100); w('cut_p1.png','palla-p.webp',560); w('cut_b1.png','burrata.webp',1500); w('cut_b1.png','burrata-p.webp',820)
w('env/mani/s.jpg','mani.webp',2000,80); w('env/mani/s.jpg','mani-p.webp',1100,78)

from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
import numpy as np, math
W="/tmp/claude-0/s/628897985262/scratchpad/v6/salidritto";S="/home/user/website3d/sites/salidritto/media/"
def sv(i,n,q=80): i.save(S+n,quality=q,method=6); print(n,i.size)
q=Image.open(W+"/shot/q.png")
sv(q.crop((6,14,401,1990)).resize((300,1500),Image.LANCZOS),"anta-s.webp",86)
sv(q.crop((406,14,814,1990)).resize((300,1500),Image.LANCZOS),"anta-d.webp",86)
# trama d'acciaio spazzolato per la pulsantiera
sv(q.crop((420,1000,800,1900)).resize((420,1000)),"acciaio.webp",80)
# parete vera: grana e ombre, senza colore
im=Image.open(W+"/porta/a.jpg").convert("L").crop((40,500,960,3560)).resize((460,1530),Image.LANCZOS)
a=np.asarray(im).astype(np.float32); f=a/np.percentile(a,90)
b=np.concatenate([f,f[:,::-1]],1)
b=1-(1-b)*1.5
sv(Image.fromarray(np.clip(b*250,0,255).astype(np.uint8)).convert("RGB"),"parete.webp",82)
# mondi fissi
c=Image.open(W+"/casa/a.jpg").convert("RGB")
c=ImageEnhance.Color(ImageEnhance.Brightness(c).enhance(1.06)).enhance(1.12)
sv(c.resize((1800,1200),Image.LANCZOS),"casa.webp",80); sv(c.crop((1500,0,4500,3744)).resize((1000,1248),Image.LANCZOS),"casa-t.webp",78)
o=Image.open(W+"/osp/a.jpg").convert("RGB")
o=ImageEnhance.Color(ImageEnhance.Brightness(o).enhance(1.08)).enhance(1.18)
o=o.crop((60,0,3400,2345))
sv(o.resize((1800,1264),Image.LANCZOS),"ospedale.webp",80); sv(o.crop((570,0,2670,2345)).resize((1000,1117),Image.LANCZOS),"ospedale-t.webp",78)
# palloncini: i quattro davanti, contorno a goccia
src=Image.open(W+"/casa/a.jpg").convert("RGB").crop((2150,350,3500,1700))
B=[("p1",(48,115,332,505),208,500),("p3",(661,102,956,508),814,508),("p4",(956,118,1240,512),1071,512),("p2",(344,100,650,535),486,535)]
def goccia(x0,y0,x1,y1,kx,ky):
    cx=(x0+x1)/2; w=(x1-x0)/2; cy=y0+w*1.08
    pts=[]
    for i in range(181):
        t=math.pi+math.pi*i/180
        pts.append((cx+w*math.cos(t),cy+(cy-y0)*math.sin(t)))
    # fianchi fino al nodo
    r=[];l=[]
    for i in range(1,41):
        u=i/40; k=(1-u**2.0)**.86
        yy=cy+(ky-cy)*u
        r.append((kx*(u**1.6)+cx*(1-u**1.6)+(w*k),yy)); l.append((kx*(u**1.6)+cx*(1-u**1.6)-(w*k),yy))
    return pts+r+l[::-1]
for n,(x0,y0,x1,y1),kx,ky in B:
    m=Image.new("L",(src.width*2,src.height*2),0); d=ImageDraw.Draw(m)
    d.polygon([(x*2,y*2) for x,y in goccia(x0,y0,x1,y1,kx,ky)],fill=255)
    d.polygon([((kx+dx)*2,(ky+dy)*2) for dx,dy in((-7,-8),(7,-8),(10,26),(-10,26))],fill=255)
    m=m.resize(src.size,Image.LANCZOS).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    r=src.copy(); r.putalpha(m); r=r.crop((x0-6,y0-6,x1+6,ky+32)); r.save(W+f"/shot/{n}.png")
import colorsys
def tinta(i,h,s=1,v=1):
    a=np.asarray(i.convert("RGB").filter(ImageFilter.GaussianBlur(.9))).astype(np.float32)/255
    mx=a.max(2);mn=a.min(2);sat=(mx-mn)/np.maximum(mx,1e-4)*s
    sat=np.clip(sat,0,1);val=np.clip(mx*v,0,1)
    k=(np.array([5,3,1])[None,None]+h*6)%6
    k=np.clip(np.minimum(k,4-k),0,1)
    o=val[...,None]*(1-sat[...,None]*k)
    r=Image.fromarray((o*255).astype(np.uint8)); r.putalpha(i.getchannel("A")); return r
p1=Image.open(W+"/shot/p1.png");p3=Image.open(W+"/shot/p3.png");p4=Image.open(W+"/shot/p4.png");p2=Image.open(W+"/shot/p2.png")
for n,i in(("rosso",tinta(p1,.985,.95,1.12)),("blu",tinta(p3,.61,.92,.95)),("arancio",tinta(p4,.055,.95,1.06)),("verde",tinta(p2,.46,.9,1.0)),("rosa",tinta(p4,.93,.55,1.12))):
    i=i.resize((260,round(i.height*260/i.width)),Image.LANCZOS); i.save(S+"palla-"+n+".webp",quality=84,method=6)

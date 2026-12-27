import subprocess,sys,numpy as np
src=sys.argv[1]; r=subprocess.run(['ffmpeg','-v','error','-i',src,'-ac','2','-ar','48000','-f','f32le','-'],capture_output=True,check=True)
x=np.frombuffer(r.stdout,np.float32).reshape(-1,2).copy(); sr=48000; B=60/130
m=np.abs(x).max(1)
# attacco preciso del colpo grosso, dopo il vuoto
z=m[int(7.0*sr):int(7.7*sr)]; q=np.array([z[i:i+48].max() for i in range(0,len(z)-48,48)]); on=7.0+np.argmax(q>.5)/1000
print('attacco',on,'vuoto(ms piano prima):',int((q[:np.argmax(q>.5)]<.1).sum()))
da=on-16*B; print('partenza musica',round(da,3))
T=38*B; N=int(T*sr); out=np.zeros((N,2),np.float32)
def pezzo(b): i=int(round((da+b*B)*sr)); return i
g=28; salto=112
i0=pezzo(0); a=int(g*B*sr); pad=max(0,-i0); out[pad:a]=x[max(0,i0):i0+a]
j=pezzo(g+salto); s=x[j:j+N-a]; f=240
out[a:a+len(s)]=s; w=np.linspace(0,1,f)[:,None]; out[a-f:a]=out[a-f:a]*(1-w)+x[j-f:j]*w
out[-int(.12*sr):]*=np.linspace(1,0,int(.12*sr))[:,None]
print('livelli a mezzo colpo dalla giunta:',[round(20*np.log10(np.sqrt((out[int((26+k/2)*B*sr):int((26.5+k/2)*B*sr)]**2).mean())+1e-6),1) for k in range(24)])
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','-','out/musica.wav'],input=out.tobytes(),check=True)

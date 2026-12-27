// Montezucchero: gli shader. Il taglio (due pezzi con lo spessore) e la colata di glassa che porta la torta dopo.
export const N_GOCCE = 12;

/** Colata: il bordo della glassa che scende. fronte = quota della massa, gocce = x, punta, raggio (unità: altezza dello schermo). */
export const COLATA = `
#define RAP (ris.x/ris.y)
float unisci(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float colata(vec2 p){ float s=p.y-fronte-.013*sin(p.x*4.7+fronte*2.)-.007*sin(p.x*12.3+1.7); for(int i=0;i<${N_GOCCE};i++){ vec4 g=gocce[i]; if(g.z<=0.) continue; if(abs(p.x-g.x)>.2) continue;
  float r=g.z*mix(.74,1.,smoothstep(g.y-g.z*4.5,g.y,p.y)); s=unisci(s, length(vec2(p.x-g.x,max(p.y-g.y,0.)))-r, .05); } return s; }
/* Spessore lucido sul bordo della glassa. s = distanza (negativa dentro). */
vec3 glassa(vec3 c, vec2 p, float s, float largo){ float t=clamp(-s/largo,0.,1.); if(t>=1.) return c; vec2 e=vec2(.0016,0.); vec2 g=vec2(colata(p+e.xy)-colata(p-e.xy), colata(p+e.yx)-colata(p-e.yx))/(2.*e.x);
  float pend=1.-t; vec3 n=normalize(vec3(g*pend*pend*1.7, .62)); float l=dot(n,normalize(vec3(-.42,-.62,.66))); c*=mix(1.,.55+.62*max(l,0.),smoothstep(1.,.55,t));
  float sp=pow(max(dot(n,normalize(vec3(-.36,-.52,.98))),0.),46.); float sp2=pow(max(dot(n,normalize(vec3(.55,.25,.8))),0.),26.); return c + sp*.62*smoothstep(1.,.8,t) + sp2*.10; }
`;

/** Foto collocata: P = centro x, centro y, altezza (in schermi). */
export const POSA = `
/* Oltre il bordo alto la foto continua con la sua tinta sfocata: niente righe verticali. */
vec3 cieloDi(sampler2D C, vec2 u, vec3 c){ return u.y>.05?c:mix(textureLod(C,vec2(clamp(u.x,.03,.97),.06),6.).rgb,c,smoothstep(-.03,.05,u.y)); }
vec2 inFoto(vec2 uv, vec2 d, vec4 P){ return (uv-P.xy)*vec2(RAP/(d.x/d.y),1.)/P.z+.5; }
`;

const TAGLIO = `
float filo(float y, vec4 T, float asp, float k){ return T.x + (y-.6)*T.y/asp + ((rumore(vec2(y*13.,T.x*90.))-.5)*.0042 + (rumore(vec2(y*150.,T.x*31.))-.5)*.0011)*k; }
vec2 pezzo(vec2 u, vec2 d, float rot, vec2 perno, float asp){ vec2 q=(u-perno-d)*vec2(asp,1.); float s=sin(rot),c=cos(rot); q=vec2(c*q.x+s*q.y, -s*q.x+c*q.y); return q/vec2(asp,1.)+perno; }
/* La faccia interna di un pezzo: gli stessi strati della torta tagliata, visti di scorcio. e<0 fuori dal pezzo, X = quanto il bordo è lontano dal centro. */
vec4 faccia(sampler2D B, sampler2D M, vec2 p, float s, float X, vec4 T, vec4 G, vec4 H, vec2 dx, vec2 dy){
  float X0=T.x-G.x, r=textureLod(M,vec2(.5,p.y),0.).b*.5, z=sqrt(max(r*r-X0*X0,0.)); float w=H.z*max(X,0.)*z/G.y; if(s<0.||w<2.*dx.x||s>w) return vec4(0.);
  float f=s/w, a=(1.-f)*z/G.y, m=(H.x-H.y)/(G.w-G.z); float y=(p.y-a*(H.y-m*G.z))/(1.+a*m); r=textureLod(M,vec2(.5,y),0.).b*.5; z=sqrt(max(r*r-X0*X0,0.)); w=H.z*max(X,0.)*z/G.y; if(s>w) return vec4(0.); f=s/w;
  float x=G.x+H.w*(r-f*z); if(y<G.z-.012||y>G.w) return vec4(0.); float al=textureLod(M,vec2(x,y),0.).g; vec3 c=textureGrad(B,vec2(x,y),vec2(min(dx.x*z/w,dx.x*7.),0.),dy).rgb;
  return vec4(c*mix(1.,.72,smoothstep(.55,1.,f)), smoothstep(.35,.65,al)); }
/* T: x del taglio, pendenza, quota della punta, stato (0 intera, 1 aperta, 2 tagliata) · S: quanto si sono spostati sinistra e destra, quanto sono saliti · Q: rotazioni
   F: una bacca posata sul piatto davanti alla torta (centro, raggio, da dove prendere la crema che le sta dietro)
   G: centro, raggio, cima e base della faccia tagliata · H: salto alla base, salto in cima, scorcio, da che lato si legge la faccia */
vec3 scena(sampler2D A, sampler2D B, sampler2D M, vec2 d, vec4 P, vec4 T, vec4 S, vec4 Q, vec4 G, vec4 H, vec4 F, float conTitolo, vec2 uv){
  float asp=d.x/d.y, k=G.y/.27; vec2 u=inFoto(uv,d,P); vec2 dx=vec2(RAP/asp/P.z/ris.x,0.), dy=vec2(0.,1./P.z/ris.y); vec2 m=textureLod(M,u,0.).rg; vec3 c;
  bool intera=T.w<.5; if(intera) c=cieloDi(A,u,stesa(A,u,dx,dy)); else c=cieloDi(B,u,stesa(B,u,dx,dy));
  if(conTitolo>.5){ float s=scritta(uv); if(s>0.) c=mix(c,tintaTitolo,s*(1.-(intera?m.r:max(m.g,m.r*step(u.y,G.z))))); }
  if(intera){ if(T.z>0.){ float e=u.x-filo(u.y,T,asp,k), dentro=m.r*smoothstep(T.z+.006,T.z-.006,u.y); float sc=smoothstep(.0026*k,.0006*k,abs(e)), la=smoothstep(.0072*k,.003*k,abs(e+.0008*k)); c=mix(c,min(c*1.10+.07,1.),la*dentro*.8); c=mix(c,c*.22,sc*dentro); } return c; }
  if(T.w>1.5) return c;
  if(F.z>0.&&Q.z>0.){ float b=length((u-F.xy)*vec2(asp,1.23))/F.z; if(b<1.4) c=mix(c,textureGrad(B,u-vec2(0.,F.z*2.),dx,dy).rgb,smoothstep(1.4,1.25,b)); }
  float base=G.w+H.x; vec2 pd=vec2(G.x+G.y*.9,base), ps=vec2(G.x-G.y*.9,base);
  vec2 R=pezzo(u,vec2(S.y,S.w),Q.y,pd,asp), L=pezzo(u,vec2(-S.x,S.z),Q.x,ps,asp); float eR=R.x-filo(R.y,T,asp,k), eL=filo(L.y,T,asp,k)-L.x;
  /* ombre: i pezzi sul piatto e sulla faccia tagliata (la luce viene da sinistra) */
  float corpo=m.g*smoothstep(G.z-.02,G.z+.03,u.y); c*=1.-.52*corpo*exp(-max(-eL,0.)/(.05*k))*smoothstep(0.,.02,S.x+S.y); c*=1.-.24*corpo*exp(-max(-eR,0.)/(.02*k));
  float oR=textureLod(M,R+vec2(-.012,-.02),3.).r*smoothstep(-.03*k,.02*k,eR), oL=textureLod(M,L+vec2(-.012,-.02),3.).r*smoothstep(-.03*k,.02*k,eL); c*=1.-.46*max(oR,oL)*smoothstep(G.w-.1,G.w+.02,u.y)*(1.-c*.72);
  vec4 f=faccia(B,M,R,-eR,T.x+S.y-G.x,T,G,H,dx,dy); c=mix(c,min(f.rgb*1.05,1.),f.a); f=faccia(B,M,L,-eL,G.x-T.x+S.x,T,G,H,dx,dy); c=mix(c,f.rgb*.66,f.a);
  float px=dx.x*.9, a=textureLod(M,R,0.).r*smoothstep(-px,px,eR); if(a>0.){ vec2 z=R; if(length((z-F.xy)*vec2(asp,1.23))<F.z*1.35) z.x+=F.w; vec3 w=textureGrad(A,z,dx,dy).rgb; w=mix(w,min(w*1.12+.09,1.),smoothstep(.0062*k,.0012*k,eR)); c=mix(c,w,a); }
  a=textureLod(M,L,0.).r*smoothstep(-px,px,eL); if(a>0.){ vec2 z=L; if(length((z-F.xy)*vec2(asp,1.23))<F.z*1.35) z.x+=F.w; vec3 w=textureGrad(A,z,dx,dy).rgb; w=mix(w,min(w*1.12+.09,1.),smoothstep(.0062*k,.0012*k,eL)); c=mix(c,w,a); }
  if(F.z>0.){ vec2 w=u+vec2(Q.z,0.); float b=length((w-F.xy)*vec2(asp,1.23))/F.z; if(b<1.4){ vec3 g=textureGrad(B,w,dx,dy).rgb; c=mix(c,g,max(smoothstep(1.,.93,b),smoothstep(1.32,1.2,b)*step(w.y,F.y-F.z*.55)*smoothstep(.40,.30,g.r))); } } /* la bacca sul piatto rotola davanti al pezzo che la spinge */
  return c; }
`;

/** Titolo dell'apertura con le sue gocce, disegnato dietro la torta. */
const TITOLO = `
float scritta(vec2 uv){ float a=texture(T,uv).a; vec2 p=vec2(uv.x*RAP,uv.y); float s=1e3; for(int i=0;i<8;i++){ vec4 g=goccioline[i]; if(g.w<=0.||p.y<g.y) continue; float h=clamp((p.y-g.y)/max(g.z-g.y,1e-4),0.,1.);
  float r=g.w*mix(mix(1.,.6,smoothstep(0.,.45,h)),.86,smoothstep(.55,1.,h)); s=min(s,length(p-vec2(g.x,mix(g.y,g.z,h)))-r); } return max(a,smoothstep(.75/ris.y,-.75/ris.y,s)); }
`;
/** Sotto la fotografia il piano d'appoggio continua: la riga si sfuma sempre di più allontanandosi, senza strisce. */
const PIANO = `
vec3 piano(sampler2D S, float x, float y, float d){ vec3 s=vec3(0.); float w=0.; d=min(d,.5); for(int i=-6;i<=6;i++){ float k=float(i)/6.; float g=exp(-k*k*2.2); s+=g*texture(S,vec2(clamp(x+k*d,.004,.996),y)).rgb; w+=g; } return s/w; }
/* E sopra: dove la riga è solo sfondo si usa una tinta liscia, dove passa il filo di glassa (o la lama) resta lui. */
vec3 cieloDi4(sampler2D S, float x, float y, vec3 c){ vec3 a=texture(S,vec2(.02,y)).rgb,b=texture(S,vec2(.30,y)).rgb,d=texture(S,vec2(.70,y)).rgb,e=texture(S,vec2(.98,y)).rgb; vec3 s=x<.30?mix(a,b,(x-.02)/.28):x<.70?mix(b,d,(x-.30)/.40):mix(d,e,(x-.70)/.28); return mix(s,c,smoothstep(.05,.11,length(c-s))); }
`;
/** La glassa che si versa: fotogrammi 16:9. In alto la prima riga si allunga, così il filo di glassa arriva sempre dal bordo dello schermo. */
const VERSATA = PIANO + `
vec3 versata(vec2 uv){ vec2 u=inFoto(uv,Sd,postaS); float su=u.y; u.y=max(u.y,.026); vec2 q=vec2(clamp(u.x,.004,.996),min(u.y,.995)); vec3 c=texture(S,q).rgb; if(su<.05) c=mix(cieloDi4(S,q.x,.026,c),c,smoothstep(.01,.05,su)); if(u.y>.985) c=mix(c,piano(S,q.x,.985,(u.y-.985)*1.1),smoothstep(.985,1.02,u.y)); float f=smoothstep(.80,1.,uv.y); return mix(c,vec3(.290,.169,.573),f*f); }
`;

export const FRAG_TORTE = COLATA + POSA + TITOLO + TAGLIO + VERSATA + `
vec3 una(float i, vec2 uv){ if(i<.5){ if(tipo0>1.5) return tinta0; if(tipo0>.5) return versata(uv); return scena(A0,B0,M0,A0d,posta0,taglio0,mossa0,giro0,geo0,salto0,bacca0,titolo0,uv); }
  if(tipo1>1.5) return tinta1; if(tipo1>.5) return versata(uv); return scena(A1,B1,M1,A1d,posta1,taglio1,mossa1,giro1,geo1,salto1,bacca1,0.,uv); }
void main(){ if(cala<=0.){ o=vec4(una(0.,v),1.); return; }
  vec2 p=vec2(v.x*RAP,v.y); float s=colata(p), px=1./ris.y, m=smoothstep(px,-px,s); vec3 c0=vec3(0.), c1=vec3(0.);
  if(m<1.){ c0=una(0.,v); c0*=1.-.42*smoothstep(.045,-.012,colata(p-vec2(.010,.018))); } if(m>0.){ float k=smoothstep(fronte-.015,fronte-.20,p.y); c1=vec3(0.); if(k>0.) c1=una(1.,v); c1=glassa(mix(tinta1,c1,k),p,s,.021); }
  o=vec4(mix(c0,c1,m),1.); }`;

/** Una torta per volta su fondo pieno: la nuova arriva con la colata. foto = 1 legge una foto con il suo fondo, 0 una figura su tinta. */
export const FRAG_VERSA = COLATA + POSA + `
vec3 figura(sampler2D C, vec2 d, vec4 P, vec4 F, vec2 uv){ if(F.w<-.5) return F.rgb; float asp=d.x/d.y; vec2 u=inFoto(uv,d,P), dx=vec2(RAP/asp/P.z/ris.x,0.), dy=vec2(0.,1./P.z/ris.y); if(F.w>.5) return cieloDi(C,u,stesa(C,u,dx,dy));
  vec2 q=abs(u-.5); if(max(q.x,q.y)>.499) return F.rgb; return textureGrad(C,u,dx,dy).rgb; }
void main(){ if(cala<=0.){ o=vec4(figura(C0,C0d,posta0,fondo0,v),1.); return; }
  vec2 p=vec2(v.x*RAP,v.y); float s=colata(p), px=1./ris.y, m=smoothstep(px,-px,s); vec3 c0=vec3(0.), c1=vec3(0.);
  if(m<1.){ c0=figura(C0,C0d,posta0,fondo0,v); c0*=1.-.42*smoothstep(.045,-.012,colata(p-vec2(.010,.018))); } if(m>0.){ float k=smoothstep(fronte-.015,fronte-.20,p.y); c1=glassa(mix(fondo1.rgb,figura(C1,C1d,posta1,fondo1,v),k),p,s,.021); }
  o=vec4(mix(c0,c1,m),1.); }`;

/** La fetta che esce: stessa inquadratura allungata sopra e sotto. In un punto del video entra una seconda mano dall'angolo: lì si copre con il fondo. */
export const FRAG_FETTA = `
#define RAP (ris.x/ris.y)
` + POSA + PIANO + `void main(){ vec2 u0=inFoto(v,Sd,posta), u=vec2(clamp(u0.x,.003,.997),clamp(u0.y,taglia,.995)); vec3 c=texture(S,u).rgb; if(u0.y<taglia+.03&&taglia>.01) c=mix(cieloDi4(S,u.x,taglia,c),c,smoothstep(taglia,taglia+.03,u0.y));
  if(u0.y>.985) c=mix(c,piano(S,u.x,.985,(u0.y-.985)*1.1),smoothstep(.985,1.02,u0.y)); if(cielo>0.&&u0.y<taglia+.05) c=mix(c,mix(texture(S,vec2(.02,.05)).rgb,texture(S,vec2(.98,.05)).rgb,u.x),cielo*smoothstep(taglia+.05,taglia,u0.y));
  if(mano>0.){ float f=smoothstep(.755,.785,u.x)*smoothstep(.27,.23,u.y); vec3 b=mix(texture(S,vec2(.752,.06)).rgb, texture(S,vec2(.985,.34)).rgb, smoothstep(.752,.985,u.x)); c=mix(c,b,f*mano); }
  float g=smoothstep(.80,1.,v.y); c=mix(c,vec3(.627,.043,.071),g*g); o=vec4(c,1.); }`;

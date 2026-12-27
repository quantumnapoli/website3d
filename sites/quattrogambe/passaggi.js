// I passaggi fra le stanze, uno per programma. In ognuno: il mondo, poi la scritta, poi la cosa che passa (carta, lenzuolo, tapparella…), poi la sedia, sempre davanti.
// q = riquadro delle foto sullo schermo, l = riquadro della famiglia orizzontale, wa/wb = riquadri delle due scritte, k = 0..1 lungo il passaggio.

const BASE = `
const vec3 LU=vec3(.3,.6,.1);
vec2 uq(vec2 p){ vec2 u=(p-q.xy)/q.zw; u.x=1.-abs(1.-abs(u.x)); return u; }
vec2 qui(vec2 oriz, vec2 vert){ return q.xy+(largo>.5?oriz:vert)*q.zw; }
float sedia(vec2 p){ return texture(K,(p-q.xy)/q.zw).r; }
/* l'ombra morbida che la sedia lascia su ciò che le passa dietro */
float ombra(vec2 p){ return textureLod(K,(p-vec2(.012*ris.y/ris.x,.016)-q.xy)/q.zw,largo>.5?5.:4.2).r; }
float parola(sampler2D W, vec4 w, vec2 p){ vec2 u=(p-w.xy)/w.zw; float a=texture(W,u).a; return (u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)?a:0.; }
/* la scritta prende la luce della stanza in cui sta */
float luce(sampler2D R, vec2 u){ float L=0.; for(int i=0;i<4;i++) L+=.25*dot(textureLod(R,u+vec2(i<2?-.05:.05,(i%2)==0?-.07:.07),7.).rgb,LU); float M=dot(textureLod(R,vec2(.5),12.).rgb,LU); return .60+.40*clamp(L/max(M,.02),.2,1.12); }
/* la foto orizzontale che continua oltre i suoi bordi, per gli schermi verticali */
vec3 campo(sampler2D S, vec2 u){ vec3 n=textureGrad(S,clamp(u,0.,1.),dFdx(u),dFdy(u)).rgb; vec2 z=clamp(u,vec2(.05,.05),vec2(.95,.95));
  float f=max(max(smoothstep(.10,0.,u.y),smoothstep(.93,1.,u.y)),max(smoothstep(.05,0.,u.x),smoothstep(.95,1.,u.x))); return f<=0.?n:mix(n,textureLod(S,z,5.5).rgb,f); }
float piede(vec2 p, float s){ return 1.-s*smoothstep(.62,.80,p.y); }
float linea(float d){ float e=1.2/ris.y; return smoothstep(-e,e,d); }
vec3 esce(vec3 c){ return c+(caso(gl_FragCoord.xy)-.5)/200.; }
`;

// tinta della scritta e quanto si scurisce il pavimento sotto i testi chiari
const TINTE = [[[255, 238, 222], 0.20], [[255, 214, 60], 0.42], [[250, 244, 226], 0.45], [[214, 236, 255], 0.52], [[255, 226, 190], 0.38], [[255, 255, 255], 0], [[38, 44, 212], 0], [[14, 60, 140], 0], [[70, 24, 60], 0]];
const v3 = (c) => `vec3(${c.map((x) => (x / 255).toFixed(4)).join(',')})`;
/** Per la stanza i: f = la sola foto, m = foto con la scritta davanti. */
const stanza = (i, w, n) => i === 9
  ? `vec3 f${n}(vec2 p){ return campo(KL,(p-l.xy)/l.zw)*piede(p,.20); } vec3 m${n}(vec2 p){ return f${n}(p); }`
  : `vec3 f${n}(vec2 p){ return texture(R${i},uq(p)).rgb; }
     vec3 m${n}(vec2 p){ vec2 u=uq(p); vec3 c=texture(R${i},u).rgb*piede(p,${TINTE[i][1].toFixed(2)})${i === 3 ? '*mix(.34,1.,smoothstep(.02,.19,p.y))' : ''}; return mix(c, ${v3(TINTE[i][0])}*luce(R${i},u), parola(W${i},${w},p)); }`;

const PASSAGGI = [
  // 0 · rosso → terrazza: il fondale di carta si arrotola verso l'alto, con la scritta stampata sopra
  `void main(){ vec2 p=v; float s=sedia(p); float r=.05+.03*k, Y=1.02+r-k*(1.06+r*2.)+(p.x-.5)*.05*sin(k*7.)*(1.-k)*k*3.; float d=(p.y-Y)/r;
    vec3 a=mA(p), b=mB(p); a*=1.-.38*exp(-max(Y-r-p.y,0.)/.03)*step(.001,k); b*=1.-.55*exp(-max(p.y-Y-r,0.)/.075);
    float giro=k*34., linguetta=sin(giro), vis=step(0.,cos(giro)); float tondo=sqrt(max(1.-d*d,0.)); vec3 carta=vec3(.90,.27,.17)*(.30+.86*pow(tondo,.8))*(1.-.16*d); carta+=vec3(1.,.72,.6)*.22*exp(-pow((d+.38)/.16,2.));
    carta*=1.-.34*vis*exp(-pow((d-linguetta)/.035,2.)); carta*=1.-.25*vis*smoothstep(linguetta,linguetta-.5,d)*step(d,linguetta);
    vec3 w=mix(a,carta,linea(p.y-Y+r)); w=mix(w,b,linea(p.y-Y-r));
    vec3 c=mix(fA(p),fB(p),smoothstep(Y-.16,Y+.18,p.y)); o=vec4(esce(mix(w,c,s)),1.); }`,

  // 1 · terrazza → scuola: un lenzuolo si stacca dal filo e attraversa tutto, col vento
  `float pieghe(vec2 c){ return .60*sin(c.x*4.7+1.1*sin(c.y*1.9+t*1.2)+t*1.9)+.26*sin(c.x*10.3-c.y*2.7+1.5*sin(c.y*1.6-t*.9)+t*2.7)+.95*(rumore(c*vec2(3.1,.9)+vec2(t*.7,0.))-.5)+.16*(rumore(c*vec2(10.,1.7)+vec2(t*1.1,3.))-.5)-.30*abs(sin(c.x*3.6-c.y*.9+1.3*sin(c.y*1.4+t*.9)+t*.8))-.13*abs(sin(c.x*8.3+c.y*1.9+1.1*sin(c.y*2.3-t*1.1)+t*1.3)); }
   void main(){ vec2 p=v; float s=sedia(p), asp=ris.x/ris.y, onda=sin(p.y*4.6+t*2.6)*.6+sin(p.y*9.3-t*3.4)*.3; float amp=(.014+.045*p.y)/max(asp,.7);
    float E1=mix(1.10,-.14,smoothstep(0.,.54,k))+onda*amp, E2=mix(1.14,-.14,smoothstep(.46,1.,k))+(sin(p.y*5.1+t*2.2+1.)*.6+sin(p.y*11.-t*3.)*.3)*amp;
    vec2 c=vec2((p.x-E1)*asp,p.y); float e=.012, h=pieghe(c), hx=(pieghe(c+vec2(e,0.))-h)/e, hy=(pieghe(c+vec2(0.,e))-h)/e;
    float lu=clamp(.79-.048*hx-.030*hy+.09*h,.22,1.05); lu=mix(lu,smoothstep(.2,1.,lu),.45); vec3 tela=mix(vec3(.50,.52,.62),vec3(1.,.985,.95),lu); tela*=.985+.03*caso(floor(gl_FragCoord.xy*.5)); tela*=1.-.05*smoothstep(.2,1.,p.y);
    float b1=(p.x-E1)*asp, b2=(E2-p.x)*asp; float orlo=max(exp(-pow((b1-.030)/.0018,2.)),exp(-pow((b2-.030)/.0018,2.))); tela*=1.-.16*orlo; tela*=1.-.10*(step(b1,.030)+step(b2,.030));
    tela*=1.-.34*ombra(p);
    vec3 a=mA(p), b=mB(p); a*=1.-.30*exp(-max(E1-p.x,0.)*asp/.07)*step(.001,k); b*=1.-.32*exp(-max(p.x-E2,0.)*asp/.07);
    float m1=linea(b1), m2=linea(-b2); vec3 w=mix(a,tela,m1); w=mix(w,b,m2);
    float x1=smoothstep(E1-.10,E1+.10,p.x), x2=smoothstep(E2-.10,E2+.10,p.x); vec3 ch=mix(fA(p),fB(p),x2); ch*=1.+.10*x1*(1.-x2); o=vec4(esce(mix(w,ch,s)),1.); }`,

  // 2 · scuola → cucina: giù la tapparella, buio, poi si apre il frigo
  `void main(){ vec2 p=v; float s=sedia(p), asp=ris.x/ris.y, h=.056; float g=clamp(k/.46,0.,1.); g=g+.022*sin(g*37.)*(1.-g); float Y=mix(-.03,1.03,g);
    float z=(Y-p.y)/h, id=floor(z), f=fract(z); float chiusa=smoothstep(0.,.05,k-.47-id*.0042);
    vec3 fuori=textureLod(RA,uq(p),6.5).rgb*2.1+.10; float fori=smoothstep(.10,.055,abs(f-.09))*smoothstep(.33,.29,abs(fract(p.x*asp/.052+.5*mod(id,2.))-.5));
    vec3 stecca=vec3(.155,.145,.125)*(.34+.66*pow(sin(f*3.1416),.7))*(1.-.65*smoothstep(.46,.60,k)); stecca+=fuori*.05*(1.-smoothstep(.40,.58,k)); stecca=mix(stecca,fuori,fori*(1.-chiusa)); stecca*=1.-.28*smoothstep(.10,.0,f);
    float buio=smoothstep(.0,.48,k); vec3 a=mA(p)*(1.-.62*buio); a*=1.-.5*exp(-max(p.y-Y,0.)/.05)*step(.001,k);
    vec3 w=mix(a,stecca,linea(Y-p.y)); float base=exp(-pow((Y-p.y-.012)/.012,2.)); w=mix(w,vec3(.09,.08,.07),base*.8*step(p.y,Y));
    /* il frigo: prima lo spiraglio, poi la luce si allarga a ventaglio sul pavimento */
    float ap=smoothstep(.62,.97,k); vec2 F=qui(vec2(.79,.34),vec2(.77,.40)), D=(p-F)*vec2(asp,1.); float ang=abs(atan(-D.x,D.y+.0001)-.62)/3.1416, di=length(D)/max(asp,1.);
    float vent=smoothstep(ang-.16,ang+.05,ap*1.25)*smoothstep(di-.45,di+.02,ap*1.7), dentro=smoothstep(.16,.02,abs(D.x))*smoothstep(.34,.20,abs(D.y))*smoothstep(0.,.16,ap); float lu=max(max(vent,dentro),smoothstep(.82,1.,ap));
    float acceso=smoothstep(.60,.64,k); vec3 b=mB(p)*lu; w=mix(w,b,acceso);
    float strisce=mix(1.,.35+.65*fori,.35*step(p.y,Y)); vec3 ca=fA(p)*mix(1.,.13,smoothstep(Y+.12,Y-.22,p.y))*strisce*mix(1.,.45,smoothstep(.46,.58,k)); vec3 cb=fB(p)*(.10+.90*lu); o=vec4(esce(mix(w,mix(ca,cb,acceso),s)),1.); }`,

  // 3 · cucina → teatro: il sipario di velluto si chiude e si riapre
  `void main(){ vec2 p=v; float s=sedia(p), asp=ris.x/ris.y; float ch=smoothstep(0.,.42,k), ap=smoothstep(.54,1.,k); ap=ap*ap*(1.3-.3*ap); float moto=ch*(1.-ch)*4.-ap*(1.-ap)*4.;
    float lato=step(.5,p.x), x=mix(p.x,1.-p.x,lato); float L=mix(-.03,.512,ch)-ap*.56; float lembo=moto*.05*(p.y-.1)*(1.-p.y*.3)/max(asp,.8)+.006*sin(p.y*7.+lato*2.+t*.7)/max(asp,.8); float E=L-lembo;
    float u=clamp(x/max(E,.012),0.,1.), N=floor(4.5*max(asp,.62)+1.5); float un=u*N, fase=un+.55*(rumore(vec2(un*.9+lato*7.,2.))-.5)+(.05+.10*p.y)*sin(p.y*2.1+floor(un)*1.7+lato*3.+t*.5)+moto*.10*sin(p.y*4.+u*5.); float onda=.5+.5*sin(fase*6.2832), fitto=clamp(.30/max(E,.05),.6,1.6);
    vec3 vel=mix(vec3(.085,.004,.012),vec3(.40,.018,.030),pow(onda,1.5)); float lustro=pow(.5+.5*sin(fase*6.2832+1.1),6.); vel+=vec3(.60,.10,.09)*lustro*.30*(.45+.55*rumore(vec2(un*1.7,p.y*3.))); vel*=.90+.14*rumore(p*vec2(ris.x,ris.y)*.45); vel*=mix(1.12,.42,smoothstep(.0,1.05,p.y)); vel*=1.-.18*(fitto-.6)*(1.-onda);
    vel*=1.-.42*ombra(p); float bordo=(E-x)*asp; vel*=1.-.35*smoothstep(.014,0.,bordo); vel*=1.-.5*smoothstep(.004,0.,abs(p.y-.955));
    float m=linea(bordo); vec3 a=mA(p)*(1.-.45*exp(-max(-bordo,0.)/.06)*step(.001,k)), b=mB(p)*(1.-.5*exp(-max(-bordo,0.)/.08)); vec3 w=mix(mix(a,b,step(.48,k)),vel,m);
    float la=smoothstep(.36,.52,k), acc=smoothstep(.50,.95,k); vec3 c=mix(fA(p)*(1.-.35*la),fB(p)*mix(.45,1.,acc),smoothstep(.36,.62,k)); o=vec4(esce(mix(w,c,s)),1.); }`,

  // 4 · teatro → lavanderia: il faro si stringe e si spegne, buio, poi il neon che non vuole partire
  `void main(){ vec2 p=v; float s=sedia(p), asp=ris.x/ris.y; vec2 C=qui(vec2(.478,.52),vec2(.46,.60)); vec2 D=(p-C)*vec2(asp,1.); float R=mix(1.35*max(asp,1.),.0,pow(smoothstep(0.,.36,k),.62)); float iride=smoothstep(R,R-.035-.10*R,length(D))*step(.004,R); float coda=1.-smoothstep(.32,.37,k);
    vec3 a=mA(p)*iride*coda; vec3 ca=fA(p)*mix(.13,1.,iride*coda);
    /* tre tentativi, poi parte */
    float x=(k-.375)*1.18, scatto=.30*step(.0,x)*step(x,.022)+.55*step(.085,x)*step(x,.125)+.42*step(.19,x)*step(x,.205), piena=smoothstep(.255,.275,x)*(.80+.20*smoothstep(.275,.42,x)); float n=max(scatto,piena);
    vec2 T0=qui(vec2(.16,.0),vec2(.05,.0)), T1=qui(vec2(.77,.085),vec2(1.02,.115)); vec2 P=(p-T0)*vec2(asp,1.), Q=(T1-T0)*vec2(asp,1.); float h=clamp(dot(P,Q)/dot(Q,Q),0.,1.), dt0=length(P-Q*h); float tubo=smoothstep(.030,.010,dt0); float capi=exp(-pow(h/.05,2.))+exp(-pow((1.-h)/.05,2.)); float brace=smoothstep(.0,.03,x)*(1.-smoothstep(.25,.28,x));
    float cade=mix(1.,smoothstep(1.25,.0,length((p-mix(T0,T1,.5))*vec2(asp*.8,1.))),1.-smoothstep(.36,.50,x)); vec3 fb=mB(p); vec3 b=fb*n*mix(vec3(.80,.95,1.),vec3(1.),smoothstep(.27,.45,x))*mix(1.,cade,.75);
    b+=fb*vec3(.55,.62,.66)*.16*smoothstep(0.,.05,x)*(1.-n); b+=vec3(1.,.55,.30)*tubo*capi*brace*.8+exp(-dt0*dt0/.0024)*capi*brace*vec3(.6,.25,.10)*.35; b+=vec3(.75,.92,1.)*exp(-dt0*dt0/.006)*n*(1.-smoothstep(.30,.5,x))*.35;
    vec3 cb=fB(p)*(.13+.87*n*mix(1.,cade,.5)); float g=step(.365,k); o=vec4(esce(mix(mix(a,b,g),mix(ca,cb,g),s)),1.); }`,

  // 5 · lavanderia → museo: la centrifuga; il museo gira dentro l'oblò, poi l'oblò si allarga
  `void main(){ vec2 p=v; float s=sedia(p), asp=ris.x/ris.y; vec2 C0=qui(vec2(.197,.41),vec2(.245,.450)); float r0=(largo>.5?.128:.062)*q.w; float parte=smoothstep(0.,.20,k), e=smoothstep(.20,1.,k); e=e*e*(1.4-.4*e);
    vec2 C=mix(C0,vec2(.5,.5),smoothstep(.0,.55,e)); float r=mix(r0*.80,length(vec2(asp,1.))*.5+.12,e); vec2 D=(p-C)*vec2(asp,1.); float d=length(D), g=min(r*.26,.085);
    float A=-12.566*pow(1.-clamp(k/.75,0.,1.),1.6); float S=mix(.62/r0,1.,smoothstep(.0,.62,e)); float bomba=1.+.22*pow(clamp(d/r,0.,1.),5.)*(1.-e);
    vec2 X=mat2(cos(A),-sin(A),sin(A),cos(A))*D*S*bomba; vec2 pb=mix(vec2(.5),C,smoothstep(.0,.62,e))+X/vec2(asp,1.); pb=1.-abs(1.-abs(pb));
    vec3 b=mB(pb); float vetro=1.-e; b=mix(b,b*vec3(.80,.92,1.),vetro*.6); b*=1.-.65*smoothstep(r*.72,r,d)*vetro; b+=vetro*.55*smoothstep(.022,.0,abs(d-r*.74))*smoothstep(.35,.95,dot(normalize(D+1e-5),normalize(vec2(-.6,-.8))));
    float rr=clamp((d-r)/g,0.,1.), an=atan(D.y,D.x); float cr=.5+.5*sin(an*2.+rr*5.5-.8+e*2.); cr=smoothstep(.1,.95,cr); vec3 cromo=mix(vec3(.17,.20,.20),vec3(.93,.96,.95),cr)*(.72+.5*sin(rr*3.1416)); cromo*=1.-.55*exp(-pow((rr-.52)/.05,2.)); cromo=mix(cromo,vec3(.11,.12,.12),smoothstep(.10,.0,rr));
    vec3 a=mA(p); a*=1.-.45*exp(-max(d-r-g,0.)/.05)*e*step(.001,k); float on=smoothstep(.0,.04,k);
    cromo*=1.-.30*ombra(p); vec3 w=mix(a,cromo,linea(r+g-d)*smoothstep(.10,.26,k)); w=mix(w,b,linea(r-d)*on);
    float m=smoothstep(r+g+.05,r-.12,d)*smoothstep(.2,.45,k); o=vec4(esce(mix(w,mix(fA(p),fB(p),m),s)),1.); }`,

  // 6 · museo → neve: nevica dentro il museo, la neve sale sul parquet, bianco, poi si apre il cielo
  `float fiocchi(vec2 p, float n, float vel, float gr){ vec2 a=vec2(p.x*ris.x/ris.y,p.y)*n; a.y-=t*vel; a.x+=.35*sin(a.y*.7+t*.8); vec2 i=floor(a), f=fract(a)-.5; float c=caso(i+n); f-=.62*(vec2(caso(i+3.1),caso(i+7.7))-.5); return smoothstep(gr,gr*.35,length(f))*step(c,.62)*(.55+.45*caso(i+1.7)); }
   void main(){ vec2 p=v; float s=sedia(p), asp=ris.x/ris.y; float ux=(p.x-q.x)/q.z, base=q.y+q.w*(largo>.5?mix(.62,.505,ux):mix(.640,.615,ux)); float sale=smoothstep(0.,.56,k);
    float Y=mix(1.06,base,sale)+(.075*(rumore(vec2(p.x*asp*2.6,1.7))-.5)+.022*(rumore(vec2(p.x*asp*9.,5.))-.5))*(1.-smoothstep(.40,.72,k))*smoothstep(0.,.10,k);
    float denso=smoothstep(.02,.34,k)*(1.-smoothstep(.62,1.,k)); float n1=max(fiocchi(p,46.,8.,.26),fiocchi(p+.41,31.,7.,.24)), n2=fiocchi(p+.3,17.,6.,.20), n3=fiocchi(p+.7,6.5,3.6,.17);
    float bianco=smoothstep(.14,.47,k), apre=smoothstep(.54,1.,k); float nebbia=nuvola(vec2(p.x*asp*1.6+t*.06,p.y*2.1-t*.05)); float cielo=smoothstep(nebbia-.18,nebbia+.22,apre*1.35-.10*(1.-p.y));
    vec3 neb=mix(vec3(.80,.87,.95),vec3(.97,.985,1.),nebbia); vec3 su=mix(mix(mA(p),neb,clamp(bianco*(.75+.6*nebbia),0.,1.)),mB(p),cielo);
    vec3 giu=mix(mix(vec3(.74,.83,.94),vec3(.99),smoothstep(-.35,.35,.09-(p.y-Y)+.10*(rumore(vec2(p.x*asp*5.,p.y*14.))-.5))),mB(p),smoothstep(.30,.80,k)); giu+=.16*exp(-pow((p.y-Y)/.006,2.))*(1.-apre);
    vec3 w=mix(su,giu,smoothstep(-.004,.004,p.y-Y)*step(.001,k)); w=mix(w,vec3(1.),clamp(n1*.55+n2*.8,0.,1.)*denso);
    vec3 c=mix(fA(p),fB(p),smoothstep(.22,.62,k)); c=mix(c,vec3(.86,.91,.97),.16*bianco*(1.-apre)); vec3 e=mix(w,c,s); e=mix(e,vec3(1.),clamp(n3*.95+n2*.35,0.,1.)*denso); o=vec4(esce(e),1.); }`,

  // 7 · neve → spiaggia: il mare arriva dall'orizzonte, scioglie la neve, torna indietro e lascia la sabbia; intanto sorge il sole
  `void main(){ vec2 p=v; float s=sedia(p), asp=ris.x/ris.y, ux=(p.x-q.x)/q.z, H=q.y+q.w*(largo>.5?.425:.492), N=q.y+q.w*(largo>.5?mix(.62,.505,ux):mix(.640,.615,ux)); vec2 a=vec2(p.x*asp,p.y);
    float f=pow(smoothstep(0.,.48,k)*(1.-smoothstep(.54,1.,k)),1.5), T=mix(N,H,smoothstep(0.,.40,k)), riva=.075*(rumore(vec2(a.x*2.2,t*.22))-.5)+.018*sin(a.x*3.1+t*.6)+.024*(rumore(vec2(a.x*8.,t*.5))-.5);
    float Y=mix(T,1.17,f)+riva*smoothstep(0.,.12,f)*(.3+.9*f), d=Y-p.y, vic=smoothstep(H,1.,p.y);
    vec2 j=vec2(a.x*mix(7.,2.2,vic),pow(vic+.015,.5)*9.); float n=nuvola(j+vec2(t*.20,-t*.5)), n2=nuvola(j*2.3+vec2(-t*.3,t*.4)+n*1.4); vec2 rif=vec2((n2-.5)*.05,(n-.5)*.04)*vic*smoothstep(.10,.0,textureLod(K,(p-q.xy)/q.zw,5.6).r);
    vec3 acqua=mix(mix(mix(vec3(.05,.47,.62),vec3(.40,.40,.76),smoothstep(.30,.50,k)),vec3(.95,.47,.37),smoothstep(.48,.72,k)),mix(fA(p+rif),fB(p+rif),smoothstep(.26,.52,k)),.30)*(.74+.55*n); acqua+=vec3(1.,.93,.88)*smoothstep(.58,.74,n2)*.16*(.4+.6*vic); float z1=pow(vic+.012,.55)*21.-t*.8+n*4.2, cr=pow(.5+.5*sin(z1),10.); acqua*=.90+.16*sin(z1+.9); acqua+=vec3(1.,.95,.90)*cr*(.16+.50*vic)*smoothstep(.36,.58,n2); acqua*=1.-.22*ombra(p);
    float or=max(d,0.)/(.012+.05*vic); float sch=clamp(exp(-or*or*2.2)+smoothstep(.0,.55,exp(-or*.42))*smoothstep(.44,.60,n2)*.95+smoothstep(.63,.72,n)*.35*vic,0.,1.); acqua=mix(acqua,vec3(1.,.98,.965)*(.90+.14*n),sch);
    vec3 A=mA(p), B=mB(p); float alba=smoothstep(.22,.90,k), su=smoothstep(-.09,.09,alba*1.35-max(H-p.y,0.)/max(H,.05)-.12+.10*(rumore(vec2(a.x*2.,p.y*5.))-.5)); vec3 cielo=mix(A,B,su)+vec3(1.,.50,.28)*exp(-pow((H-p.y)/.17,2.))*alba*(1.-alba)*1.2;
    vec3 terra=k<.51?A:B; float vicino=exp(-max(-d,0.)/(.02+.05*vic)); terra*=1.-(k<.51?.26:.20)*vicino*smoothstep(0.,.06,f);
    vec3 w=mix(terra,acqua,linea(d)*smoothstep(0.,.02,f)); w=mix(cielo,w,smoothstep(-.003,.003,p.y-T)); vec3 c=mix(fA(p),fB(p),smoothstep(.25,.85,k)); o=vec4(esce(mix(w,c,s)),1.); }`,

  // 8 · spiaggia → rosso: il fondale di carta ricade tutto insieme e si appoggia a terra
  `void main(){ vec2 p=v; float s=sedia(p); float e=pow(clamp(k/.80,0.,1.),1.9); float rimb=k>.80?.030*sin((k-.80)*47.)*(1.-(k-.80)/.20):0.; float r=.085*(1.-.55*e); float Y=mix(-.12,1.10,e)-max(rimb,0.)+(p.x-.5)*.09*sin(k*9.)*(1.-e)*e*2.; float d=(p.y-Y)/r;
    vec3 a=mA(p), b=fB(p); a*=1.-.55*exp(-max(p.y-Y-r,0.)/.10)*step(.001,k); b*=1.-.30*exp(-max(Y-r-p.y,0.)/.05)*(1.-smoothstep(.8,1.,k)); b*=1.+.10*sin((p.y-Y)*16.)*exp(-max(Y-p.y,0.)/.30)*(1.-e);
    float giro=-e*38., linguetta=sin(giro), vis=step(0.,cos(giro)); float tondo=sqrt(max(1.-d*d,0.)); vec3 carta=vec3(.90,.27,.17)*(.30+.86*pow(tondo,.8))*(1.-.16*d); carta+=vec3(1.,.72,.6)*.22*exp(-pow((d+.38)/.16,2.)); carta*=1.-.34*vis*exp(-pow((d-linguetta)/.035,2.));
    vec3 w=mix(b,carta,linea(p.y-Y+r)); w=mix(w,a,linea(p.y-Y-r)); vec3 c=mix(fB(p),fA(p),smoothstep(Y-.18,Y+.16,p.y)); o=vec4(esce(mix(w,c,s)),1.); }`,
];
const conStanza = (s, i) => s.replace(/\bRA\b/g, 'R' + i);
export const FRAMMENTI = PASSAGGI.map((s, i) => BASE + stanza(i, 'wa', 'A') + '\n' + stanza(i + 1, 'wb', 'B') + '\n' + conStanza(s, i));

/* I fotogrammi impacchettati: colore nei due terzi alti, maschera della sedia nel terzo basso. */
const FILM = `
bool ha(vec2 d){ return d.x>8.; }
float xs(vec2 u, vec2 c){ return (u.x-c.x)/c.y; }
vec3 filmato(sampler2D S, vec2 u, vec2 c, vec3 dietro, vec3 tara){ float x=xs(u,c); vec3 g=texture(S,vec2(clamp(x,.002,.998),clamp(u.y,.002,.993)*2./3.)).rgb*vec3(1.03,1.,1.)+tara; float m=smoothstep(-.002,.07,u.y)*smoothstep(1.002,.95,u.y); if(c.y<.99) m*=smoothstep(0.,.10,x)*smoothstep(1.,.90,x); else m=max(m,step(0.,u.y)*step(u.y,1.)*step(.5,largo)); return mix(dietro,g,m); }
float sagoma(sampler2D S, vec2 u, vec2 c){ float x=xs(u,c); if(x<0.||x>1.||u.y<0.||u.y>1.) return 0.; return smoothstep(.40,.88,texture(S,vec2(x,clamp((2.+u.y)/3.,.672,.998))).r); }
`;
const CREMA = v3([255, 238, 222]);

export const GIRO = BASE + FILM + `
void main(){ vec2 p=v, u=(p-l.xy)/l.zw; vec3 fermo=campo(KL,u); vec3 c=fermo; float s=sedia(p); if(ha(Gd)){ c=mix(fermo,filmato(G,u,cg,fermo,vec3(0.,.018,-.02)),mx); s=mix(s,sagoma(G,u,cg),step(.5,mx)); }
  float a=max(parola(D0,wa,p),parola(D1,wb,p)); vec3 w=mix(c*piede(p,.20),${CREMA}*luce(KL,u),a*(1.-s)); o=vec4(esce(w),1.); }`;

export const COLORI = BASE + FILM + `
void main(){ vec2 p=v, u=(p-l.xy)/l.zw; vec3 c; vec3 r=campo(KL,u); if(ha(Gd)&&mx>0.) r=mix(r,filmato(G,u,cg,r,vec3(0.,.018,-.02)),mx); r*=piede(p,.20);
  vec3 g=campo(C1,u), e=campo(C2,u), b=campo(C3,u), n=campo(C4,u); c=p.y<fasce.x?r:p.y<fasce.y?g:p.y<fasce.z?e:p.y<fasce.w?b:n; o=vec4(esce(c),1.); }`;

export const PILA = BASE + FILM + `
void main(){ vec2 p=v, u=(p-l.xy)/l.zw, z=(p-pl.xy)/pl.zw; vec3 fermo=campo(KL,u), c=fermo; float s=sedia(p); if(ha(Pd)){ vec3 fondo=campo(KL,z); c=mix(fermo,filmato(P,z,cp,fondo,vec3(0.,.004,-.026)),mx); s=mix(s,sagoma(P,z,cp),step(.5,mx)); }
  float a=max(max(max(parola(N0,wn[0],p),parola(N1,wn[1],p)),max(parola(N2,wn[2],p),parola(N3,wn[3],p))),parola(N4,wn[4],p)); vec3 w=mix(c*piede(p,.20),${CREMA}*luce(KL,u),a*(1.-s)); o=vec4(esce(w),1.); }`;

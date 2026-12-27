// Il bagno di colore: la vernice esce dal blocco toccato, sale, copre tutta la pagina, e quando scende la pagina ha cambiato tinta.
// La superficie è una fila di 96 colonne d'acqua legate fra loro (onda vera, calcolata); lo shader le dà spessore, lucido e gocce.
import { Quadro, ciclo, clamp, telefono } from './_shared/engine/film/index.js';
const N = 96, NG = telefono ? 10 : 16, FG = 16;

const FRAG = `
float asp;
float col(int i){ i=clamp(i,0,95); return H[i/4][i%4]; }
float onda(float x){ float f=clamp(x,0.,1.)*95.; int i=int(floor(f)); float k=f-float(i), a=col(i-1),b=col(i),c=col(i+1),d=col(i+2); return b+.5*k*(c-a+k*(2.*a-5.*b+4.*c-d+k*(3.*(b-c)+d-a))); }
float smin(float a, float b, float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
/* distanza dal bordo della vernice, in altezze di schermo: negativa dentro */
float campo(vec2 p){ float x=p.x/asp, y=1.-(L+onda(x)+mosso*(.0042*sin(p.x*29.+t*5.3)+.0026*sin(p.x*51.-t*7.7)+.0008*sin(p.x*83.+t*9.))), s=(onda(x+.008)-onda(x-.008))/(.016*asp), d=(y-p.y)/sqrt(1.+s*s);
  if(d<-.1||gocceSu<.5) return d;
  for(int i=0;i<16;i++){ vec4 g=G[i]; if(g.w<=0.) continue; float X=g.x*asp; if(abs(p.x-X)>.08) continue; float h=clamp((p.y-g.y)/max(g.z-g.y,1e-4),0.,1.); float r=g.w*mix(.16,1.,h*h*h*(1.6-.6*h)); d=smin(d, length(p-vec2(X+sin(p.y*23.+g.x*40.)*g.w*.22*(1.-h),mix(g.y,g.z,h)))-r, .02); }
  return d; }
vec3 tono(float s){ float u=clamp((1.-s)/.45,0.,1.), w=clamp((s-1.)/.2,0.,1.3); return daLab(B+(O-B)*u+(U-B)*w); }
void main(){ asp=ris.x/ris.y; vec2 p=vec2(v.x*asp,v.y); float d=campo(p), px=1.2/ris.y, a=smoothstep(px,-px,d);
  float om=.20*exp(-max(d,0.)/.007)*(1.-a); if(a<=0.&&om<.006){ o=vec4(0.); return; }
  float e=2.5/ris.y; vec2 g=vec2(campo(p+vec2(e,0.))-d, campo(p+vec2(0.,e))-d)/e; g/=max(length(g),.6);
  float r1=nuvola(vec2(p.x*2.1+t*.35,t*.22)), r2=nuvola(vec2(p.x*7.-t*.6,p.y*3.+t*.4)), sp=.05+.075*r1, dd=-d, q=1.-clamp(dd/sp,0.,1.); q*=q; vec2 n=g*q*.93;
  vec2 pieghe=vec2(0.); if(mosso>.01){ vec2 w=vec2(p.x*1.25, p.y*.8)+vec2(t*.05,L*1.1); w+=vec2(nuvola(w*1.4+t*.16),nuvola(w*1.2+7.3))*.9; float f=nuvola(w), fx=nuvola(w+vec2(.05,0.)), fy=nuvola(w+vec2(0.,.05)); pieghe=vec2(fx-f,fy-f)*2.6*mosso; n+=pieghe*(1.-q); }
  float z=sqrt(max(1.-dot(n,n),.02)); vec2 r=2.*z*n;
  vec2 pr=2.*sqrt(max(1.-dot(pieghe,pieghe),.02))*pieghe; float seta=smoothstep(.10,.34,-pr.y-.35*pr.x)*(1.-q)*mosso;
  /* il bordo prende luce da sopra, sotto fa pancia e va in ombra; il riflesso è un filo che si spezza */
  float s=1.+.01*q-.13*smoothstep(sp*.35,sp*.8,dd)*smoothstep(sp*1.7,sp*.8,dd)-.36*smoothstep(.2,1.,r.y)*q-(.30*pr.y+.18*pr.x)*(1.-q)*mosso;
  float filo=exp(-pow((dd-(.008+.016*r1))/(.0022+.0055*r2*r2),2.))*smoothstep(.34,.60,r2+.25*n.x), chiaro=smoothstep(.0,.9,-n.y)*q;
  vec3 c=tono(s+seta*.16+chiaro*(.05+.09*r1)); c=mix(c,vec3(1.),filo*.86); c+=(caso(gl_FragCoord.xy)-.5)/255.;
  o=vec4(c*a+daLab(O*.7)*om, a+om); }`;

export class Bagno {
  constructor(canvas) {
    this.canvas = canvas; this.fase = 0; this.L = 0; this.mosso = 0; this.h = new Float32Array(N); this.v = new Float32Array(N); this.gocce = [];
    this.q = new Quadro(canvas, { trasparente: true, dpr: telefono ? 1 : 1.25, frag: FRAG, valori: { B: [0, 0, 0], O: [0, 0, 0], U: [0, 0, 0], H: new Array(N).fill(0), G: new Array(FG * 4).fill(0), L: 0, mosso: 0, gocceSu: 0 } });
    this.ok = this.q.ok; this.q.spento = true; this.q.prima = (dt) => this._passo(dt);
  }
  /** x: da dove esce (0..1), tinta: {B,O,U}; coperta(): quando non si vede più niente; finita(): quando è scesa tutta. */
  parti({ x, tinta, base = 0, coperta, finita }) {
    if (this.fase === 0) { this.h.fill(0); this.v.fill(0); this.L = base; }
    Object.assign(this, { x, coperta, finita, fase: 1, t: 0, L0: this.L, vL: 0, gocce: [] }); this.lanci = Array.from({ length: telefono ? 7 : 12 }, () => { const l = Math.random() - 0.5; return { x: x + l * 0.05, vx: l * 0.42, vy: -(0.75 + Math.random() * 0.75), via: 0.1 + Math.random() * 0.22, r: 0.004 + Math.random() ** 2 * 0.012 }; }); this.mosso = 1;
    ['B', 'O', 'U'].forEach((k) => this.q.set(k, tinta[k])); this.q.spento = false; this.q.continuo = true; this.canvas.style.visibility = 'visible';
  }
  _onda(dt) {
    const { h, v } = this, passi = Math.max(1, Math.ceil(dt * 140)), k = dt / passi, c2 = (0.92 * N) ** 2;
    for (let s = 0; s < passi; s++) {
      for (let i = 0; i < N; i++) { const a = h[Math.max(0, i - 1)], b = h[Math.min(N - 1, i + 1)]; v[i] += (c2 * (a - 2 * h[i] + b) - 7 * h[i] - 1.5 * v[i]) * k; }
      for (let i = 0; i < N; i++) h[i] += v[i] * k;
      for (let i = 1; i < N - 1; i++) v[i] += (v[i - 1] - 2 * v[i] + v[i + 1]) * 0.06;
    }
  }
  /** Le gocce lanciate all'uscita: salgono, ricadono e rientrano nel liquido. */
  _schizzi(dt) {
    const g = new Array(FG * 4).fill(0), L = this.L; let vive = 0;
    this.lanci.forEach((k, i) => { if (this.t < k.via) return; if (!k.su) { k.su = true; k.y = 1 - (L + this.h[Math.round(clamp(k.x) * (N - 1))]) + 0.01; } k.vy += 2.6 * dt; k.x += k.vx * dt; k.y += k.vy * dt; if (k.y > 1.05) return; vive++;
      const coda = clamp(Math.abs(k.vy) * 0.022, 0, 0.03); g[i * 4] = k.x; g[i * 4 + 1] = k.y - coda; g[i * 4 + 2] = k.y; g[i * 4 + 3] = k.r; });
    this.q.set('G', g); this.q.set('gocceSu', vive ? 1 : 0);
  }
  _passo(dt) {
    if (!this.fase) return; this.t += dt; const { h, v, t } = this;
    if (this.fase === 1) {
      // esce a fontana dal blocco toccato, poi il livello la raggiunge
      const spinta = Math.max(0, 1 - t / 0.34) * 21; if (spinta) for (let i = 0; i < N; i++) { const d = (i / (N - 1) - this.x) / 0.055; v[i] += spinta * Math.exp(-d * d) * dt; }
      const e = clamp(t / 1.22), s = e * e * (3 - 2 * e); this.L = this.L0 + (1.34 - this.L0) * (0.35 * s + 0.65 * s * s); this._onda(dt); this._schizzi(dt);
      if (this.L + Math.min(...h) > 1.03) { this.fase = 2; this.t = 0; this.coperta?.(); }
    } else if (this.fase === 2) {
      this._onda(dt); this.mosso = Math.max(0.35, this.mosso - dt * 1.6);
      if (t > 0.2) { this.fase = 3; this.t = 0; this.L = 1.16; h.fill(0); v.fill(0); const f = Math.random() * 6;
        for (let i = 0; i < N; i++) { const x = i / (N - 1); v[i] = Math.sin(x * 5.2 + f) * 0.52 + Math.sin(x * 11.7 - f * 2) * 0.3; }
        for (let i = 0; i < NG; i++) this.gocce.push({ x: (i + 0.15 + Math.random() * 0.7) / NG, y0: -0.05 + Math.random() ** 1.4 * 0.72, r: (0.0075 + Math.random() ** 2.2 * 0.0165) * (telefono ? 0.75 : 1), vel: 0.18, max: 0.5 + Math.random() * 0.5, attiva: false }); }
    } else if (this.fase === 3) {
      this.mosso = Math.min(1, this.mosso + dt * 2); this.L -= Math.min(1.45, 0.25 + t * 2.5) * dt; this._onda(dt); const g = new Array(FG * 4).fill(0); let vive = 0;
      this.gocce.forEach((k, i) => { const y = 1 - (this.L + h[Math.round(k.x * (N - 1))]);
        if (!k.attiva) { if (y > k.y0 + 0.02) { k.attiva = true; k.su = k.giu = k.y0; k.eta = 0; } else { vive++; return; } }
        k.eta += dt; k.vel = Math.min(k.max, k.vel + dt * 1.1); k.giu = Math.max(k.giu + k.vel * dt, k.eta < 0.1 ? Math.min(y, k.y0 + 0.02) : 0); if (k.eta > 0.12) k.su += (k.giu - k.su) * Math.min(1, dt * (1.2 + k.eta * 3.4));
        if (k.su < 1.06) { vive++; g[i * 4] = k.x; g[i * 4 + 1] = k.su; g[i * 4 + 2] = k.giu; g[i * 4 + 3] = k.r * (1 - 0.3 * clamp(k.eta / 1.6)); } });
      this.q.set('G', g); this.q.set('gocceSu', 1);
      if (this.L < -0.25 && (!vive || t > 3.2)) { this.fase = 0; this.q.spento = true; this.q.continuo = false; this.canvas.style.visibility = 'hidden'; this.q.set('gocceSu', 0); this.finita?.(); return; }
    }
    this.q.set('H', Array.from(h)); this.q.set('L', this.L); this.q.set('mosso', this.mosso);
  }
}

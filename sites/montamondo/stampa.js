// Montamondo: i due cantieri con la scritta stampata sulla basetta (Colosseo e Opera House) e la notte.
import { Quadro, ciclo, segui, clamp, tratto, foto, telefono, immagine } from './_shared/engine/film/index.js';
import { sequenza, aPezzi, Scatti, Cantiere, FOTO } from './cantiere.js';

// F fotogrammi, Z il primo (basetta vuota), H foto di giorno, N di notte, S la scritta già messa in prospettiva
const FRAG = `
void main(){
  vec2 u=(v-pos.xy)/pos.zw; vec2 b=min(u,1.-u); float dentro=smoothstep(0.,.012,min(b.x,b.y)); vec2 w=clamp(u,.001,.999), dx=dFdx(u), dy=dFdy(u);
  vec3 f=texture(F,w).rgb, z=textureGrad(Z,w,dx,dy).rgb; float libera=1.-smoothstep(.045,.15,distance(f,z)); f*=mix(vec3(1.),texture(S,w).rgb,libera*stampa);
  vec3 g=mix(vec3(1.), mix(f, textureGrad(H,w,dx,dy).rgb, fino), dentro);
  if(buio>.001){ vec3 n=vec3(0.,18.,46.)/255.; vec3 spenta=n*(.25+.75*g); vec3 acc=mix(n, textureGrad(N,w,dx,dy).rgb, dentro); float sale=smoothstep(0.,.3, luce*1.34-(1.-u.y)); g=mix(g, mix(spenta,acc,sale), buio); }
  o=vec4(g,1.);
}`;

/** Disegna la scritta nello spazio della foto: assi = [vettore di una riga, vettore verso il basso], centro 0..1. */
function scritta(righe, { centro, asseX, asseY, corpo, tinta }) {
  const c = document.createElement('canvas'); c.width = telefono ? 1100 : 1760; c.height = Math.round(c.width / FOTO); const x = c.getContext('2d'), k = c.width; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.setTransform(asseX[0], asseX[1], asseY[0], asseY[1], centro[0] * k, centro[1] * c.height); const q = corpo * k; x.font = `680 ${q}px Archivo`; x.letterSpacing = `${-.045 * q}px`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = tinta;
  righe.forEach((r, i) => x.fillText(r, 0, (i - (righe.length - 1) / 2) * q * .92)); return c;
}

class Stampa {
  constructor(canvas, k, { testo, inquadra, cambia }) {
    Object.assign(this, { canvas, k, inquadra, cambia }); this.p = 0; this.meta = 0; this.fino = 0; this.buio = 0; this.luce = 0; this.luceMeta = 0; this.scatti = new Scatti(k); this.colpo = 0; this.vista = false; this.testo = testo; canvas.style.opacity = 0;
    // finché la grafica non è pronta si vede la basetta vuota, già al suo posto
    this.attesa = Object.assign(new Image(), { alt: '', className: 'basetta', src: `media/monta-${k}/${telefono ? 'p' : 'g'}/000.webp`, loading: 'lazy' }); canvas.before(this.attesa);
    new IntersectionObserver((v) => { this.vista = v[0].isIntersecting; }, { rootMargin: '5% 0px' }).observe(canvas); ciclo((dt) => this.passo(dt));
  }
  carica() {
    if (this._c) return this._c; const s = this.seq = sequenza(this.k); s.carica(); const v = telefono ? 'p' : 'g';
    return (this._c = document.fonts.load('680 40px Archivo').catch(() => {}).then(() => {
      this.q = new Quadro(this.canvas, { frag: FRAG, dpr: 2, texture: { F: s, Z: `media/monta-${this.k}/${v}/000.webp`, H: foto(`media/${this.k}`), N: foto(`media/${this.k}-notte`), S: scritta(...this.testo) }, valori: { pos: [0, 0, 1, 1], stampa: 1, fino: 0, buio: 0, luce: 0 } });
      this.misura(); new ResizeObserver(() => this.misura()).observe(this.canvas); return this.q.pronta.then(() => { this.canvas.style.opacity = 1; this.pronto = true; this.attesa.remove(); this.attesa = null; });
    }));
  }
  misura() { const r = this.canvas.parentElement; this.L = r.clientWidth; this.A = r.clientHeight; }
  vai(p, secco) { this.meta = clamp(p); if (secco) { this.p = this.meta; this.scatti.passa(this.meta, true); } }
  passo(dt) {
    if (!this.vista) return; this.p = segui(this.p, aPezzi(this.meta, this.scatti.n), 24, dt); const c = this.scatti.passa(this.meta); if (c) this.colpo = c; this.colpo = Math.abs(this.colpo) > .01 ? segui(this.colpo, 0, 16, dt) : 0;
    if (this.attesa) { const s = this.canvas.parentElement, i = this.inquadra(this.p, s.clientWidth, s.clientHeight); this.attesa.style.cssText = `width:${i.w}px;transform:translate(${i.x}px,${i.y}px)`; }
    if (!this.q || !this.L) return; this.seq.vai(this.p, true); const alla = this.p > .998 || this.altra ? 1 : 0; this.fino = Math.abs(alla - this.fino) < .01 ? alla : segui(this.fino, alla, alla ? 7 : 30, dt); this.luce = Math.abs(this.luceMeta - this.luce) < .004 ? this.luceMeta : segui(this.luce, this.luceMeta, this.luceMeta ? 1.9 : 14, dt);
    const i = this.inquadra(this.p, this.L, this.A); this.q.set('pos', [i.x / this.L, (i.y + this.colpo * 2.2) / this.A, i.w / this.L, i.w / FOTO / this.A]); this.q.set('fino', this.fino); this.q.set('stampa', 1 - tratto(this.p, .1, .42)); this.q.set('buio', this.buio); this.q.set('luce', this.luce); this.cambia?.(this.p, i);
  }
  /** Di notte: spegne tutto di netto, poi le luci salgono dal basso. */
  notte(si) { this.buio = si ? 1 : 0; this.luce = 0; this.luceMeta = 0; clearTimeout(this._t); if (si) this._t = setTimeout(() => { this.luceMeta = 1; }, 260); }
  /** Cambia monumento (foto di giorno e di notte insieme). */
  async mostra(k) {
    if (k === this.ora || !this.q) return; this.ora = k; this.luceMeta = 0; clearTimeout(this._t); const [g, n] = await Promise.all([immagine(foto(`media/${k}`)), immagine(foto(`media/${k}-notte`)), new Promise((r) => setTimeout(r, this.buio ? 170 : 0))]); if (this.ora !== k) return;
    this.altra = k !== this.k; this.luce = 0; await Promise.all([this.q.texture('H', g), this.q.texture('N', n)]); if (this.altra) this.fino = 1; this._t = setTimeout(() => { this.luceMeta = this.buio ? 1 : 0; }, 90);
  }
}

/** Senza WebGL lo stesso cantiere su canvas 2D: si monta e si smonta uguale, manca solo la scritta sulla basetta; la notte è una foto. */
class Piatta extends Cantiere {
  constructor(canvas, k, o) { super(canvas, k, o); this.ora = k; }
  carica() { this.foto(); return super.carica(); }
  foto() { const k = this.ora; return immagine(foto(`media/${k}${this.buio ? '-notte' : ''}`)).then((i) => { if (k !== this.ora) return; this.fondo = this.buio ? 'rgb(0,18,46)' : '#fff'; this.hd = i; if (k !== this.k || this.buio) this.fino = 1; this.sporco = true; }); }
  notte(si) { this.buio = si; this.foto(); }
  mostra(k) { if (k === this.ora) return; this.ora = k; this.foto(); }
}
let ok; const webgl = () => (ok ??= !!document.createElement('canvas').getContext('webgl2'));
export const apriStampa = (canvas, k, o) => (webgl() ? new Stampa(canvas, k, o) : new Piatta(canvas, k, o));

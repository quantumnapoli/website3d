// 2. IL VETRO — la foto-soglia della hero si ferma; scrollando, i due fondatori rompono il vetro dello schermo e lo
// attraversano (video generato con Higgsfield partendo dalla foto-soglia, guidato dallo scroll), poi si mettono ai lati:
// al centro "Welcome to our world" e oggetti 3D (i due pulsanti del logo e forme lucide) che entrano nello schermo.
// - la sezione si sovrappone all'ultima schermata della hero (margin-top: -100svh): il primo fotogramma del video è la
//   stessa foto-soglia, quindi il passaggio non si vede;
// - all'inizio la foto resta ferma (FERMO), poi lo scrub; sul pugno un lampo e un tremolio dello schermo;
// - "Guarda il film" apre il film intero sopra la scena, con l'audio e lo scroll fermo finché non finisce o si chiude;
// - uscita: gli oggetti volano verso la camera, il titolo cresce e svanisce, la scena si spegne sul Manifesto.
import { sectionGL, sectionProgress, damp } from './util.js';

const VETRO = 'media/vetro';
const FILM = 'media/2buttons-film';
const FPS = 24;
const PUGNO = 2.4; // secondo del video in cui il pugno rompe il vetro
// tappe dello scroll della sezione (0..1)
const FERMO = 0.05;   // fin qui la foto è ferma
const FINE_VIDEO = 0.5; // qui il video è all'ultimo fotogramma
const ENTRATA = [0.55, 0.8]; // ingresso degli oggetti 3D
const USCITA = 0.86;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const liscio = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function init(ctx) {
  const { THREE, gsap, ScrollTrigger, lenis, isMobile, reducedMotion, webgl } = ctx;
  const sezione = document.getElementById('viaggio');
  if (!sezione) return null;
  const q = (s) => sezione.querySelector(s);
  const sticky = q('.viaggio__sticky');
  const media = q('.viaggio__media');
  const video = q('.viaggio__video');
  const lampo = q('.viaggio__lampo');
  const velo = q('.viaggio__velo');
  const titolo = q('.viaggio__titolo');
  const btnApri = q('.viaggio__apri');
  const meta = q('.viaggio__meta');
  const html = document.documentElement;

  /* ---------- video del vetro ---------- */
  let durata = 8;
  let pronto = false;
  const caricaVetro = () => {
    if (video.dataset.caricato) return;
    video.dataset.caricato = '1';
    video.preload = 'auto';
    video.addEventListener('loadedmetadata', () => {
      if (isFinite(video.duration) && video.duration > 0) durata = video.duration;
      pronto = true;
      // iOS mostra i fotogrammi cercati solo dopo un play(): lo avviamo e fermiamo subito (video muto)
      const ferma = () => { video.pause(); if (reducedMotion) video.currentTime = durata - 0.05; };
      const pr = video.play();
      if (pr && pr.then) pr.then(ferma).catch(() => {}); else ferma();
    }, { once: true });
    video.src = `${VETRO}${isMobile ? '-m' : ''}.mp4`;
    video.load();
  };
  document.addEventListener('volume:ready', () => setTimeout(caricaVetro, 250), { once: true });
  setTimeout(caricaVetro, 7000);

  film();

  /* ---------- movimento ridotto: ultimo fotogramma, titolo e pulsante visibili ---------- */
  if (reducedMotion) {
    sezione.classList.add('viaggio--statico');
    sticky.classList.add('is-on');
    caricaVetro();
    return null;
  }

  const parti = spezza(titolo);
  const prog = sectionProgress(sezione);

  /* ---------- visibile solo da quando la cima della sezione tocca il bordo alto ---------- */
  const dentro = (self) => { const y = self.scroll(); return y >= self.start && y <= self.end; };
  const accendi = (self) => sticky.classList.toggle('is-on', dentro(self));
  ScrollTrigger.create({ trigger: sezione, start: 'top top', end: 'bottom top', onToggle: accendi, onRefresh: accendi });
  let vicino = false;
  const avvicina = (self) => { vicino = dentro(self); };
  ScrollTrigger.create({ trigger: sezione, start: 'top bottom', end: 'bottom top', onToggle: avvicina, onRefresh: avvicina });

  /* ---------- scrub, lampo e tremolio ---------- */
  let vp = 0;
  gsap.ticker.add(() => {
    if (!vicino) return;
    const dt = gsap.ticker.deltaRatio() / 60;
    const meta = clamp((prog.p - FERMO) / (FINE_VIDEO - FERMO));
    vp = Math.abs(meta - vp) > 0.25 ? meta : damp(vp, meta, 10, dt);
    const t = Math.min(vp * durata, durata - 1 / FPS);
    if (pronto && video.readyState >= 1 && !video.seeking && Math.abs(video.currentTime - t) > 0.5 / FPS) video.currentTime = t;
    // lampo e tremolio subito dopo il pugno (seguono lo scrub, anche all'indietro)
    const urto = t > PUGNO - 0.04 ? Math.max(0, 1 - (t - PUGNO + 0.04) / 0.55) : 0;
    lampo.style.opacity = (urto * 0.75).toFixed(3);
    if (urto > 0.01) {
      const a = urto * (isMobile ? 6 : 12);
      gsap.set(media, { x: (Math.random() - 0.5) * a, y: (Math.random() - 0.5) * a });
    } else if (media._scosso !== false) {
      gsap.set(media, { x: 0, y: 0 });
    }
    media._scosso = urto > 0.01;
  });

  /* ---------- regia del titolo e dell'uscita (timeline 0..100 sullo scroll) ---------- */
  gsap.set([titolo, btnApri, meta], { autoAlpha: 0 });
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: sezione, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
  });
  tl.to({}, { duration: 100 }, 0);
  tl.fromTo(velo, { opacity: 0 }, { opacity: 1, duration: 8 }, 46)
    .set(titolo, { autoAlpha: 1 }, 50)
    .fromTo(parti, { yPercent: 118 }, { yPercent: 0, duration: 8, stagger: 0.32, ease: 'power3.out' }, 50)
    .fromTo(titolo, { scale: 0.92 }, { scale: 1, duration: 14, ease: 'power2.out' }, 50)
    .fromTo([btnApri, meta], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 4, stagger: 0.8, ease: 'power2.out' }, 61)
    // uscita
    .to([btnApri, meta], { autoAlpha: 0, y: -10, duration: 3 }, 86)
    .to(titolo, { scale: 1.25, autoAlpha: 0, duration: 11, ease: 'power2.in' }, 87)
    .to(media, { scale: 1.08, opacity: 0, duration: 12, ease: 'power2.in' }, 87)
    .to(velo, { opacity: 0, duration: 8 }, 90);

  /* ---------- oggetti 3D ---------- */
  if (webgl) creaOggetti();

  return null;

  function creaOggetti() {
    const gl = sectionGL({ canvas: q('.viaggio__gl'), section: sezione, dprMax: 1.5 });
    const renderer = gl.renderer;
    // tone mapping neutro: i colori del logo restano pieni (ACES li sbiadiva verso il rosa)
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    const scena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 120);
    camera.position.set(0, 0, 12);

    // ambiente procedurale: cielo caldo, pavimento scuro, un softbox e due luci nei colori del logo
    const pm = new THREE.PMREMGenerator(renderer);
    const stanza = new THREE.Scene();
    stanza.add(new THREE.Mesh(new THREE.SphereGeometry(30, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 vP;
        void main(){
          vec3 d = normalize(vP);
          vec3 c = mix(vec3(0.015), vec3(0.75, 0.72, 0.68), smoothstep(-0.25, 0.85, d.y));
          c += vec3(4.0) * smoothstep(0.93, 0.985, dot(d, normalize(vec3(0.35, 0.75, 0.55))));
          c += vec3(0.20, 0.38, 1.0) * 3.0 * smoothstep(0.86, 0.96, dot(d, normalize(vec3(-1.0, 0.15, 0.25))));
          c += vec3(1.0, 0.23, 0.28) * 3.0 * smoothstep(0.86, 0.96, dot(d, normalize(vec3(1.0, 0.1, 0.25))));
          gl_FragColor = vec4(c, 1.0);
        }`,
    })));
    scena.environment = pm.fromScene(stanza, 0.02).texture;
    const luce = new THREE.DirectionalLight(0xffffff, 1.6);
    luce.position.set(3, 5, 6);
    scena.add(luce);

    // il pulsante del logo: un tasto tondo con il bordo morbido su una base
    const profilo = [
      [0, 0.42], [0.82, 0.42], [0.95, 0.39], [1.02, 0.3], [1.04, 0.16], [1.04, 0.02],
      [1.2, 0.0], [1.26, -0.05], [1.27, -0.2], [1.22, -0.26], [0, -0.26],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const geoTasto = new THREE.LatheGeometry(profilo, 64);
    const fisico = (o) => new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.9, ...o });
    const vetroMat = isMobile
      ? fisico({ color: '#cfe0ff', roughness: 0.05, transparent: true, opacity: 0.6, envMapIntensity: 2 })
      : fisico({ color: '#dfe9ff', roughness: 0.04, transmission: 1, thickness: 1.2, ior: 1.45 });
    const oggetti = [
      { geo: geoTasto, mat: fisico({ color: '#3461FF', roughness: 0.35, envMapIntensity: 0.6 }), s: 0.78, tasto: true },
      { geo: geoTasto, mat: fisico({ color: '#FF3B47', roughness: 0.35, envMapIntensity: 0.6 }), s: 0.78, tasto: true },
      { geo: new THREE.TorusGeometry(0.62, 0.24, 32, 96), mat: fisico({ color: '#e8e8ea', metalness: 1, roughness: 0.12 }), s: 1 },
      { geo: new THREE.TorusKnotGeometry(0.46, 0.15, 180, 24), mat: fisico({ color: '#E9B872', metalness: 1, roughness: 0.2 }), s: 1 },
      { geo: new THREE.IcosahedronGeometry(0.7, 0), mat: vetroMat, s: 1, piatto: true },
      { geo: new THREE.CapsuleGeometry(0.28, 0.8, 8, 24), mat: fisico({ color: '#F2EFE9', roughness: 0.3 }), s: 1 },
      { geo: new THREE.SphereGeometry(0.36, 48, 24), mat: fisico({ color: '#FF3B47', roughness: 0.15 }), s: 1 },
      { geo: new THREE.SphereGeometry(0.3, 48, 24), mat: fisico({ color: '#3461FF', roughness: 0.15 }), s: 1 },
      { geo: new THREE.OctahedronGeometry(0.55, 0), mat: fisico({ color: '#d9d9dc', metalness: 1, roughness: 0.18 }), s: 1, piatto: true },
    ].slice(0, isMobile ? 7 : 9);

    const mesh = oggetti.map((o, i) => {
      if (o.piatto) o.mat.flatShading = true;
      const m = new THREE.Mesh(o.geo, o.mat);
      const n = oggetti.length;
      m.userData = {
        a0: (i / n) * Math.PI * 2 + (i % 2 ? 0.35 : 0),
        vel: (0.1 + (i % 3) * 0.035) * (i % 2 ? 1 : -1) * 0.6,
        r: 0.82 + ((i * 37) % 10) / 40, // varietà del raggio
        zr: 1.2 + ((i * 53) % 10) / 6,
        spin: new THREE.Vector3(0.3 + (i % 3) * 0.2, 0.5 + (i % 2) * 0.3, 0.1),
        // sul telefono più piccoli: non devono coprire il titolo
        s: o.s * (o.tasto ? 1 : 0.85 + ((i * 29) % 10) / 30) * (isMobile ? 0.6 : 1),
        tasto: o.tasto,
        ritardo: i / n,
      };
      // i due tasti guardano verso la camera, inclinati
      if (o.tasto) m.rotation.set(0.75, 0, (i ? -1 : 1) * 0.35);
      scena.add(m);
      return m;
    });

    // ellisse di orbita attorno al titolo, in unità di scena
    let rx = 4, ry = 2;
    gl.onResize((w, h) => {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const altezza = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z; // metà altezza visibile
      const larghezza = altezza * camera.aspect;
      if (w / h > 1) { rx = larghezza * 0.62; ry = altezza * 0.62; } else { rx = larghezza * 0.78; ry = altezza * 0.66; }
    });

    const puntatore = { x: 0, y: 0, tx: 0, ty: 0 };
    window.addEventListener('pointermove', (e) => {
      puntatore.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      puntatore.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    let vuoto = false, pp = 0;
    gl.onFrame((t, dt) => {
      pp = damp(pp, prog.p, 8, dt);
      const p = pp;
      if (p < ENTRATA[0] - 0.01) {
        if (!vuoto) { renderer.clear(); vuoto = true; }
        return;
      }
      vuoto = false;
      puntatore.x = damp(puntatore.x, puntatore.tx, 3, dt);
      puntatore.y = damp(puntatore.y, puntatore.ty, 3, dt);
      camera.position.x = puntatore.x * 0.6;
      camera.position.y = -puntatore.y * 0.35;
      camera.lookAt(0, 0, 0);
      const esce = liscio(USCITA, 1, p);
      mesh.forEach((m) => {
        const u = m.userData;
        // ogni oggetto entra con il suo ritardo, dalla profondità dello schermo rotto
        const da = ENTRATA[0] + u.ritardo * (ENTRATA[1] - ENTRATA[0]) * 0.75;
        const e = liscio(da, da + 0.09, p);
        const a = u.a0 + t * u.vel + p * 2.2;
        const ox = Math.cos(a) * rx * u.r;
        const oy = Math.sin(a) * ry * u.r * 0.8;
        const oz = Math.sin(a * 1.3) * u.zr;
        const sx = 1 + esce * 1.6;
        m.position.set(
          THREE.MathUtils.lerp(ox * 0.15, ox * sx, e),
          THREE.MathUtils.lerp(oy * 0.15, oy * sx, e),
          THREE.MathUtils.lerp(-40, oz, e) + esce * 13,
        );
        const sc = u.s * e;
        m.scale.setScalar(Math.max(0.0001, sc));
        if (u.tasto) {
          m.rotation.z += dt * 0.25 * (u.vel > 0 ? 1 : -1);
          m.rotation.x = 0.75 + Math.sin(t * 0.8 + u.a0) * 0.22;
        } else {
          m.rotation.x += dt * u.spin.x;
          m.rotation.y += dt * u.spin.y;
          m.rotation.z += dt * u.spin.z;
        }
      });
      renderer.render(scena, camera);
    });
  }

  /* ---------- il film intero, sopra la scena ---------- */
  function film() {
    const box = q('.viaggio__film');
    const fv = q('.viaggio__film-video');
    const btnAudio = q('.viaggio__audio');
    const testoAudio = q('.viaggio__audio-testo');
    const btnChiudi = q('.viaggio__chiudi');
    const barra = q('.viaggio__barra');
    let aperto = false;
    const tasti = new Set([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End']);
    const ferma = (e) => { if (e.cancelable) e.preventDefault(); };
    const tastiera = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); chiudi(); return; }
      if (e.key === ' ' || e.key === 'k') { e.preventDefault(); if (fv.paused) fv.play().catch(() => {}); else fv.pause(); return; }
      if (tasti.has(e.key)) e.preventDefault();
    };
    const aggiornaAudio = () => {
      btnAudio.setAttribute('aria-pressed', String(!fv.muted));
      testoAudio.textContent = fv.muted ? 'Audio spento' : 'Audio attivo';
      box.classList.toggle('is-suona', !fv.paused && !fv.muted);
    };
    function apri() {
      if (aperto) return;
      aperto = true;
      if (!fv.src) fv.src = `${FILM}${isMobile ? '-m' : ''}.mp4`;
      fv.currentTime = 0;
      box.hidden = false;
      if (lenis) lenis.stop();
      html.style.overflow = 'hidden';
      window.addEventListener('touchmove', ferma, { passive: false });
      window.addEventListener('wheel', ferma, { passive: false });
      window.addEventListener('keydown', tastiera);
      document.body.classList.add('film-in-corso');
      fv.muted = false;
      const pr = fv.play();
      if (pr && pr.catch) pr.catch(() => { fv.muted = true; fv.play().catch(() => {}); aggiornaAudio(); });
      aggiornaAudio();
      btnChiudi.focus({ preventScroll: true });
    }
    function chiudi() {
      if (!aperto) return;
      aperto = false;
      fv.pause();
      box.hidden = true;
      html.style.overflow = '';
      window.removeEventListener('touchmove', ferma);
      window.removeEventListener('wheel', ferma);
      window.removeEventListener('keydown', tastiera);
      document.body.classList.remove('film-in-corso');
      if (lenis) lenis.start();
      btnApri.focus({ preventScroll: true });
    }
    btnApri.addEventListener('click', apri);
    btnChiudi.addEventListener('click', chiudi);
    fv.addEventListener('click', () => { if (fv.paused) fv.play().catch(() => {}); else fv.pause(); });
    fv.addEventListener('ended', chiudi);
    ['play', 'pause', 'volumechange'].forEach((ev) => fv.addEventListener(ev, aggiornaAudio));
    btnAudio.addEventListener('click', () => { fv.muted = !fv.muted; aggiornaAudio(); });
    gsap.ticker.add(() => {
      if (aperto && fv.duration) barra.style.setProperty('--avanza', (fv.currentTime / fv.duration).toFixed(4));
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && aperto) fv.pause(); });
  }
}

/** Divide il titolo in lettere che salgono dal loro taglio (testo leggibile per i lettori di schermo in una copia nascosta). */
function spezza(el) {
  const testo = el.textContent.replace(/\s+/g, ' ').trim();
  const nodi = [...el.childNodes];
  el.textContent = '';
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = testo;
  const vis = document.createElement('span');
  vis.setAttribute('aria-hidden', 'true');
  const chars = [];
  const parola = (str, corsivo) => {
    const w = document.createElement('span');
    w.className = 'vf-w';
    const dentro = corsivo ? document.createElement('em') : w;
    if (corsivo) w.appendChild(dentro);
    [...str].forEach((ch) => {
      const c = document.createElement('span');
      c.className = 'vf-c';
      c.textContent = ch;
      dentro.appendChild(c);
      chars.push(c);
    });
    vis.appendChild(w);
  };
  nodi.forEach((n) => {
    if (n.nodeType === 3) {
      n.textContent.split(/(\s+)/).forEach((tok) => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) vis.appendChild(document.createTextNode(' '));
        else parola(tok, false);
      });
    } else if (n.nodeType === 1) {
      // "our world": a capo, due parole in corsivo
      vis.appendChild(document.createElement('br'));
      n.textContent.split(/\s+/).forEach((w, i, arr) => {
        parola(w, true);
        if (i < arr.length - 1) vis.appendChild(document.createTextNode(' '));
      });
    }
  });
  el.append(sr, vis);
  return chars;
}

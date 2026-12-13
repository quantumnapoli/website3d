(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ════════ Penna: la firma e il disegno si scrivono da soli ════════
     Ogni PNG in assets/pen contiene, per ogni pixel d'inchiostro, il momento in cui
     la penna ci passa (R,G = tempo a 16 bit) e la copertura (A). */
  class Pen {
    constructor(canvas) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.color = canvas.dataset.color || '#17181C';
      this.p = 0;
      this.n = 0;
      this.ready = this.load(canvas.dataset.pen);
    }
    async load(src) {
      const img = new Image();
      img.src = src;
      await img.decode();
      const w = img.naturalWidth, h = img.naturalHeight;
      this.c.width = w; this.c.height = h;
      const off = document.createElement('canvas');
      off.width = w; off.height = h;
      const octx = off.getContext('2d', { willReadFrequently: true });
      octx.drawImage(img, 0, 0);
      const d = octx.getImageData(0, 0, w, h).data;
      const idx = [];
      for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 0) idx.push(i);
      const T = new Float32Array(idx.length);
      idx.forEach((i, k) => { T[k] = (d[i * 4] * 256 + d[i * 4 + 1]) / 65535; });
      const order = new Uint32Array(idx.length).map((_, k) => k);
      order.sort((a, b) => T[a] - T[b]);
      this.pix = new Uint32Array(order.length);
      this.time = new Float32Array(order.length);
      this.alpha = new Uint8Array(order.length);
      order.forEach((k, j) => { this.pix[j] = idx[k]; this.time[j] = T[k]; this.alpha[j] = d[idx[k] * 4 + 3]; });
      this.out = this.ctx.createImageData(w, h);
      const hex = this.color.replace('#', '');
      const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
      for (let j = 0; j < this.pix.length; j++) {
        const o = this.pix[j] * 4;
        this.out.data[o] = r; this.out.data[o + 1] = g; this.out.data[o + 2] = b;
      }
      this.ctx.putImageData(this.out, 0, 0);
    }
    upto(p) {
      let lo = 0, hi = this.time.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (this.time[m] <= p) lo = m + 1; else hi = m; }
      return lo;
    }
    set(p) {
      if (!this.out) return;
      p = clamp(p, 0, 1);
      const target = p >= 1 ? this.pix.length : this.upto(p);
      const D = this.out.data;
      if (target > this.n) for (let j = this.n; j < target; j++) D[this.pix[j] * 4 + 3] = this.alpha[j];
      else if (target < this.n) for (let j = target; j < this.n; j++) D[this.pix[j] * 4 + 3] = 0;
      this.n = target; this.p = p;
      this.ctx.putImageData(this.out, 0, 0);
    }
  }
  const pens = new Map();
  $$('canvas[data-pen]').forEach((c) => {
    const pen = new Pen(c);
    pens.set(c, pen);
    pen.ready.catch(() => document.documentElement.classList.add('no-pen'));
  });
  const penOf = (sel) => pens.get($(sel));

  /* ════════ Visore delle foto ════════ */
  const viewer = $('[data-viewer]');
  if (viewer && typeof viewer.showModal === 'function') {
    const img = $('.viewer-img', viewer), text = $('.viewer-text', viewer), count = $('.viewer-count', viewer);
    let list = [], index = 0, opener = null;
    const visible = () => $$('[data-zoom]').filter((a) => a.offsetParent !== null);
    const show = (i) => {
      index = (i + list.length) % list.length;
      const link = list[index], thumb = $('img', link), cap = link.closest('figure')?.querySelector('figcaption');
      img.src = link.getAttribute('href');
      img.alt = thumb ? thumb.alt : '';
      text.textContent = cap ? cap.textContent : '';
      count.textContent = `${index + 1} di ${list.length}`;
      if (hasGsap && !reduce) gsap.fromTo(img, { opacity: 0, scale: .97 }, { opacity: 1, scale: 1, duration: .5, ease: 'expo.out' });
    };
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-zoom]');
      if (!link) return;
      e.preventDefault();
      list = visible(); opener = link;
      show(list.indexOf(link));
      viewer.showModal();
      window.__lenis?.stop();
    });
    $('.viewer-prev', viewer).addEventListener('click', () => show(index - 1));
    $('.viewer-next', viewer).addEventListener('click', () => show(index + 1));
    $('.viewer-close', viewer).addEventListener('click', () => viewer.close());
    viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener('close', () => { window.__lenis?.start(); opener?.focus({ preventScroll: true }); });
    viewer.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
    });
    let tx = null;
    viewer.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
    viewer.addEventListener('touchend', (e) => {
      if (tx === null) return;
      const dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
      tx = null;
    });
  }

  // Link ancora senza destinazione: non saltare in cima
  $$('a[data-todo]').forEach((a) => a.getAttribute('href') === '#' && a.addEventListener('click', (e) => e.preventDefault()));

  /* ════════ Filtri dell'archivio ════════ */
  const filters = $$('.filter');
  const items = $$('.a-item');
  filters.forEach((btn) => btn.addEventListener('click', () => {
    const cat = btn.dataset.filter;
    filters.forEach((b) => { const on = b === btn; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    const apply = () => items.forEach((it) => it.classList.toggle('is-hidden', cat !== 'tutte' && it.dataset.cat !== cat));
    if (!hasGsap || reduce) { apply(); return; }
    const shown = items.filter((it) => !it.classList.contains('is-hidden'));
    gsap.to(shown, {
      opacity: 0, y: 20, duration: .25, ease: 'power2.in', stagger: .008,
      onComplete: () => {
        apply();
        const next = items.filter((it) => !it.classList.contains('is-hidden'));
        gsap.fromTo(next, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out', stagger: .035, clearProps: 'transform' });
        window.ScrollTrigger?.refresh();
      }
    });
  }));

  /* ════════ Saggio: apertura ════════ */
  const essay = $('[data-essay]');
  if (essay && hasGsap && !reduce) {
    const body = $('.essay-body', essay);
    $('summary', essay).addEventListener('click', (e) => {
      e.preventDefault();
      if (essay.open) {
        gsap.to(body, { height: 0, opacity: 0, duration: .5, ease: 'power3.inOut', onComplete: () => { essay.open = false; gsap.set(body, { clearProps: 'all' }); ScrollTrigger.refresh(); } });
      } else {
        essay.open = true;
        gsap.from(body, { height: 0, opacity: 0, duration: .9, ease: 'expo.out', onComplete: () => { gsap.set(body, { clearProps: 'all' }); ScrollTrigger.refresh(); } });
      }
    });
  }

  /* ════════ Video del ritratto ════════ */
  const video = $('.hero-video');
  const startVideo = () => {
    if (!video || reduce) return;
    video.addEventListener('playing', () => video.classList.add('is-playing'), { once: true });
    $('source', video)?.addEventListener('error', () => video.remove());
    const p = video.play();
    if (p) p.catch(() => {});
  };

  if (!hasGsap || reduce) {
    $('.loader')?.remove();
    pens.forEach((pen) => pen.ready.then(() => pen.set(1)));
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  /* ════════ Scroll morbido ════════ */
  const lenis = typeof window.Lenis !== 'undefined' ? new Lenis({ lerp: .1, smoothWheel: true }) : null;
  window.__lenis = lenis;
  const nav = $('.nav');
  if (lenis) {
    lenis.on('scroll', ScrollTrigger.update);
    lenis.on('scroll', ({ scroll, direction }) => nav.classList.toggle('is-hidden', direction === 1 && scroll > innerHeight * .6));
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach((a) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      a.addEventListener('click', (e) => { const el = $(id); if (!el) return; e.preventDefault(); lenis.scrollTo(el, { duration: 1.6 }); });
    });
  }

  /* ════════ Apertura: la firma si scrive, poi l'onda si ritira ════════ */
  const loader = $('.loader');
  const heroPen = penOf('.hero-pen');
  const heroIntro = () => {
    startVideo();
    gsap.timeline()
      .from('.hero-sub span', { yPercent: 110, opacity: 0, duration: 1, ease: 'expo.out', stagger: .1 })
      .from('.hero-claim', { y: 20, opacity: 0, duration: .9, ease: 'expo.out' }, '-=.7')
      .from('.nav', { y: -30, opacity: 0, duration: .8, ease: 'expo.out' }, '-=.8');
    heroPen?.ready.then(() => gsap.to(heroPen, { p: 1, duration: 2.6, ease: 'power1.inOut', delay: .2, onUpdate() { heroPen.set(heroPen.p); } }));
  };
  if (loader) {
    document.body.classList.add('is-loading');
    lenis?.stop();
    const lp = penOf('.loader-pen');
    const wave = $('.loader-wave-path');
    let lifted = false;
    const lift = () => {
      if (lifted) return;
      lifted = true;
      gsap.timeline({ onComplete: () => { loader.remove(); document.body.classList.remove('is-loading'); lenis?.start(); } })
        .to(wave, { attr: { d: 'M0 0 H100 V0 Q50 20 0 0 Z' }, duration: .5, ease: 'power2.in' })
        .to(loader, { yPercent: -100, duration: 1.1, ease: 'expo.inOut' }, 0)
        .to(wave, { attr: { d: 'M0 0 H100 V0 Q50 0 0 0 Z' }, duration: .6, ease: 'power2.out' }, .55)
        .add(heroIntro, .55);
    };
    const failSafe = setTimeout(lift, 4500);
    lp.ready.then(() => {
      clearTimeout(failSafe);
      gsap.to(lp, { p: 1, duration: 1.9, ease: 'power1.inOut', onUpdate() { lp.set(lp.p); }, onComplete: () => gsap.delayedCall(.25, lift) });
    }).catch(lift);
  } else heroIntro();

  // Il video gira solo quando si vede (e riparte se il browser l'ha messo in pausa)
  if (video) {
    let heroOn = true;
    const resume = () => { if (heroOn && video.isConnected && video.paused && video.classList.contains('is-playing')) video.play().catch(() => {}); };
    ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', onToggle: (s) => { heroOn = s.isActive; if (heroOn) resume(); else video.pause(); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) resume(); });
    video.addEventListener('pause', () => setTimeout(resume, 400));
  }

  /* ════════ Dentro l'occhio: la hero si ferma, le scritte spariscono, si entra nell'occhio sinistro,
     si vola su Napoli (video guidato dallo scroll) e si esce dall'occhio destro ════════ */
  (function eyeDive() {
    const hero = $('.hero'), poster = $('.hero-poster'), dive = $('.hero-dive');
    if (!hero || !poster || !dive) return;
    // pupille nel ritratto originale (1920×1080)
    const IMG = { w: 1920, h: 1080 }, EYE_L = { x: 827, y: 432 }, EYE_R = { x: 1082, y: 432 };
    const T_IN = 1.0, T_OUT = 5.85;          // tratto del video usato: dal tuffo nella pupilla all'ultimo vicolo
    const ZOOM = 9;                          // ingrandimento del ritratto quando l'iride è aperta
    const copy = $$('.hero-title, .hero-sub, .hero-claim, .hero-scroll');
    // posizione a schermo di un punto del ritratto (object-fit: cover, object-position 50% 40%)
    const toScreen = (pt) => {
      const W = hero.clientWidth, H = hero.clientHeight, k = Math.max(W / IMG.w, H / IMG.h);
      return { x: (W - IMG.w * k) * .5 + pt.x * k, y: (H - IMG.h * k) * .4 + pt.y * k, W, H };
    };
    const st = { iris: 0, eye: 'L' };       // iris: 0 chiusa, 1 a tutto schermo
    const paintIris = () => {
      const e = toScreen(st.eye === 'L' ? EYE_L : EYE_R);
      const far = Math.hypot(Math.max(e.x, e.W - e.x), Math.max(e.y, e.H - e.y));
      dive.style.clipPath = `circle(${(st.iris * far).toFixed(1)}px at ${e.x.toFixed(1)}px ${e.y.toFixed(1)}px)`;
      dive.style.visibility = st.iris > 0.001 ? 'visible' : 'hidden';
    };
    const setOrigin = (pt) => { const e = toScreen(pt); poster.style.transformOrigin = `${e.x}px ${e.y}px`; };
    setOrigin(EYE_L);

    // il video segue lo scroll: un solo seek per fotogramma
    let wantT = T_IN, seeking = false;
    const seek = (t) => { wantT = t; if (!seeking) requestAnimationFrame(applySeek); seeking = true; };
    const applySeek = () => { seeking = false; if (dive.readyState >= 1 && Math.abs(dive.currentTime - wantT) > 0.02) dive.currentTime = wantT; };
    dive.addEventListener('loadedmetadata', () => { dive.currentTime = T_IN; }, { once: true });
    const vt = { t: T_IN };

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero, start: 'top top', end: () => '+=' + innerHeight * 4.2, pin: true, scrub: true,
        invalidateOnRefresh: true,
        onRefresh: () => { setOrigin(st.eye === 'L' ? EYE_L : EYE_R); paintIris(); },
        onUpdate: (s) => {
          // il ritratto animato si ferma appena si inizia a scendere: resta la foto, identica al primo fotogramma del volo
          if (video) {
            const off = s.progress > 0.01;
            video.style.opacity = off ? '0' : '';
            if (off && !video.paused) video.pause(); else if (!off && video.paused && video.classList.contains('is-playing')) video.play().catch(() => {});
          }
        },
      },
    });
    // 1. le scritte se ne vanno
    tl.to(copy, { opacity: 0, y: -40, filter: 'blur(10px)', duration: .10, stagger: .015, ease: 'power2.in' }, 0)
    // 2. accelerazione dentro l'occhio sinistro
      .to(poster, { scale: ZOOM, duration: .16, ease: 'power3.in' }, .06)
      .to(st, { iris: 1, duration: .08, ease: 'power2.in', onUpdate: paintIris }, .14)
      .fromTo(vt, { t: T_IN }, { t: T_IN + .5, duration: .08, onUpdate: () => seek(vt.t) }, .14)
    // 3. il volo su Napoli, guidato dallo scroll
      .to(vt, { t: T_OUT, duration: .58, onUpdate: () => seek(vt.t) }, .22)
    // 4. fuori dall'occhio destro: il ritratto (a schermo coperto) passa sul destro, l'iride si richiude sulla pupilla
      .call(() => { st.eye = tl.scrollTrigger.direction > 0 ? 'R' : 'L'; setOrigin(st.eye === 'L' ? EYE_L : EYE_R); paintIris(); }, null, .80)
      .to(st, { iris: 0, duration: .09, ease: 'power2.out', onUpdate: paintIris }, .80)
      .to(poster, { scale: 1, duration: .14, ease: 'power3.out' }, .82)
      .to({}, { duration: .04 }, .96);
    addEventListener('resize', () => { setOrigin(st.eye === 'L' ? EYE_L : EYE_R); paintIris(); });
  })();

  /* ════════ La sirena sott'acqua (WebGL) ════════ */
  (function mermaidWater() {
    const sec = $('.mermaid'), box = $('.mermaid-head'), canvas = $('.mermaid-gl');
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return;
    const vs = 'attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
    const fs = `precision highp float;
      uniform sampler2D u_tex; uniform float u_time; uniform float u_aspect; uniform float u_flow;
      uniform vec4 u_drops[16];
      varying vec2 v;
      void main(){
        vec2 uv = v;
        vec2 off = vec2(sin(uv.y * 11. + u_time * 1.1), cos(uv.x * 9. + u_time * .9)) * .0022 * u_flow;
        for (int i = 0; i < 16; i++) {
          vec4 d = u_drops[i];
          float age = u_time - d.z;
          if (age < 0. || age > 3.5 || d.w <= 0.) continue;
          vec2 dv = uv - d.xy; dv.x *= u_aspect;
          float r = length(dv);
          float w = sin(r * 60. - age * 10.) * exp(-age * 1.3) * exp(-r * 4.5) * d.w;
          vec2 dir = dv / max(r, 1e-4); dir.x /= u_aspect;
          off += dir * w * .014;
        }
        vec4 c = texture2D(u_tex, uv + off);
        float cr = texture2D(u_tex, uv + off * 1.6).r;
        float cb = texture2D(u_tex, uv + off * .5).b;
        float edge = smoothstep(0., .08, uv.x) * smoothstep(1., .92, uv.x) * smoothstep(1., .9, uv.y);
        gl_FragColor = vec4(cr, c.g, cb, c.a) * edge;
      }`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(prog, n);
    const uTime = U('u_time'), uAspect = U('u_aspect'), uFlow = U('u_flow'), uDrops = U('u_drops');
    const drops = new Float32Array(64);
    let dropI = 0;
    const t0 = performance.now();
    const now = () => (performance.now() - t0) / 1000;
    const addDrop = (x, y, s = 1) => { drops.set([x, y, now(), s], dropI * 4); dropI = (dropI + 1) % 16; };

    const size = () => {
      const r = box.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(uAspect, r.width / r.height);
    };
    let running = false, flow = 1, last = { x: -1, y: -1 }, idle;
    const draw = () => {
      if (!running) return;
      gl.uniform1f(uTime, now());
      gl.uniform1f(uFlow, flow);
      gl.uniform4fv(uDrops, drops);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      requestAnimationFrame(draw);
    };
    const start = () => {
      size();
      addEventListener('resize', size);
      ScrollTrigger.create({
        trigger: sec, start: 'top bottom', end: 'bottom top',
        onToggle: (self) => {
          running = self.isActive;
          clearInterval(idle);
          if (running) {
            requestAnimationFrame(draw);
            addDrop(.5, .55, 2.2);
            idle = setInterval(() => addDrop(.25 + Math.random() * .5, .3 + Math.random() * .5, .8), 2200);
          }
        },
        onUpdate: (self) => { flow = 1 + self.progress * 4; }
      });
      const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height }; };
      sec.addEventListener('pointermove', (e) => {
        const p = pos(e);
        if (Math.hypot(p.x - last.x, p.y - last.y) > .035) { addDrop(p.x, p.y, 1); last = p; }
      });
      sec.addEventListener('pointerdown', (e) => { const p = pos(e); addDrop(p.x, p.y, 2.6); });
    };

    const img = new Image();
    img.src = 'assets/face.svg';
    img.decode().then(() => {
      const tc = document.createElement('canvas');
      tc.width = 2268; tc.height = 1888;
      tc.getContext('2d').drawImage(img, 0, 0, 2268, 1888);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      sec.classList.add('gl-on');
      start();
    }).catch(() => {});
  })();
  gsap.from('.mt-line', { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.mermaid', start: 'top 60%', once: true } });

  /* ════════ Parole che si accendono mentre leggi ════════ */
  const splitWords = (el) => {
    const nodes = Array.from(el.childNodes);
    el.textContent = '';
    nodes.forEach((n) => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) el.appendChild(document.createTextNode(' '));
          else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; el.appendChild(s); }
        });
      } else { n.classList?.add('w'); el.appendChild(n); }
    });
    return $$('.w', el);
  };
  $$('[data-words]').forEach((el) => {
    const words = splitWords(el);
    gsap.to(words, { opacity: 1, ease: 'none', stagger: .1, scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 50%', scrub: true } });
  });

  // Il disegno della sirena si traccia mentre scorri
  const drawPen = penOf('.mf-draw canvas');
  drawPen?.ready.then(() => {
    ScrollTrigger.create({ trigger: '.mf-draw', start: 'top 88%', end: 'bottom 45%', scrub: .4, onUpdate: (s) => drawPen.set(s.progress) });
  });

  /* ════════ Tunnel: si cammina in mezzo alle sirene ════════ */
  (function tunnel() {
    const t = $$('.t-item');
    if (!t.length) return;
    const n = t.length, now = $('.tc-now'), title = $('.tunnel-title');
    const render = (p) => {
      const cam = p * (n + 1.2);
      t.forEach((el, i) => {
        const d = i + 1 - cam;
        const op = clamp((5.5 - d) / 2, 0, 1) * clamp((d + .6) / .45, 0, 1);
        const spread = 1 + clamp(1.2 - d, 0, 2) * .9;
        const x = +el.dataset.x * spread, y = +el.dataset.y * spread;
        el.style.opacity = op;
        el.style.visibility = op > .01 ? 'visible' : 'hidden';
        el.style.transform = `translate(-50%, -50%) translate3d(${x}vw, ${y}vh, ${-d * 1300}px) rotate(${x * .1}deg)`;
        el.style.zIndex = Math.round(1000 - d * 10);
      });
      if (now) now.textContent = String(clamp(Math.floor(cam + .4), 1, n)).padStart(2, '0');
      title.style.opacity = clamp(1 - cam * .6, .12, 1);
      title.style.transform = `scale(${1 + cam * .04})`;
    };
    render(0);
    ScrollTrigger.create({ trigger: '.tunnel-pin', start: 'top top', end: () => '+=' + innerHeight * n * .55, pin: true, scrub: true, onUpdate: (s) => render(s.progress) });
  })();

  gsap.from('.archive-title', { yPercent: 50, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.archive', start: 'top 70%', once: true } });
  ScrollTrigger.batch('.a-item', {
    start: 'top 92%', once: true,
    onEnter: (b) => gsap.fromTo(b, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: .9, ease: 'expo.out', stagger: .06, clearProps: 'transform' })
  });

  /* ════════ Cerca la sirena con la luce ════════ */
  (function torch() {
    const sec = $('.torch'), stage = $('.torch-stage'), q = $('.torch-q'), a = $('.torch-a');
    if (!stage) return;
    const pos = { x: stage.clientWidth * .2, y: stage.clientHeight * .3 }, target = { ...pos };
    let found = false;
    const radius = { r: Math.max(120, Math.min(innerWidth, innerHeight) * .17) };
    // dove sta la sirena nella foto, con object-fit cover e object-position 50% 60%
    const MX = .5, MY = .44;
    const mermaidAt = () => {
      const W = stage.clientWidth, H = stage.clientHeight, iw = 1224, ih = 1229;
      const s = Math.max(W / iw, H / ih), dw = iw * s, dh = ih * s;
      return { x: (W - dw) * .5 + dw * MX, y: (H - dh) * .6 + dh * MY };
    };
    const reveal = () => {
      if (found) return;
      found = true;
      sec.classList.add('is-found');
      q.textContent = 'Eccola.';
      a.textContent = 'La sirena appare maestosa e silenziosa.';
      gsap.to(radius, { r: Math.hypot(innerWidth, innerHeight), duration: 2.4, ease: 'expo.inOut' });
    };
    gsap.ticker.add(() => {
      pos.x += (target.x - pos.x) * .12; pos.y += (target.y - pos.y) * .12;
      stage.style.setProperty('--x', pos.x + 'px');
      stage.style.setProperty('--y', pos.y + 'px');
      stage.style.setProperty('--r', radius.r + 'px');
      if (!found) { const m = mermaidAt(); if (Math.hypot(pos.x - m.x, pos.y - m.y) < radius.r * .55) reveal(); }
    });
    if (finePointer) {
      stage.addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(); target.x = e.clientX - r.left; target.y = e.clientY - r.top; });
    } else {
      // sul telefono la luce cerca da sola mentre scorri
      ScrollTrigger.create({
        trigger: stage, start: 'top 60%', end: 'bottom 70%', scrub: true,
        onUpdate: (s) => {
          const m = mermaidAt(), p = s.progress, W = stage.clientWidth, H = stage.clientHeight;
          target.x = W * .15 + (m.x - W * .15) * p + Math.sin(p * 9) * W * .15 * (1 - p);
          target.y = H * .25 + (m.y - H * .25) * p;
        }
      });
    }
  })();

  /* ════════ Il saggio ════════ */
  const et = $('.essay-title');
  if (et) {
    const words = et.textContent.trim().split(' ');
    et.setAttribute('aria-label', words.join(' '));
    et.innerHTML = words.map((w) => `<span class="wd" aria-hidden="true" style="display:inline-block;white-space:nowrap">${[...w].map((c) => `<span class="ch">${c}</span>`).join('')}</span>`).join(' ');
    gsap.from($$('.ch', et), { yPercent: 70, opacity: 0, rotate: 6, duration: 1, ease: 'expo.out', stagger: .025, scrollTrigger: { trigger: et, start: 'top 80%', once: true } });
  }
  $$('.names-list .n').forEach((n) => {
    gsap.fromTo(n, { fontVariationSettings: "'wdth' 62", fontWeight: 400 }, {
      fontVariationSettings: "'wdth' 112", fontWeight: 900, ease: 'none',
      scrollTrigger: { trigger: n, start: 'top 92%', end: 'top 45%', scrub: true }
    });
  });

  /* ════════ Umane: parole che mostrano le foto ════════ */
  (function hoverWords() {
    const float = $('.hw-float'), fimg = $('img', float);
    if (!float) return;
    const xTo = gsap.quickTo(float, 'x', { duration: .5, ease: 'expo.out' });
    const yTo = gsap.quickTo(float, 'y', { duration: .5, ease: 'expo.out' });
    let lastX = 0;
    gsap.set(float, { scale: .7 });
    const show = (w, x, y) => {
      fimg.src = w.dataset.img;
      gsap.to(float, { opacity: 1, scale: 1, duration: .45, ease: 'expo.out', overwrite: 'auto' });
      xTo(x - 120); yTo(y - 160);
    };
    const hide = () => gsap.to(float, { opacity: 0, scale: .7, duration: .3, ease: 'power2.in', overwrite: 'auto' });
    $$('.hw').forEach((w) => {
      w.addEventListener('pointerenter', (e) => show(w, e.clientX, e.clientY));
      w.addEventListener('pointermove', (e) => { xTo(e.clientX - 120); yTo(e.clientY - 160); gsap.to(float, { rotate: clamp((e.clientX - lastX) * .6, -14, 14), duration: .4 }); lastX = e.clientX; });
      w.addEventListener('pointerleave', hide);
      w.addEventListener('focus', () => { const r = w.getBoundingClientRect(); show(w, r.left + r.width / 2, r.top); });
      w.addEventListener('blur', hide);
    });
  })();

  // Le foto si impilano una sull'altra
  (function stack() {
    const cards = $$('.stack .card');
    if (!cards.length) return;
    const rots = [-5, 4, -2.5, 6, -4];
    cards.forEach((c, i) => gsap.set(c, { yPercent: i === 0 ? 0 : 140, rotate: rots[i % rots.length], zIndex: i }));
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.stack', start: 'top top', end: () => '+=' + innerHeight * (cards.length - 1) * .7, pin: true, scrub: .6 } });
    cards.slice(1).forEach((c, i) => {
      tl.to(c, { yPercent: 0, ease: 'power2.out', duration: 1 }, i)
        .to(cards[i], { scale: .9, opacity: .55, duration: 1, ease: 'none' }, i);
    });
  })();

  /* ════════ Il libro in 3D ════════ */
  (function book() {
    const b = $('.book3d'), scene = $('.book-scene');
    if (!b) return;
    const st = { sy: -35, mx: 0, my: 0 };
    const mxTo = gsap.quickTo(st, 'mx', { duration: .8, ease: 'expo.out' });
    const myTo = gsap.quickTo(st, 'my', { duration: .8, ease: 'expo.out' });
    ScrollTrigger.create({ trigger: '.book', start: 'top bottom', end: 'bottom top', scrub: true, onUpdate: (s) => { st.sy = 48 - s.progress * 62; } });
    scene.addEventListener('pointermove', (e) => {
      const r = scene.getBoundingClientRect();
      mxTo(((e.clientX - r.left) / r.width - .5) * 90);
      myTo(((e.clientY - r.top) / r.height - .5) * -30);
    });
    scene.addEventListener('pointerleave', () => { mxTo(0); myTo(0); });
    gsap.ticker.add(() => { b.style.transform = `rotateX(${8 + st.my}deg) rotateY(${st.sy + st.mx}deg)`; });
  })();

  // Le pagine si trascinano
  (function spreads() {
    const wrap = $('.spreads'), track = $('.spreads-track');
    if (!wrap) return;
    let x = 0, start = 0, sx = 0, v = 0, lx = 0, drag = false;
    const max = () => Math.min(0, wrap.clientWidth - track.scrollWidth - parseFloat(getComputedStyle(wrap).paddingLeft) * 2);
    const set = (nx) => { x = clamp(nx, max(), 0); gsap.set(track, { x }); };
    const glide = (to, dur) => gsap.to(track, { x: clamp(to, max(), 0), duration: dur, ease: 'expo.out', onUpdate() { x = gsap.getProperty(track, 'x'); } });
    wrap.addEventListener('pointerdown', (e) => { drag = true; start = e.clientX; sx = x; lx = e.clientX; v = 0; wrap.setPointerCapture(e.pointerId); gsap.killTweensOf(track); });
    wrap.addEventListener('pointermove', (e) => { if (!drag) return; v = e.clientX - lx; lx = e.clientX; set(sx + e.clientX - start); });
    const end = () => { if (!drag) return; drag = false; glide(x + v * 14, 1.1); };
    wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', end);
    wrap.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); glide(x + (e.key === 'ArrowRight' ? -400 : 400), .8); }
    });
  })();

  /* ════════ Contatti ════════ */
  (function marquee() {
    const track = $('.marquee-track');
    if (!track) return;
    let x = 0, dir = 1, boost = 0;
    lenis?.on('scroll', ({ velocity, direction }) => { if (direction) dir = direction; boost = Math.min(Math.abs(velocity) * .4, 14); });
    gsap.ticker.add(() => {
      const half = track.scrollWidth / 2;
      x -= (1.4 + boost) * dir;
      boost *= .92;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      track.style.transform = `translate3d(${x}px,0,0)`;
    });
  })();
  const contactPen = penOf('.contact-pen');
  contactPen?.ready.then(() => {
    ScrollTrigger.create({ trigger: '.contact-pen', start: 'top 80%', once: true, onEnter: () => gsap.to(contactPen, { p: 1, duration: 2.4, ease: 'power1.inOut', onUpdate() { contactPen.set(contactPen.p); } }) });
  });

  // «ormai» si scrive a mano, poi si riempie di rosso
  const ormai = $('.ormai text');
  if (ormai) {
    gsap.set(ormai, { strokeDasharray: 4200, strokeDashoffset: 4200, fillOpacity: 0 });
    gsap.timeline({ scrollTrigger: { trigger: '.footer', start: 'top 85%', end: 'bottom bottom', scrub: .6 } })
      .to(ormai, { strokeDashoffset: 0, ease: 'none', duration: 1 })
      .to(ormai, { fillOpacity: 1, ease: 'none', duration: .4 });
  }

  /* ════════ Cursore e bottoni magnetici ════════ */
  if (finePointer) {
    const cur = $('.cursor'), label = $('.cursor-label');
    document.documentElement.classList.add('has-cursor');
    const xTo = gsap.quickTo(cur, 'x', { duration: .35, ease: 'expo.out' });
    const yTo = gsap.quickTo(cur, 'y', { duration: .35, ease: 'expo.out' });
    addEventListener('pointermove', (e) => { cur.classList.add('is-on'); xTo(e.clientX); yTo(e.clientY); });
    document.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
    document.addEventListener('pointerover', (e) => {
      const el = e.target.closest('[data-cursor]');
      cur.classList.toggle('is-label', !!el);
      label.textContent = el ? el.dataset.cursor : '';
    });
    $$('.magnetic').forEach((m) => {
      const mx = gsap.quickTo(m, 'x', { duration: .6, ease: 'expo.out' }), my = gsap.quickTo(m, 'y', { duration: .6, ease: 'expo.out' });
      m.addEventListener('pointermove', (e) => { const r = m.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * .3); my((e.clientY - r.top - r.height / 2) * .4); });
      m.addEventListener('pointerleave', () => { mx(0); my(0); });
    });
  }

  /* ════════ Il muro di Instagram: post incollati da trascinare ════════ */
  (function igWall() {
    const wall = $('.ig-wall'), cards = $$('.ig-card');
    if (!wall || !cards.length) return;
    let s = 3;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const pose = cards.map(() => ({ x: (rnd() - .5) * 40, y: (rnd() - .5) * 50, r: (rnd() - .5) * 12 }));
    const desktop = window.matchMedia('(min-width: 761px)').matches;
    if (desktop) cards.forEach((c, i) => gsap.set(c, { x: pose[i].x, y: pose[i].y, rotation: pose[i].r }));

    // arrivano sbattuti sul muro, uno dopo l'altro
    gsap.from(cards, {
      scale: 1.35, opacity: 0, y: '-=120', rotation: (i) => (desktop ? pose[i].r : 0) + (rnd() - .5) * 40,
      duration: .7, ease: 'back.out(1.6)', stagger: { each: .06, from: 'random' },
      scrollTrigger: { trigger: wall, start: 'top 80%', once: true }
    });
    if (!desktop || typeof window.Draggable === 'undefined') return;
    gsap.registerPlugin(Draggable);

    const BIG = 2.2;
    cards.forEach((card) => {
      let moved = false, vx = 0, vy = 0, lx = 0, ly = 0, lt = 0;
      card.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } });
      // limiti del muro calcolati sulla posizione naturale della carta (senza ingrandimento)
      const limits = () => ({
        minX: -card.offsetLeft, maxX: wall.clientWidth - card.offsetLeft - card.offsetWidth,
        minY: -card.offsetTop, maxY: wall.clientHeight - card.offsetTop - card.offsetHeight
      });
      Draggable.create(card, {
        type: 'x,y', dragClickables: true, zIndexBoost: true, minimumMovement: 6,
        onPress() { moved = false; gsap.killTweensOf(card); lx = this.x; ly = this.y; lt = performance.now(); },
        onDragStart() {
          moved = true;
          card.classList.add('is-lifted');
          // tieni premuto e sposta: la foto si ingrandisce
          gsap.to(card, { scale: BIG, duration: .45, ease: 'expo.out' });
        },
        onDrag() {
          const t = performance.now(), dt = Math.max(t - lt, 1);
          vx = (this.x - lx) / dt; vy = (this.y - ly) / dt; lx = this.x; ly = this.y; lt = t;
          gsap.to(card, { rotation: gsap.utils.clamp(-18, 18, vx * 9), duration: .4, overwrite: 'auto' });
        },
        onRelease() {
          card.classList.remove('is-lifted');
          if (!moved) return;
          // rilasci: si richiude e scivola con l'inerzia, dentro il muro
          const L = limits();
          gsap.to(card, {
            scale: 1,
            x: gsap.utils.clamp(L.minX, L.maxX, this.x + vx * 220),
            y: gsap.utils.clamp(L.minY, L.maxY, this.y + vy * 220),
            rotation: (Math.random() - .5) * 14,
            duration: .9, ease: 'expo.out', onUpdate: () => this.update()
          });
          setTimeout(() => { moved = false; }, 50);
        }
      });
    });
  })();

  /* ════════ Colore di fondo che cambia con la sezione ════════
     (creato dopo i pin, così le posizioni tengono conto dello spazio aggiunto) */
  $$('[data-bg]').forEach((sec) => {
    ScrollTrigger.create({
      trigger: sec, start: 'top 55%', end: 'bottom 55%',
      onToggle: (self) => self.isActive && gsap.to(document.body, { '--bg': sec.dataset.bg, '--fg': sec.dataset.fg, duration: .9, ease: 'power2.out', overwrite: true })
    });
  });

  /* ════════ Voce di menu corrente ════════ */
  $$('.nav-links a').forEach((link) => {
    const target = $(link.getAttribute('href'));
    if (!target) return;
    ScrollTrigger.create({ trigger: target, start: 'top center', end: 'bottom center', onToggle: (s) => link.setAttribute('aria-current', s.isActive ? 'true' : 'false') });
  });

  addEventListener('load', () => ScrollTrigger.refresh());
})();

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

  /* ════════ Galleria: le foto si sciolgono una nell'altra (morphing liquido in WebGL) ════════
     Effetto 087 "Hover Liquid Morph" della libreria, riscritto in WebGL puro: un fronte d'inchiostro
     irregolare nasce dal lato da cui si arriva e si allarga; dentro il fronte le due foto sono deformate
     da un campo di rumore che scorre, con aberrazione cromatica. Si apre volando dalla miniatura cliccata.
     Si naviga con frecce, rotellina, trascinamento/swipe, tastiera e striscia di miniature. */
  const viewer = $('[data-viewer]');
  if (viewer && typeof viewer.showModal === 'function') {
    const img = $('.viewer-img', viewer), text = $('.viewer-text', viewer), count = $('.viewer-count', viewer);
    const nowEl = $('.viewer-now', viewer), totEl = $('.viewer-tot', viewer), strip = $('.viewer-strip', viewer);
    const canvas = $('.viewer-gl', viewer);
    const anim = hasGsap && !reduce;
    let list = [], index = 0, opener = null, busy = false;
    const visible = () => $$('[data-zoom]').filter((a) => a.offsetParent !== null);
    const pad = (n) => String(n).padStart(2, '0');
    const capOf = (link) => link.closest('figure')?.querySelector('figcaption')?.textContent.trim()
      || $('img', link)?.alt || '';

    /* ---- WebGL ---- */
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
    const G = { ok: false };
    if (gl && anim) (function setup() {
      const vs = 'attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
      const fs = `precision highp float;
        uniform sampler2D uA, uB; uniform vec4 uRectA, uRectB; uniform float uP, uTime, uAspect, uIn; uniform vec2 uOrigin;
        varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
          return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y); }
        float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return v; }
        // una foto "contain" nel suo rettangolo (x, y, w, h in uv dello schermo); fuori è trasparente
        vec4 photo(sampler2D t, vec4 r, vec2 uv, vec2 off){
          vec2 q = (uv - r.xy) / r.zw;
          float inside = step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.);
          vec2 qa = (uv + off - r.xy) / r.zw, qb = (uv - off - r.xy) / r.zw;
          vec4 c = texture2D(t, vec2(q.x, 1. - q.y));
          c.r = texture2D(t, vec2(qa.x, 1. - qa.y)).r; c.b = texture2D(t, vec2(qb.x, 1. - qb.y)).b;
          return vec4(c.rgb, inside);
        }
        void main(){
          vec2 uv = vUv, asp = vec2(uAspect, 1.); float t = uTime;
          vec2 q = uv * asp * 2.2;
          vec2 flow = vec2(fbm(q + vec2(0., t * .18)), fbm(q + vec2(5.2, 1.3) - vec2(t * .15, 0.))) - .5;
          float d = length((uv - uOrigin) * asp);
          float n = fbm(uv * asp * 3. + t * .12);
          vec2 o = uOrigin * asp;
          float reach = max(max(length(o), length(o - vec2(asp.x, 0.))), max(length(o - vec2(0., 1.)), length(o - asp))) + .4;
          float tl = 1. - smoothstep(uP * reach - .26, uP * reach, d + (n - .5) * .45);
          if (uP <= .001) tl = 0.; if (uP >= .999) tl = 1.;
          float band = 4. * tl * (1. - tl);
          vec2 wA = flow * .24 * (tl + band * .6), wB = -flow * .24 * ((1. - tl) + band * .6);
          vec2 ca = flow * .04 * band + (uv - uOrigin) * .008 * band;
          // all'apertura la foto "si posa": un po' di increspatura che si spegne
          vec2 settle = flow * .05 * (1. - uIn);
          vec4 A = photo(uA, uRectA, uv + wA + settle, ca), B = photo(uB, uRectB, uv + wB, ca);
          float m = smoothstep(0., 1., tl);
          vec3 col = mix(A.rgb, B.rgb, m); float al = mix(A.a, B.a, m);
          col += vec3(.95, .93, .88) * pow(band, 3.) * .08 * al;
          // il bordo del fronte lascia una scia rossa d'inchiostro
          col = mix(col, vec3(.95, .06, .06), smoothstep(.55, 1., band) * .35 * max(A.a, B.a));
          gl_FragColor = vec4(col, max(al, smoothstep(.4, 1., band) * max(A.a, B.a)) * uIn);
        }`;
      const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      try {
        const pr = gl.createProgram();
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
        gl.useProgram(pr);
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const U = {}; ['uA', 'uB', 'uRectA', 'uRectB', 'uP', 'uTime', 'uAspect', 'uIn', 'uOrigin'].forEach((k) => (U[k] = gl.getUniformLocation(pr, k)));
        gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
        Object.assign(G, { ok: true, U, tex: new Map(), A: null, B: null, p: 0, inn: 0, origin: [1, .5], raf: 0, t0: performance.now() });
      } catch (err) { console.info('Galleria senza WebGL:', err.message); }
    })();

    const loadTex = (src) => {
      if (G.tex.has(src)) return G.tex.get(src);
      const pr = new Promise((ok) => {
        const im = new Image(); im.decoding = 'async';
        im.onload = () => {
          const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          ok({ t, w: im.naturalWidth, h: im.naturalHeight });
        };
        im.onerror = () => ok(null);
        im.src = src;
      });
      G.tex.set(src, pr); return pr;
    };
    // rettangolo della foto a schermo (contain nello spazio libero tra testata, frecce e miniature)
    const box = (w, h) => {
      const W = innerWidth, H = innerHeight, mob = W < 900;
      const mx = mob ? 12 : 110, top = mob ? 150 : 110, bottom = mob ? 160 : 120;
      const bw = W - mx * 2, bh = H - top - bottom, k = Math.min(bw / w, bh / h);
      const rw = w * k, rh = h * k;
      return { x: (W - rw) / 2, y: top + (bh - rh) / 2, w: rw, h: rh };
    };
    const rectUv = (t) => { const r = box(t.w, t.h); return [r.x / innerWidth, 1 - (r.y + r.h) / innerHeight, r.w / innerWidth, r.h / innerHeight]; };
    const draw = () => {
      if (!G.A) return;
      const W = Math.round(innerWidth * Math.min(devicePixelRatio, 2)), H = Math.round(innerHeight * Math.min(devicePixelRatio, 2));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const B = G.B || G.A;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.A.t);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t);
      gl.uniform4fv(G.U.uRectA, rectUv(G.A)); gl.uniform4fv(G.U.uRectB, rectUv(B));
      gl.uniform1f(G.U.uP, G.B ? G.p : 0); gl.uniform1f(G.U.uIn, G.inn);
      gl.uniform1f(G.U.uTime, (performance.now() - G.t0) / 1000); gl.uniform1f(G.U.uAspect, innerWidth / innerHeight);
      gl.uniform2fv(G.U.uOrigin, G.origin);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const loop = () => { draw(); G.raf = viewer.open ? requestAnimationFrame(loop) : 0; };

    /* ---- testi e miniature ---- */
    const setText = (dir) => {
      const link = list[index];
      nowEl.textContent = pad(index + 1); totEl.textContent = '/ ' + pad(list.length);
      text.textContent = capOf(link); count.textContent = `${index + 1} di ${list.length}`;
      $$('.viewer-thumb', strip).forEach((b, i) => { b.classList.toggle('is-on', i === index); b.setAttribute('aria-current', i === index ? 'true' : 'false'); });
      const on = $$('.viewer-thumb', strip)[index];
      if (on) strip.scrollTo({ left: on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2 });
      if (anim) {
        gsap.fromTo(nowEl, { yPercent: dir >= 0 ? 100 : -100 }, { yPercent: 0, duration: .7, ease: 'expo.out' });
        gsap.fromTo(text, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, ease: 'expo.out', delay: .1 });
      }
    };
    const buildStrip = () => {
      strip.innerHTML = '';
      list.forEach((link, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'viewer-thumb'; b.setAttribute('role', 'listitem');
        b.setAttribute('aria-label', `Foto ${i + 1}: ${capOf(link)}`);
        b.style.backgroundImage = `url("${$('img', link)?.currentSrc || link.getAttribute('href')}")`;
        b.addEventListener('click', (e) => { const r = canvas.getBoundingClientRect(); go(i, [e.clientX / r.width, 1 - e.clientY / r.height]); });
        strip.appendChild(b);
      });
    };

    /* ---- navigazione ---- */
    const go = async (i, origin) => {
      const next = (i + list.length) % list.length;
      if (next === index || busy) return;
      const dir = i > index ? 1 : -1;
      index = next;
      const src = list[index].getAttribute('href');
      img.src = src; img.alt = $('img', list[index])?.alt || '';
      setText(dir);
      if (!G.ok) { if (anim) gsap.fromTo(img, { opacity: 0, scale: .97 }, { opacity: 1, scale: 1, duration: .5, ease: 'expo.out' }); return; }
      busy = true;
      const t = await loadTex(src);
      if (!t) { busy = false; return; }
      G.B = t; G.p = 0;
      G.origin = origin || (dir > 0 ? [1.02, .5] : [-.02, .5]);
      gsap.to(G, { p: 1, duration: 1.25, ease: 'power2.inOut', onComplete: () => { G.A = G.B; G.B = null; G.p = 0; busy = false; } });
      // precarica la successiva
      loadTex(list[(index + dir + list.length) % list.length].getAttribute('href'));
    };
    const step = (d) => go(index + d);

    /* ---- apertura e chiusura ---- */
    const flyFrom = (link, toRect, back) => new Promise((done) => {
      const th = $('img', link), r = (th || link).getBoundingClientRect();
      if (!anim || !th || r.width === 0 || r.bottom < 0 || r.top > innerHeight) return done();
      const fly = document.createElement('img');
      fly.className = 'viewer-fly'; fly.src = th.currentSrc || th.src; fly.alt = '';
      Object.assign(fly.style, { left: toRect.x + 'px', top: toRect.y + 'px', width: toRect.w + 'px', height: toRect.h + 'px' });
      viewer.appendChild(fly);
      const from = { x: r.left - toRect.x, y: r.top - toRect.y, scaleX: r.width / toRect.w, scaleY: r.height / toRect.h };
      gsap.set(fly, { transformOrigin: '0 0' });
      const tw = back
        ? gsap.fromTo(fly, { x: 0, y: 0, scaleX: 1, scaleY: 1 }, { ...from, duration: .8, ease: 'expo.inOut' })
        : gsap.fromTo(fly, from, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: .9, ease: 'expo.inOut' });
      tw.eventCallback('onComplete', () => { done(); fly.remove(); });
    });

    document.addEventListener('click', async (e) => {
      const link = e.target.closest('[data-zoom]');
      if (!link || viewer.open) return;
      e.preventDefault();
      list = visible(); opener = link; index = list.indexOf(link);
      const src = link.getAttribute('href');
      img.src = src; img.alt = $('img', link)?.alt || '';
      buildStrip(); setText(1);
      viewer.classList.toggle('is-gl', G.ok);
      viewer.showModal();
      window.__lenis?.stop();
      if (anim) gsap.fromTo($$('.viewer-meta, .viewer-strip, .viewer-btn, .viewer-close', viewer), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .8, ease: 'expo.out', stagger: .05, delay: .3 });
      if (!G.ok) { if (anim) gsap.fromTo(img, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: .7, ease: 'expo.out' }); return; }
      const th = $('img', link);
      const tex = await loadTex(src);
      if (!tex) { viewer.classList.remove('is-gl'); return; }
      G.A = tex; G.B = null; G.p = 0; G.inn = 0;
      if (!G.raf) loop();
      await flyFrom(link, box(tex.w, tex.h), false);
      gsap.to(G, { inn: 1, duration: .5, ease: 'power2.out' });
      loadTex(list[(index + 1) % list.length].getAttribute('href'));
    });

    const close = async () => {
      if (!viewer.open || viewer.dataset.closing) return;
      viewer.dataset.closing = '1';
      if (anim) {
        gsap.to($$('.viewer-meta, .viewer-strip, .viewer-btn, .viewer-close', viewer), { opacity: 0, duration: .3 });
        const link = list[index];
        if (G.ok && G.A) {
          const back = link === opener || link.getBoundingClientRect().height > 0;
          gsap.to(G, { inn: 0, duration: .25 });
          if (back) await flyFrom(link, box(G.A.w, G.A.h), true);
        }
      }
      delete viewer.dataset.closing;
      viewer.close();
    };
    $('.viewer-prev', viewer).addEventListener('click', () => step(-1));
    $('.viewer-next', viewer).addEventListener('click', () => step(1));
    $('.viewer-close', viewer).addEventListener('click', close);
    viewer.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    viewer.addEventListener('close', () => { window.__lenis?.start(); opener?.focus({ preventScroll: true }); cancelAnimationFrame(G.raf); G.raf = 0; });
    viewer.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    // rotellina: una foto per gesto
    let wheelLock = 0;
    viewer.addEventListener('wheel', (e) => {
      e.preventDefault();
      const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(d) < 12 || performance.now() < wheelLock) return;
      wheelLock = performance.now() + 900; step(d > 0 ? 1 : -1);
    }, { passive: false });
    // trascinamento e swipe: il fronte parte dal punto in cui si lascia
    let sx = null, sy = 0;
    const down = (x, y) => { sx = x; sy = y; };
    const up = (x, y) => {
      if (sx === null) return;
      const dx = x - sx; sx = null;
      if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
      else if (Math.abs(dx) < 6 && Math.abs(y - sy) < 6 && G.ok && G.A) {
        // tap fuori dalla foto: chiude
        const r = box(G.A.w, G.A.h);
        if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) close();
      }
    };
    canvas.addEventListener('pointerdown', (e) => down(e.clientX, e.clientY));
    canvas.addEventListener('pointerup', (e) => up(e.clientX, e.clientY));
    viewer.addEventListener('touchstart', (e) => { if (e.target === canvas) return; down(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    viewer.addEventListener('touchend', (e) => { if (e.target === canvas) return; up(e.changedTouches[0].clientX, e.changedTouches[0].clientY); });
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
    const resume = () => { if (heroOn && scrollY < 2 && video.isConnected && video.paused && video.classList.contains('is-playing')) video.play().catch(() => {}); };
    ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', onToggle: (s) => { heroOn = s.isActive; if (heroOn) resume(); else video.pause(); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) resume(); });
    video.addEventListener('pause', () => setTimeout(resume, 400));
  }

  /* ════════ Dentro l'occhio: la hero si ferma, le scritte spariscono e si entra nell'occhio sinistro
     del ritratto che si sta muovendo (il fotogramma di quell'istante), si vola su Napoli (video guidato
     dallo scroll) e si esce dall'occhio destro ════════ */
  (function eyeDive() {
    const hero = $('.hero'), poster = $('.hero-poster'), dive = $('.hero-dive');
    if (!hero || !poster || !dive) return;
    // pupille [sx x, sx y, dx x, dx y] in frazioni del fotogramma, un campione ogni 2 fotogrammi (24 fps)
    // del video del ritratto: ricavate seguendo l'iride di ciascun occhio fotogramma per fotogramma
    // (gli occhi si muovono rispetto ai disegni sul volto); nei battiti di ciglia valori interpolati;
    // il punto è il centro dell'iride misurato sul fotogramma 0
    const EYES = [[0.4292,0.4046,0.5646,0.4046],[0.4292,0.4037,0.5651,0.4037],[0.4292,0.4027,0.5657,0.4027],[0.4292,0.4018,0.5662,0.4018],[0.4292,0.4009,0.5667,0.4037],[0.4292,0.3972,0.5677,0.399],[0.4292,0.3944,0.5683,0.3944],[0.4287,0.3889,0.5693,0.3889],[0.4287,0.3879,0.5693,0.3879],[0.4282,0.3824,0.5703,0.3824],[0.4282,0.3805,0.5709,0.3805],[0.4282,0.3768,0.5714,0.3768],[0.4276,0.3722,0.5719,0.3722],[0.4271,0.3703,0.5724,0.3703],[0.4266,0.3657,0.5724,0.3657],[0.4261,0.3648,0.5724,0.3648],[0.4256,0.3629,0.573,0.3629],[0.4245,0.3592,0.573,0.3592],[0.424,0.3583,0.573,0.3583],[0.423,0.3546,0.573,0.3546],[0.423,0.3537,0.573,0.3537],[0.4219,0.3509,0.5735,0.3509],[0.4219,0.35,0.5735,0.35],[0.4214,0.3481,0.574,0.3481],[0.4214,0.3463,0.575,0.3463],[0.4214,0.3453,0.5756,0.3453],[0.4214,0.3435,0.5766,0.3435],[0.4214,0.3426,0.5771,0.3435],[0.4214,0.3416,0.5776,0.3426],[0.4214,0.3407,0.5787,0.3416],[0.4214,0.3398,0.5792,0.3407],[0.4214,0.3389,0.5802,0.3398],[0.4214,0.3389,0.5802,0.3398],[0.4209,0.3379,0.5813,0.3389],[0.4209,0.3379,0.5813,0.3389],[0.4209,0.3379,0.5823,0.3389],[0.4209,0.337,0.5829,0.3379],[0.4209,0.337,0.5834,0.3379],[0.4204,0.3361,0.5839,0.337],[0.4204,0.3361,0.5844,0.337],[0.4204,0.3361,0.5849,0.337],[0.4204,0.3352,0.586,0.337],[0.4204,0.3352,0.5865,0.3361],[0.4198,0.3342,0.587,0.3361],[0.4198,0.3342,0.587,0.3361],[0.4188,0.3342,0.5875,0.3361],[0.4188,0.3342,0.5875,0.3361],[0.4188,0.3342,0.5881,0.3361],[0.4183,0.3342,0.5891,0.3352],[0.4183,0.3342,0.5891,0.3352],[0.4183,0.3342,0.5901,0.3352],[0.4183,0.3342,0.5907,0.3352],[0.4183,0.3342,0.5912,0.3352],[0.4188,0.3352,0.5922,0.3361],[0.4187,0.3357,0.5927,0.337],[0.4186,0.3363,0.5933,0.3379],[0.4185,0.3368,0.5938,0.3389],[0.4184,0.3374,0.5943,0.3398],[0.4183,0.3379,0.5948,0.3407],[0.4178,0.337,0.5948,0.3389],[0.4167,0.337,0.5954,0.3389],[0.4167,0.337,0.5954,0.3389],[0.4162,0.337,0.5959,0.3389],[0.4162,0.337,0.5959,0.3389],[0.4157,0.337,0.5964,0.3389],[0.4151,0.337,0.5969,0.3389],[0.4151,0.337,0.5969,0.3389],[0.4146,0.337,0.5974,0.3389],[0.4146,0.337,0.598,0.3389],[0.4141,0.337,0.5985,0.3389],[0.4141,0.337,0.5985,0.3389],[0.4141,0.337,0.599,0.3398],[0.4136,0.3379,0.6,0.3398],[0.4136,0.3389,0.6,0.3407],[0.4136,0.3398,0.6011,0.3426],[0.4136,0.3407,0.6016,0.3426],[0.4136,0.3416,0.6021,0.3435],[0.4141,0.3435,0.6032,0.3453],[0.4146,0.3444,0.6037,0.3463],[0.4146,0.3463,0.6037,0.349],[0.4146,0.3472,0.6037,0.349],[0.4141,0.35,0.6032,0.3518],[0.4136,0.35,0.6026,0.3518],[0.4131,0.3518,0.6021,0.3537],[0.4131,0.3546,0.6021,0.3565],[0.4131,0.3555,0.6021,0.3574],[0.4131,0.3583,0.6026,0.3602],[0.4136,0.3592,0.6026,0.3611],[0.4136,0.3611,0.6026,0.3629],[0.4131,0.3639,0.6021,0.3657],[0.4125,0.3648,0.6016,0.3666],[0.412,0.3676,0.6011,0.3685],[0.412,0.3676,0.6006,0.3694],[0.4115,0.3694,0.6,0.3703],[0.4115,0.3694,0.6,0.3703],[0.411,0.3703,0.6,0.3713],[0.411,0.3713,0.5995,0.3722],[0.4115,0.3703,0.6,0.3713],[0.4115,0.3694,0.6,0.3703],[0.412,0.3685,0.6006,0.3694],[0.412,0.3676,0.6011,0.3685],[0.4125,0.3657,0.6016,0.3666],[0.4131,0.3639,0.6021,0.3648],[0.4136,0.3629,0.6026,0.3639],[0.4136,0.3602,0.6026,0.362],[0.4136,0.3592,0.6026,0.3611],[0.4131,0.3565,0.6021,0.3583],[0.4131,0.3546,0.6021,0.3565],[0.4131,0.3537,0.6021,0.3555],[0.4136,0.3509,0.6026,0.3527],[0.4141,0.35,0.6032,0.3527],[0.4146,0.3472,0.6037,0.35],[0.4151,0.3463,0.6037,0.349],[0.4151,0.3444,0.6037,0.3472],[0.4141,0.3435,0.6032,0.3463],[0.4141,0.3426,0.6026,0.3453],[0.4136,0.3407,0.6021,0.3435],[0.4136,0.3407,0.6016,0.3435],[0.4141,0.3389,0.6006,0.3416],[0.4141,0.3379,0.6,0.3407],[0.4141,0.3379,0.6,0.3398],[0.4141,0.337,0.599,0.3398],[0.4141,0.337,0.5985,0.3398],[0.4146,0.337,0.598,0.3389],[0.4146,0.337,0.598,0.3389],[0.4151,0.337,0.5974,0.3389],[0.4157,0.337,0.5969,0.3389],[0.4157,0.337,0.5969,0.3389],[0.4162,0.337,0.5964,0.3389],[0.4162,0.337,0.5959,0.3389],[0.4167,0.337,0.5954,0.3389],[0.4172,0.337,0.5954,0.3389],[0.4172,0.337,0.5948,0.3389],[0.4183,0.337,0.5948,0.3398],[0.4183,0.3379,0.5948,0.3407],[0.4184,0.3372,0.5942,0.3398],[0.4185,0.3365,0.5936,0.3389],[0.4186,0.3357,0.593,0.3379],[0.4187,0.335,0.5923,0.337],[0.4188,0.3342,0.5917,0.3361],[0.4188,0.3342,0.5907,0.3361],[0.4188,0.3342,0.5907,0.3361],[0.4188,0.3342,0.5896,0.3361],[0.4188,0.3342,0.5891,0.3361],[0.4188,0.3342,0.5886,0.3361],[0.4188,0.3342,0.5881,0.3361],[0.4188,0.3342,0.5875,0.3361],[0.4198,0.3342,0.587,0.3361],[0.4198,0.3342,0.587,0.3361],[0.4204,0.3352,0.5865,0.337],[0.4204,0.3352,0.586,0.337],[0.4204,0.3352,0.5855,0.337],[0.4204,0.3361,0.5844,0.337],[0.4204,0.3361,0.5844,0.3379],[0.4204,0.337,0.5834,0.3379],[0.4209,0.337,0.5829,0.3379],[0.4209,0.337,0.5829,0.3379],[0.4209,0.3379,0.5818,0.3389],[0.4209,0.3379,0.5813,0.3389],[0.4214,0.3389,0.5808,0.3398],[0.4214,0.3389,0.5802,0.3398],[0.4214,0.3398,0.5797,0.3407],[0.4214,0.3407,0.5787,0.3416],[0.4214,0.3407,0.5782,0.3416],[0.4214,0.3416,0.5771,0.3426],[0.4214,0.3426,0.5771,0.3426],[0.4214,0.3444,0.5756,0.3444],[0.4214,0.3453,0.575,0.3463],[0.4214,0.3463,0.5745,0.3463],[0.4214,0.3481,0.574,0.349],[0.4219,0.349,0.5735,0.35],[0.4224,0.3518,0.573,0.3527],[0.423,0.3537,0.573,0.3546],[0.4235,0.3555,0.573,0.3565],[0.4245,0.3583,0.573,0.3592],[0.425,0.3592,0.573,0.3602],[0.4256,0.362,0.5724,0.3629],[0.4261,0.3639,0.5724,0.3648],[0.4271,0.3676,0.5719,0.3685],[0.4276,0.3713,0.5719,0.3722],[0.4276,0.3722,0.5714,0.3731],[0.4282,0.3777,0.5709,0.3787],[0.4282,0.3796,0.5703,0.3805],[0.4287,0.3852,0.5693,0.3861],[0.4287,0.3879,0.5693,0.3889],[0.4287,0.3926,0.5688,0.3926],[0.4292,0.3972,0.5677,0.399],[0.4292,0.3981,0.5677,0.4027],[0.4297,0.4009,0.5667,0.4027],[0.4292,0.4018,0.5662,0.4018],[0.4292,0.4037,0.5651,0.4037],[0.4292,0.4046,0.5646,0.4046]];
    const EYES_DT = 2 / 24, BLINKS = [[4.42, 4.8], [11.17, 11.55]];
    const POSTER_EYES = EYES[0];             // la foto ferma è il primo fotogramma del video
    const T_IN = 1.0, T_OUT = 5.85;          // tratto del volo usato: dal tuffo nella pupilla all'ultimo vicolo
    const ZOOM = 9;
    const copy = $$('.hero-title, .hero-sub, .hero-claim, .hero-scroll');
    // da frazioni del fotogramma a pixel a schermo (object-fit: cover, object-position 50% 40%, 16:9)
    const toScreen = (fx, fy) => {
      const W = hero.clientWidth, H = hero.clientHeight, k = Math.max(W / 1920, H / 1080);
      return { x: (W - 1920 * k) * .5 + fx * 1920 * k, y: (H - 1080 * k) * .4 + fy * 1080 * k, W, H };
    };
    let eyes = POSTER_EYES, frozen = false;
    const playing = () => video && video.isConnected && video.classList.contains('is-playing');
    const st = { zoom: 1, iris: 0, eye: 'L' };
    const point = () => (st.eye === 'L' ? toScreen(eyes[0], eyes[1]) : toScreen(eyes[2], eyes[3]));
    const paint = () => {
      const e = point();
      // mentre ingrandisce, la pupilla scivola verso il centro dello schermo (su mobile l'occhio è vicino al bordo)
      const m = (st.zoom - 1) / (ZOOM - 1), dx = (e.W / 2 - e.x) * m, dy = (e.H * .45 - e.y) * m;
      const cx = e.x + dx, cy = e.y + dy;
      // si ingrandisce l'immagine che si sta vedendo (il video del ritratto, o la foto se il video non parte)
      for (const el of [poster, video]) {
        if (!el || !el.isConnected) continue;
        el.style.transformOrigin = `${e.x.toFixed(1)}px ${e.y.toFixed(1)}px`;
        el.style.transform = st.zoom > 1.0001 ? `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${st.zoom})` : '';
      }
      const far = Math.hypot(Math.max(cx, e.W - cx), Math.max(cy, e.H - cy));
      dive.style.clipPath = `circle(${(st.iris * far).toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
      dive.style.visibility = st.iris > 0.001 ? 'visible' : 'hidden';
    };
    // all'inizio dello scroll il ritratto si ferma sul fotogramma che si sta guardando
    const freeze = () => {
      if (frozen) return;
      frozen = true;
      if (!playing()) { eyes = POSTER_EYES; return; }
      video.pause();
      let t = video.currentTime;
      const blink = BLINKS.find(([a, b]) => t > a && t < b);
      if (blink) t = blink[1];                                // mai dentro un battito di ciglia
      // si ferma su un campione esatto della tabella: il fotogramma a schermo e le pupille coincidono
      const k = Math.min(Math.round(t / EYES_DT), EYES.length - 1);
      video.currentTime = k * EYES_DT + 0.5 / 24;
      eyes = EYES[k];
      paint();                                                // ridisegna subito: lo scroll può essere già oltre l'inizio dello zoom
    };
    const unfreeze = () => {
      if (!frozen) return;
      frozen = false;
      if (playing() && heroOn()) video.play().catch(() => {});
    };
    const heroOn = () => hero.getBoundingClientRect().bottom > 0;

    // il volo segue lo scroll: un solo seek per fotogramma
    let wantT = T_IN, queued = false;
    const seek = (t) => { wantT = t; if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; if (dive.readyState >= 1 && Math.abs(dive.currentTime - wantT) > 0.02) dive.currentTime = wantT; }); } };
    dive.addEventListener('loadedmetadata', () => { dive.currentTime = T_IN; }, { once: true });
    const vt = { t: T_IN };

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero, start: 'top top', end: () => '+=' + innerHeight * 4.2, pin: true, scrub: true,
        invalidateOnRefresh: true,
        onRefresh: paint,
        onUpdate: (s) => { if (s.progress > 0.002) freeze(); else unfreeze(); },
      },
    });
    // 1. le scritte se ne vanno
    tl.to(copy, { opacity: 0, y: -40, filter: 'blur(10px)', duration: .10, stagger: .015, ease: 'power2.in' }, 0)
    // 2. accelerazione dentro l'occhio sinistro del fotogramma fermo
      .to(st, { zoom: ZOOM, duration: .16, ease: 'power3.in', onUpdate: paint }, .06)
      .to(st, { iris: 1, duration: .08, ease: 'power2.in', onUpdate: paint }, .14)
      .fromTo(vt, { t: T_IN }, { t: T_IN + .5, duration: .08, onUpdate: () => seek(vt.t) }, .14)
    // 3. il volo su Napoli, guidato dallo scroll
      .to(vt, { t: T_OUT, duration: .58, onUpdate: () => seek(vt.t) }, .22)
    // 4. fuori dall'occhio destro: a schermo coperto il ritratto passa sul destro, l'iride si richiude sulla pupilla
      .call(() => { st.eye = tl.scrollTrigger.direction > 0 ? 'R' : 'L'; paint(); }, null, .80)
      .to(st, { iris: 0, duration: .09, ease: 'power2.out', onUpdate: paint }, .80)
      .to(st, { zoom: 1, duration: .14, ease: 'power3.out', onUpdate: paint }, .82)
      .to({}, { duration: .04 }, .96);
    addEventListener('resize', paint);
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

  /* ════════ Sette parole: la parola si allarga, la foto si scopre ════════ */
  $$('.pass').forEach((el, i) => {
    const w = $('.pass-w', el), img = $('.pass-fig img', el), fig = $('.pass-fig', el);
    const word = w.textContent.trim();
    w.setAttribute('aria-label', word);
    w.style.setProperty('--len', word.length);
    w.innerHTML = `<span aria-hidden="true" style="display:inline-block;white-space:nowrap">${[...word].map((c) => `<span class="ch" style="display:inline-block">${c}</span>`).join('')}</span>`;
    gsap.from($$('.ch', w), { yPercent: 90, opacity: 0, rotate: i % 2 ? -8 : 8, duration: 1.1, ease: 'expo.out', stagger: .03, scrollTrigger: { trigger: el, start: 'top 82%', once: true } });
    gsap.fromTo(w, { fontVariationSettings: "'wdth' 62" }, { fontVariationSettings: "'wdth' 125", ease: 'none', scrollTrigger: { trigger: el, start: 'top 90%', end: 'center 40%', scrub: true } });
    // la foto si scopre dal lato opposto alla parola, come una sirena che si stacca dal muro
    const from = i % 2 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
    gsap.fromTo(fig, { clipPath: from }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: fig, start: 'top 80%', once: true } });
    gsap.fromTo(img, { scale: 1.18, yPercent: -6 }, { scale: 1, yPercent: 6, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.from('.thanks-list li', { y: 40, opacity: 0, duration: 1, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.thanks-list', start: 'top 85%', once: true } });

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

/* 138 · Wearable Frame Gallery
   Sezione fissata (pin). Al centro una cornice tratteggiata ferma; dietro scorre una fila di foto spostata di
   -indice × larghezza, con un indice continuo (3,42…) che insegue lo scroll con una molla.
   Per ogni foto o = indice - i (−1 entra, 0 centrata, +1 esce): l'immagine ruota di o × −10° e scala di 1 + |o| × 0,2,
   quindi arriva storta e un po' zoomata, al centro è dritta e riparte storta. Ai lati due strisce di miniature
   (già viste a sinistra, prossime a destra) scorrono dello stesso indice e sfumano con la distanza; entrano ed escono
   di mezzo schermo quando la sezione si aggancia e si sgancia. Tre foto hanno un comportamento proprio:
   un "video" su canvas che gira solo quando è al centro, una barra tipo chat che sostituisce la foto con la sua
   variante e un avviso che sale dal basso. */
(() => {
	gsap.registerPlugin(ScrollTrigger);
	const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;

	// smooth scroll: una sola istanza di Lenis sincronizzata col ticker di GSAP (su touch resta lo scroll nativo)
	if (!riduci) {
		const lenis = new Lenis({ lerp: 0.1 });
		lenis.on('scroll', ScrollTrigger.update);
		gsap.ticker.add((t) => lenis.raf(t * 1000));
		gsap.ticker.lagSmoothing(0);
	}

	const IMG = 'assets/img/';
	const FOTO = [
		{ src: 'coro.jpg', prodotto: true, cap: 'Coro, paralume a lamelle', alt: 'Lampada da tavolo arancione con paralume a lamelle' },
		{ src: 'quota.jpg', cap: 'In quota, a mezzogiorno', alt: 'Ritratto di una ragazza in un prato di montagna' },
		{ src: 'fungo.jpg', prodotto: true, speciale: 'chat', variante: 'fungo-noce.jpg', cap: 'Fungo, smalto arancio', capVar: 'Fungo, versione in noce', alt: 'Lampada a fungo in smalto arancione', altVar: 'Lampada a fungo con cappello scuro e base in terracotta' },
		{ src: 'ritratto.jpg', cap: 'Controluce in giardino', alt: 'Ritratto di una ragazza all’aperto' },
		{ speciale: 'clip', prodotto: true, thumb: 'clip-5.jpg', cap: 'Sei lampade, sei scatti', alt: 'Sequenza animata di lampade da tavolo' },
		{ src: 'pausa.jpg', cap: 'Luce piena, ombra corta', alt: 'Ritratto di una donna accovacciata su fondo ocra' },
		{ src: 'ambra.jpg', prodotto: true, speciale: 'avviso', cap: 'Ambra, due cupole di vetro', alt: 'Lampada con due cupole di vetro ambrato su stelo cromato' },
		{ src: 'ombrello.jpg', cap: 'Ombra portatile', alt: 'Ritratto di una donna sotto un ombrellino di carta' },
		{ src: 'dal-basso.jpg', cap: 'Visto dal basso', alt: 'Due ragazze fotografate dal basso contro il cielo' },
		{ src: 'arco.jpg', cap: 'Ultima luce', alt: 'Stanza rosa con un arco aperto su una collina' },
	];
	const N = FOTO.length;
	const CLIP = ['clip-1.jpg', 'clip-2.jpg', 'clip-3.jpg', 'clip-4.jpg', 'clip-5.jpg', 'clip-6.jpg'];
	const CLIP_ZOOM = [1, 0.82, 1.05, 1, 1, 1]; // ogni scatto ha la lampada a una scala diversa: la riporto simile

	const stage = document.querySelector('.gal__stage');
	const frame = document.querySelector('.frame');
	const win = document.querySelector('.frame__win');
	const track = document.querySelector('.frame__track');
	const dash = document.querySelector('.frame__dash rect');
	const stripPrev = document.querySelector('.strip--prev');
	const stripNext = document.querySelector('.strip--next');
	const trackPrev = stripPrev.querySelector('.strip__track');
	const trackNext = stripNext.querySelector('.strip__track');
	const countCur = document.querySelector('.count__cur');
	const countTot = document.querySelector('.count__tot');
	const capTxt = document.querySelector('.cap__txt');
	const barra = document.querySelector('.gal__scroll b');
	const pad = (n) => String(n).padStart(2, '0');
	const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
	const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

	countTot.textContent = '/ ' + pad(N);

	// ------------------------------------------------------------ costruzione delle celle e delle miniature
	const celle = FOTO.map((f, i) => {
		const cell = document.createElement('figure');
		cell.className = 'cell' + (f.prodotto ? ' cell--prodotto' : '');
		cell.style.margin = '0';
		const media = document.createElement('div');
		media.className = 'cell__media';
		if (f.speciale === 'clip') {
			cell.classList.add('clip');
			const cv = document.createElement('canvas');
			cv.setAttribute('role', 'img');
			cv.setAttribute('aria-label', f.alt);
			media.appendChild(cv);
		} else {
			const img = document.createElement('img');
			img.src = IMG + f.src;
			img.alt = f.alt;
			img.decoding = 'async';
			if (i > 2) img.loading = 'lazy';
			media.appendChild(img);
		}
		cell.appendChild(media);
		track.appendChild(cell);
		return { el: cell, media, dati: f };
	});

	const crea = (dest) => FOTO.map((f) => {
		const t = document.createElement('div');
		t.className = 'thumb' + (f.prodotto ? ' thumb--prodotto' : '');
		const img = document.createElement('img');
		img.src = IMG + (f.thumb || f.src);
		img.alt = '';
		img.loading = 'lazy';
		t.appendChild(img);
		dest.appendChild(t);
		return t;
	});
	const miniPrev = crea(trackPrev);
	const miniNext = crea(trackNext);

	// ------------------------------------------------------------ foto speciale: il "video" su canvas
	const clipCell = celle.find((c) => c.dati.speciale === 'clip');
	const clip = (() => {
		const cv = clipCell.media.querySelector('canvas');
		const ctx = cv.getContext('2d');
		const hud = document.createElement('div');
		hud.className = 'clip__hud';
		hud.innerHTML = '<span class="clip__rec"><i></i><span class="clip__stato">In pausa</span></span><span class="clip__tc">00:00</span>';
		const bar = document.createElement('div');
		bar.className = 'clip__bar';
		bar.innerHTML = CLIP.map(() => '<span><b></b></span>').join('');
		clipCell.media.append(hud, bar);
		const stato = hud.querySelector('.clip__stato');
		const tc = hud.querySelector('.clip__tc');
		const segmenti = [...bar.querySelectorAll('b')];
		const frames = CLIP.map((s) => { const im = new Image(); im.src = IMG + s; im.onload = () => disegna(); return im; });
		const DUR = 0.62; // secondi per scatto
		let t = 0, inPlay = false, w = 0, h = 0;

		function misura() {
			const dpr = Math.min(devicePixelRatio || 1, 2);
			w = clipCell.el.clientWidth; h = clipCell.el.clientHeight;
			cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			disegna();
		}
		function disegna() {
			if (!w) return;
			const k = Math.floor(t / DUR) % frames.length;
			const f = (t % DUR) / DUR;
			const im = frames[k];
			ctx.fillStyle = '#e9ebe0';
			ctx.fillRect(0, 0, w, h);
			if (im.complete && im.naturalWidth) {
				// cover + piccola carrellata in avanti dentro ogni scatto
				const s = (w * 1.5) / im.naturalWidth * CLIP_ZOOM[k] * (1 + f * 0.035);
				const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
				ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2 + h * 0.02, dw, dh);
			}
			// vignetta morbida e grana leggera: sembra una ripresa, non una foto
			const g = ctx.createRadialGradient(w / 2, h * 0.48, h * 0.2, w / 2, h / 2, h * 0.75);
			g.addColorStop(0, 'rgba(255,250,235,0)');
			g.addColorStop(1, 'rgba(60,50,30,0.16)');
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, w, h);
			if (inPlay) {
				ctx.fillStyle = 'rgba(40,30,20,0.035)';
				for (let n = 0; n < 60; n++) ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
			}
			segmenti.forEach((b, j) => { b.style.transform = 'scaleX(' + (j < k ? 1 : j === k ? f : 0) + ')'; });
			tc.textContent = '00:0' + Math.floor(t % (DUR * frames.length));
		}
		function tick(dt, attivo) {
			if (attivo !== inPlay) {
				inPlay = attivo;
				clipCell.el.classList.toggle('is-playing', attivo);
				stato.textContent = attivo ? 'In riproduzione' : 'In pausa';
			}
			if (!inPlay || riduci) return;
			t += dt;
			disegna();
		}
		return { misura, tick };
	})();

	// ------------------------------------------------------------ foto speciale: barra tipo chat con variante
	const chatCell = celle.find((c) => c.dati.speciale === 'chat');
	const chat = (() => {
		const f = chatCell.dati;
		const varImg = document.createElement('img');
		varImg.className = 'var';
		varImg.src = IMG + f.variante;
		varImg.alt = f.altVar;
		chatCell.media.appendChild(varImg);
		const form = document.createElement('div');
		form.className = 'chat';
		form.innerHTML = '<span class="chat__txt">Mostrala in noce scuro</span><button class="chat__btn" type="button">Invia</button>';
		chatCell.media.appendChild(form);
		const txt = form.querySelector('.chat__txt');
		const btn = form.querySelector('.chat__btn');
		let esaudita = false;
		btn.addEventListener('click', () => {
			esaudita = !esaudita;
			// l'apertura parte dal pulsante: un cerchio che si allarga fino a coprire tutta la foto
			const r = chatCell.el.getBoundingClientRect(), b = btn.getBoundingClientRect();
			const at = ((b.left + b.width / 2 - r.left) / r.width * 100).toFixed(1) + '% ' + ((b.top + b.height / 2 - r.top) / r.height * 100).toFixed(1) + '%';
			gsap.killTweensOf(varImg);
			gsap.fromTo(varImg,
				{ clipPath: 'circle(' + (esaudita ? 0 : 150) + '% at ' + at + ')' },
				{ clipPath: 'circle(' + (esaudita ? 150 : 0) + '% at ' + at + ')', duration: riduci ? 0.01 : 1.1, ease: 'power3.inOut' });
			if (!riduci) gsap.fromTo(varImg, { scale: esaudita ? 1.12 : 1 }, { scale: 1, duration: 1.3, ease: 'expo.out' });
			gsap.timeline()
				.to(txt, { yPercent: -120, opacity: 0, duration: 0.22, ease: 'power2.in' })
				.add(() => {
					txt.textContent = esaudita ? 'Ecco la versione in noce.' : 'Mostrala in noce scuro';
					btn.textContent = esaudita ? 'Indietro' : 'Invia';
				})
				.fromTo(txt, { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
			if (corrente === celle.indexOf(chatCell)) cambiaDidascalia(corrente, 1, true);
		});
		return { btn, didascalia: () => (esaudita ? f.capVar : f.cap) };
	})();

	// ------------------------------------------------------------ foto speciale: avviso che sale dal basso
	const avvisoCell = celle.find((c) => c.dati.speciale === 'avviso');
	const avviso = (() => {
		const el = document.createElement('div');
		el.className = 'toast';
		el.innerHTML = '<i></i><p><b>Vetro soffiato a mano</b><span>Ogni cupola ha piccole bolle: sono volute.</span></p>';
		avvisoCell.media.appendChild(el);
		let su = false;
		return (attivo) => {
			if (attivo === su) return;
			su = attivo;
			gsap.killTweensOf(el);
			if (su) gsap.to(el, { y: 0, yPercent: 0, duration: riduci ? 0.01 : 1.1, ease: 'expo.out', delay: riduci ? 0 : 0.15 });
			else gsap.to(el, { yPercent: 140, duration: riduci ? 0.01 : 0.4, ease: 'power2.in' });
		};
	})();
	gsap.set('.toast', { yPercent: 140, y: 0 });

	// ------------------------------------------------------------ geometria
	let G = {};
	function misura() {
		const W = win.clientWidth, H = win.clientHeight;
		const SW = stage.clientWidth;
		const mobile = SW <= 700;
		celle.forEach((c, i) => { c.el.style.left = i * W + 'px'; c.el.style.width = W + 'px'; });
		dash.setAttribute('x', 0.6); dash.setAttribute('y', 0.6);
		dash.setAttribute('width', frame.clientWidth - 1.2); dash.setAttribute('height', frame.clientHeight - 1.2);
		dash.setAttribute('rx', 6);
		const fw = frame.clientWidth, fh = frame.clientHeight;
		const th = mobile ? 50 : Math.round(clamp(fh * 0.17, 64, 108));
		const tw = Math.round(th * 0.75);
		const gap = mobile ? 8 : Math.round(tw * 0.2);
		[...miniPrev, ...miniNext].forEach((t, i) => {
			t.style.width = tw + 'px'; t.style.height = th + 'px';
			t.style.left = (i % N) * (tw + gap) + 'px';
		});
		// a desktop le strisce stanno a metà altezza della cornice, su mobile una sola striscia sotto
		trackPrev.style.top = trackNext.style.top = (mobile ? fh / 2 + 16 : -th / 2) + 'px';
		stripPrev.style.display = mobile ? 'none' : '';
		G = { W, H, SW, mobile, tw, th, passo: tw + gap, sx: SW / 2 - fw / 2 - Math.max(28, tw * 0.5), dx: SW / 2 + fw / 2 + Math.max(28, tw * 0.5) };
		clip.misura();
		render(true);
	}

	// ------------------------------------------------------------ indice continuo con molla
	let obiettivo = 0, idx = 0, vel = 0, corrente = -1, progresso = 0;
	// sosta morbida su ogni foto: la curva rallenta vicino agli interi senza mai fermarsi a scatti
	const sosta = (x) => { const n = Math.floor(x), f = x - n; return n + f - Math.sin(f * Math.PI * 2) / (Math.PI * 2) * 0.92; };

	function render(forza) {
		if (!G.W) return;
		track.style.transform = 'translate3d(' + (-idx * G.W).toFixed(2) + 'px,0,0)';
		celle.forEach((c, i) => {
			const d = idx - i;
			const vis = Math.abs(d) < 0.995; // a distanza 1 la foto vicina è tutta coperta: nascosta, niente bordi spuri
			if (c.vis !== vis || forza) { c.el.style.visibility = vis ? 'visible' : 'hidden'; c.vis = vis; }
			if (!vis) return;
			const o = clamp(d, -1, 1);
			c.el.style.zIndex = String(100 - Math.round(Math.abs(d) * 50));
			const rot = riduci ? 0 : o * -10;
			const sc = riduci ? 1 : 1 + Math.abs(o) * 0.2;
			c.media.style.transform = 'rotate(' + rot.toFixed(3) + 'deg) scale(' + sc.toFixed(4) + ')';
		});
		// miniature: stesso indice, passo diverso; la più vicina sta a ridosso della cornice
		if (G.mobile) {
			trackNext.style.transform = 'translate3d(' + (G.SW / 2 - G.tw / 2 - idx * G.passo).toFixed(2) + 'px,0,0)';
			miniNext.forEach((t, i) => {
				const d = Math.abs(i - idx);
				t.style.opacity = (clamp(1 - d / 3.6, 0, 1) * (0.45 + 0.55 * (1 - smooth(0, 0.6, d)))).toFixed(3);
				t.style.transform = 'scale(' + (1 + 0.14 * (1 - smooth(0, 0.8, d))).toFixed(3) + ')';
			});
		} else {
			trackPrev.style.transform = 'translate3d(' + (G.sx - G.tw - (idx - 1) * G.passo).toFixed(2) + 'px,0,0)';
			trackNext.style.transform = 'translate3d(' + (G.dx - (idx + 1) * G.passo).toFixed(2) + 'px,0,0)';
			miniPrev.forEach((t, i) => {
				const d = idx - i; // già viste: d > 0
				t.style.opacity = (smooth(0.25, 0.95, d) * clamp(1 - (d - 1) / 5, 0, 1)).toFixed(3);
			});
			miniNext.forEach((t, i) => {
				const d = i - idx; // prossime: d > 0
				t.style.opacity = (smooth(0.25, 0.95, d) * clamp(1 - (d - 1) / 5, 0, 1)).toFixed(3);
			});
		}
		const k = clamp(Math.round(idx), 0, N - 1);
		if (k !== corrente) {
			const dir = k > corrente ? 1 : -1;
			const prima = corrente < 0;
			corrente = k;
			cambiaDidascalia(k, dir, prima);
		}
	}

	let tlDid = null;
	function cambiaDidascalia(k, dir, subito) {
		const testo = celle[k] === chatCell ? chat.didascalia() : FOTO[k].cap;
		if (tlDid) tlDid.kill();
		if (subito || riduci) {
			countCur.textContent = pad(k + 1); capTxt.textContent = testo;
			gsap.set([countCur, capTxt], { yPercent: 0, opacity: 1 });
			return;
		}
		tlDid = gsap.timeline()
			.to([countCur, capTxt], { yPercent: -105 * dir, opacity: 0, duration: 0.2, ease: 'power2.in', stagger: 0.04 })
			.add(() => { countCur.textContent = pad(k + 1); capTxt.textContent = testo; })
			.fromTo([countCur, capTxt], { yPercent: 105 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out', stagger: 0.05 });
	}

	// molla di secondo ordine (leggera sovraelongazione) che insegue l'indice voluto dallo scroll
	const OM = Math.PI * 2 * 1.5, ZETA = 0.78;
	gsap.ticker.add((time, deltaMs) => {
		const dt = Math.min(deltaMs / 1000, 1 / 20);
		if (riduci) idx = obiettivo;
		else {
			const passi = 3, h = dt / passi;
			for (let s = 0; s < passi; s++) {
				const a = OM * OM * (obiettivo - idx) - 2 * ZETA * OM * vel;
				vel += a * h;
				idx += vel * h;
			}
		}
		if (Math.abs(obiettivo - idx) > 1e-4 || Math.abs(vel) > 1e-4) render(false);
		const dc = Math.abs(idx - celle.indexOf(clipCell));
		clip.tick(dt, dc < 0.3);
		avviso(Math.abs(idx - celle.indexOf(avvisoCell)) < 0.3);
		// il pulsante si raggiunge da tastiera solo quando la sua foto è al centro
		chat.btn.tabIndex = Math.abs(idx - celle.indexOf(chatCell)) < 0.5 ? 0 : -1;
		barra.style.transform = 'scaleX(' + progresso.toFixed(4) + ')';
	});

	// ------------------------------------------------------------ strisce che entrano ed escono di mezzo schermo
	let dentro = null;
	function strisce(entra, verso) {
		if (dentro === entra) return;
		dentro = entra;
		const lato = (segno) => ({ x: (segno * innerWidth) / 2, autoAlpha: 0 });
		const dur = riduci ? 0.01 : 1.05;
		const ordine = verso > 0 ? [stripPrev, stripNext] : [stripNext, stripPrev];
		gsap.killTweensOf([stripPrev, stripNext]);
		ordine.forEach((el, n) => {
			const segno = el === stripPrev ? -1 : 1;
			if (entra) gsap.fromTo(el, lato(segno), { x: 0, autoAlpha: 1, duration: dur, delay: n * 0.14, ease: 'power3.inOut' });
			else gsap.to(el, { ...lato(segno), duration: dur * 0.85, delay: n * 0.1, ease: 'power3.inOut' });
		});
	}
	gsap.set(stripPrev, { x: -innerWidth / 2, autoAlpha: 0 });
	gsap.set(stripNext, { x: innerWidth / 2, autoAlpha: 0 });

	const stPin = ScrollTrigger.create({
		trigger: '.gal',
		start: 'top top',
		end: () => '+=' + Math.round(innerHeight * (0.72 * (N - 1) + 0.6)),
		pin: true,
		anticipatePin: 1,
		invalidateOnRefresh: true,
		onUpdate: (self) => {
			progresso = self.progress;
			const p = clamp((self.progress - 0.04) / 0.9, 0, 1);
			obiettivo = sosta(p * (N - 1));
		},
	});
	// le strisce si vedono già mentre la sezione arriva: entrano un attimo prima dell'aggancio
	ScrollTrigger.create({
		trigger: stPin.pin.parentNode, // il pin-spacer: alto quanto tutta la corsa fissata
		start: 'top 35%',
		end: 'bottom 65%',
		onToggle: (self) => strisce(self.isActive, self.direction),
	});

	misura();
	ScrollTrigger.addEventListener('refresh', misura);
	addEventListener('resize', () => misura());

	// entrata leggera dell'introduzione
	if (!riduci) gsap.from('.intro > *', { y: 26, opacity: 0, duration: 1.1, stagger: 0.1, ease: 'power3.out' });
})();

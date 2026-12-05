/* 136 · Stamp Press Headline
   Un timbro di gomma (SVG) scende sul foglio: carica, colpo, schiacciamento della gomma, piccolo affondo
   del foglio, risalita. A ogni colpo nasce un'impronta HTML (lo stesso modello del timbro) filtrata da un
   filtro SVG nuovo: feTurbulence con seme casuale per bordi irregolari e zone secche, più una maschera
   di pressione con angolo casuale. Partenza automatica quando il foglio entra nello schermo. */
(() => {
	gsap.registerPlugin(ScrollTrigger);
	const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const fine = matchMedia('(pointer: fine)').matches;

	const lenis = new Lenis({ lerp: 0.1 });
	lenis.on('scroll', ScrollTrigger.update);
	gsap.ticker.add((t) => lenis.raf(t * 1000));
	gsap.ticker.lagSmoothing(0);

	const desk = document.querySelector('.desk');
	const sheet = document.querySelector('.sheet');
	const title = document.querySelector('.sheet__title');
	const inkLayer = document.querySelector('.sheet__ink');
	const stamp = document.querySelector('.stamp');
	const body = stamp.querySelector('.stamp__body');
	const shadow = stamp.querySelector('.stamp__shadow');
	const tpl = document.querySelector('#seal-tpl');
	const defs = document.querySelector('.filtri defs');
	const NS = 'http://www.w3.org/2000/svg';

	// data di oggi sul timbro
	const oggi = new Date();
	const data = [oggi.getDate(), oggi.getMonth() + 1, oggi.getFullYear()].map((n) => String(n).padStart(2, '0')).join(' · ');

	// ------------------------------------------------------------ misure
	let G = {};
	function misura() {
		const sealW = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--seal-w')) || 300;
		const sw = sealW * 340 / 288;
		const sh = sw * 300 / 340;
		const d = desk.getBoundingClientRect();
		const s = sheet.getBoundingClientRect();
		const mobile = innerWidth <= 760;
		G = {
			sealW, sealH: sealW * 124 / 300, sw, sh,
			lift: sh * 0.32,
			sheet: { x: s.left - d.left, y: s.top - d.top, w: s.width, h: s.height },
			// posizione di riposo (centro della gomma, coordinate del tavolo)
			rest: mobile
				? { x: s.right - d.left - sw * 0.45, y: s.bottom - d.top + sh * 0.64 }
				: { x: Math.min(s.right - d.left + sw * 0.05, d.width - sw * 0.56), y: s.bottom - d.top - sh * 0.1 },
		};
	}
	// porta il centro della gomma nel punto (x, y) del tavolo
	const posa = (x, y) => ({ x: x - G.sw / 2, y: y - G.sh * (274 / 300) });

	const SOLLEVATO = () => ({ body: { y: -G.lift, scale: 1.05 }, shadow: { x: G.sw * 0.05, y: G.sh * 0.08, scaleX: 1.1, scaleY: 1.45, opacity: 0.16 } });
	const PREMUTO = { body: { y: 0, scale: 1 }, shadow: { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 0.6 } };

	// ------------------------------------------------------------ inchiostro: filtro nuovo per ogni colpo
	let nF = 0;
	function nuovoFiltro() {
		const id = 'ink-' + (nF++);
		const r = (a, b) => a + Math.random() * (b - a);
		const s = () => Math.floor(Math.random() * 9999);
		const secco = r(1.6, 2.7);               // soglia: più alta = più zone secche
		const f = document.createElementNS(NS, 'filter');
		f.setAttribute('id', id);
		f.setAttribute('x', '-6%'); f.setAttribute('y', '-10%');
		f.setAttribute('width', '112%'); f.setAttribute('height', '120%');
		f.setAttribute('color-interpolation-filters', 'sRGB');
		f.innerHTML = `
			<feTurbulence type="fractalNoise" baseFrequency="${r(0.03, 0.05).toFixed(3)}" numOctaves="2" seed="${s()}" result="warp"/>
			<feDisplacementMap in="SourceGraphic" in2="warp" scale="${r(3.5, 6.5).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="ruvido"/>
			<feTurbulence type="fractalNoise" baseFrequency="${r(0.012, 0.03).toFixed(3)} ${r(0.02, 0.05).toFixed(3)}" numOctaves="3" seed="${s()}" result="m0"/>
			<feColorMatrix in="m0" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="macchie"/>
			<feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="1" seed="${s()}" result="g0"/>
			<feColorMatrix in="g0" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="grana"/>
			<feComposite in="macchie" in2="grana" operator="arithmetic" k1="0" k2="1" k3="0.5" k4="-0.22" result="mix"/>
			<feColorMatrix in="mix" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  7 0 0 0 -${secco.toFixed(2)}" result="maschera"/>
			<feComposite in="ruvido" in2="maschera" operator="in"/>`;
		defs.appendChild(f);
		return id;
	}

	const impronte = [];
	function creaImpronta(x, y, rot) {
		// coordinate del tavolo → coordinate del foglio
		const sx = x - G.sheet.x, sy = y - G.sheet.y;
		const wrap = document.createElement('div');
		wrap.className = 'imprint';
		wrap.setAttribute('role', 'img');
		wrap.setAttribute('aria-label', 'Timbro: approvato');
		const seal = tpl.content.firstElementChild.cloneNode(true);
		seal.querySelector('.seal__date').textContent = data;
		const id = nuovoFiltro();
		seal.style.filter = `url(#${id})`;
		// pressione non uniforme: un lato carica meno inchiostro
		const ang = Math.round(Math.random() * 360);
		const debole = (0.35 + Math.random() * 0.3).toFixed(2);
		const m = `linear-gradient(${ang}deg, rgba(0,0,0,${debole}) 0%, #000 ${Math.round(40 + Math.random() * 25)}%)`;
		wrap.style.webkitMaskImage = m;
		wrap.style.maskImage = m;
		wrap.appendChild(seal);
		inkLayer.appendChild(wrap);
		gsap.set(wrap, { x: sx - G.sealW / 2, y: sy - G.sealH / 2, rotation: rot, transformOrigin: '50% 50%' });
		gsap.fromTo(wrap, { opacity: 0, scale: 1.015 }, { opacity: 0.9, scale: 1, duration: 0.09, ease: 'power2.out' });
		impronte.push({ wrap, id });
		// al massimo 7 impronte: la più vecchia sbiadisce
		if (impronte.length > 7) {
			const v = impronte.shift();
			gsap.to(v.wrap, { opacity: 0, duration: 0.6, onComplete: () => { v.wrap.remove(); document.getElementById(v.id)?.remove(); } });
		}
	}

	// ------------------------------------------------------------ colpo
	let occupato = false;
	let dentro = false;
	let inAttesa = null; // un click arrivato durante un colpo parte appena il timbro si rialza
	function premi(x, y, rot = gsap.utils.random(-9, 7)) {
		if (occupato) { inAttesa = [x, y, rot]; return; }
		occupato = true;
		const L = SOLLEVATO();
		const p = posa(x, y);
		const dist = Math.hypot(p.x - gsap.getProperty(stamp, 'x'), p.y - gsap.getProperty(stamp, 'y'));
		const k = riduci ? 0.3 : 1;
		const tl = gsap.timeline({
			onComplete() {
				occupato = false;
				if (inAttesa) { const a = inAttesa; inAttesa = null; return premi(...a); }
				if (!dentro) aRiposo();
			},
		});
		tl.to(stamp, { x: p.x, y: p.y, rotation: rot, duration: k * gsap.utils.clamp(0.3, 0.65, dist / 900), ease: 'power3.inOut' })
			.to(body, { y: -G.lift * 1.25, scale: 1.07, duration: 0.14 * k, ease: 'power1.out' })              // carica
			.to(body, { y: 0, scale: 1, duration: 0.15 * k, ease: 'power4.in' }, '>')                         // colpo
			.to(shadow, { ...PREMUTO.shadow, duration: 0.15 * k, ease: 'power4.in' }, '<')
			.addLabel('impatto')
			.call(() => creaImpronta(x, y, rot), null, 'impatto')
			.to(body, { scaleY: 0.9, scaleX: 1.035, duration: 0.06, ease: 'power2.out' }, 'impatto')          // la gomma si schiaccia
			.to(body, { scaleY: 1, scaleX: 1, duration: 0.4, ease: 'elastic.out(1, 0.4)' }, 'impatto+=0.08')
			.to(sheet, { y: 5, scale: 0.993, duration: 0.07, ease: 'power2.out' }, 'impatto')                  // affondo del foglio
			.to(sheet, { y: 0, scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.35)' }, 'impatto+=0.07')
			.to(body, { ...L.body, duration: 0.5 * k, ease: 'power3.out' }, 'impatto+=0.24')                   // risalita
			.to(shadow, { ...L.shadow, duration: 0.5 * k, ease: 'power3.out' }, '<');
	}

	function aRiposo(subito = false) {
		const p = posa(G.rest.x, G.rest.y);
		const L = SOLLEVATO();
		const d = subito ? 0 : 0.7;
		gsap.to(stamp, { x: p.x, y: p.y, rotation: -4, duration: d, ease: 'power3.inOut', overwrite: 'auto' });
		gsap.to(body, { ...L.body, duration: d, overwrite: 'auto' });
		gsap.to(shadow, { ...L.shadow, duration: d, overwrite: 'auto' });
	}

	// ------------------------------------------------------------ puntatore
	const coord = (e) => {
		const d = desk.getBoundingClientRect();
		return { x: e.clientX - d.left, y: e.clientY - d.top };
	};
	const limita = ({ x, y }) => ({
		x: gsap.utils.clamp(G.sheet.x + G.sealW * 0.56, G.sheet.x + G.sheet.w - G.sealW * 0.56, x),
		y: gsap.utils.clamp(G.sheet.y + G.sealH * 0.62, G.sheet.y + G.sheet.h - G.sealH * 0.62, y),
	});

	// con il mouse il timbro sollevato segue il puntatore sopra al foglio
	const segueX = gsap.quickTo(stamp, 'x', { duration: 0.35, ease: 'power3.out' });
	const segueY = gsap.quickTo(stamp, 'y', { duration: 0.35, ease: 'power3.out' });
	if (fine) {
		sheet.classList.add('has-stamp');
		sheet.addEventListener('pointerenter', () => { dentro = true; });
		sheet.addEventListener('pointerleave', () => { dentro = false; if (!occupato) aRiposo(); });
		sheet.addEventListener('pointermove', (e) => {
			if (occupato || e.pointerType !== 'mouse') return;
			const c = coord(e);
			const p = posa(c.x, c.y);
			segueX(p.x); segueY(p.y);
		});
	}
	sheet.addEventListener('click', (e) => {
		const c = limita(coord(e));
		premi(c.x, c.y);
	});

	// ------------------------------------------------------------ avvio
	misura();
	gsap.set(stamp, { ...posa(G.rest.x, G.rest.y), rotation: -4 });
	gsap.set(body, SOLLEVATO().body);
	gsap.set(shadow, SOLLEVATO().shadow);

	// primo colpo automatico sul titolo, quando il foglio entra nello schermo
	ScrollTrigger.create({
		trigger: sheet,
		start: 'top 62%',
		once: true,
		onEnter() {
			misura();
			const d = desk.getBoundingClientRect();
			const t = title.getBoundingClientRect();
			const x = t.left - d.left + Math.min(t.width * 0.66, G.sheet.w - G.sealW * 0.7);
			const y = t.top - d.top + t.height * 0.52;
			gsap.delayedCall(0.35, () => premi(...Object.values(limita({ x, y })), -7));
		},
	});

	let tR;
	addEventListener('resize', () => {
		clearTimeout(tR);
		tR = setTimeout(() => { misura(); if (!occupato) aRiposo(true); }, 120);
	});
	// le misure cambiano anche quando Lenis/ScrollTrigger ricalcolano
	ScrollTrigger.addEventListener('refresh', misura);
})();

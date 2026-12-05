// Catalogo della libreria effetti: filtri, griglia per fonte e visore con la demo dal vivo.
// I dati arrivano da _catalogo/effetti.js (generato da scripts/gsap-catalog.mjs).
(() => {
	const EFFETTI = window.EFFETTI || [];

	// Fonti in ordine di presentazione, con colore e riga di contesto
	const FONTI = [
		{ id: 'Morphing', nome: 'Morphing foto', colore: 'var(--f-mo)', riga: 'Foto che si trasformano nella gemella al passaggio del puntatore; su mobile quando passano al centro dello schermo.' },
		{ id: 'GSAP Vault', nome: 'GSAP Vault · gratuiti', colore: 'var(--f-gv)', riga: 'Effetti e componenti gratuiti di gsapvault.com, codice originale con licenza MIT (LICENSE.txt in ogni cartella).' },
		{ id: 'MWG', nome: 'Serie MWG', colore: 'var(--f-mwg)', riga: 'Esempi GSAP forniti dal committente: scroll, pin, testo, gallerie.' },
		{ id: 'Active Theory', nome: 'Active Theory', colore: 'var(--f-at)', riga: 'Ambienti WebGL, particelle, interazioni condivise.' },
		{ id: 'Immersive Garden', nome: 'Immersive Garden', colore: 'var(--f-ig)', riga: 'Materia, flowmap, velocità dello scroll, transizioni sobrie.' },
		{ id: 'Locomotive', nome: 'Locomotive', colore: 'var(--f-lo)', riga: 'Tipografia, smooth scroll, attributi data-scroll.' },
		{ id: 'Resn', nome: 'Resn', colore: 'var(--f-re)', riga: 'Interazioni insolite: tieni premuto, angoli, easter egg.' },
		{ id: 'Unseen Studio', nome: 'Unseen Studio', colore: 'var(--f-un)', riga: 'Stanze 3D, transizioni a render target, acqua, erba, nebbia.' },
		{ id: 'GSAP Vault rif', nome: 'GSAP Vault · riferimenti', colore: 'var(--f-gv)', riga: 'Effetti a pagamento di gsapvault.com: nome, descrizione e link alla demo ufficiale. Il codice non è in repo; prima quelli della loro homepage.' },
	];
	const ETICHETTE = {
		scroll: 'scroll', pin: 'pin', scrub: 'scrub', mouse: 'mouse', hover: 'hover', click: 'click', hold: 'tieni premuto',
		drag: 'drag', wheel: 'rotellina', touch: 'touch', loop: 'loop', resize: 'resize', audio: 'audio',
		gsap: 'GSAP', scrolltrigger: 'ScrollTrigger', lenis: 'Lenis', observer: 'Observer', 'three.js': 'three.js', shader: 'shader',
		canvas2d: 'Canvas 2D', svg: 'SVG', css: 'CSS', splittext: 'SplitText', flip: 'Flip', webaudio: 'Web Audio', inertia: 'Inertia', customease: 'CustomEase',
	};
	const ATT_FILTRI = ['scroll', 'pin', 'mouse', 'hover', 'click', 'hold', 'drag', 'wheel', 'loop'];
	const TEC_FILTRI = ['three.js', 'shader', 'canvas2d', 'svg', 'lenis'];
	// una demo può citare più fonti («A · B»): conta la prima
	const fonteDi = (e) => FONTI.find((f) => f.id === String(e.fonte).split(' · ')[0]) || FONTI.find((f) => f.id === 'MWG');
	const et = (k) => ETICHETTE[k] || k;

	const stato = { fonte: null, att: new Set(), tec: new Set(), touch: false, q: '' };
	let visibili = [];

	const $ = (s, r = document) => r.querySelector(s);
	const el = (tag, attr = {}, ...figli) => {
		const n = document.createElement(tag);
		for (const [k, v] of Object.entries(attr)) {
			if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
		}
		for (const f of figli) if (f != null) n.append(f);
		return n;
	};
	const ICONA_COPIA = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="8.5" height="8.5" rx="1.5"/><path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"/></svg>';

	async function copia(testo, bottone, etichettaOk = 'Copiato') {
		try { await navigator.clipboard.writeText(testo); }
		catch {
			const t = el('textarea', { style: 'position:fixed;opacity:0' }); t.value = testo; document.body.append(t); t.select();
			document.execCommand('copy'); t.remove();
		}
		bottone.classList.add('copiata');
		const lbl = bottone.querySelector('[data-lbl]');
		const prima = lbl ? lbl.textContent : null;
		if (lbl) lbl.textContent = etichettaOk;
		clearTimeout(bottone._t);
		bottone._t = setTimeout(() => { bottone.classList.remove('copiata'); if (lbl) lbl.textContent = prima; }, 1300);
	}

	// ---------- filtri ----------
	const DEMO = EFFETTI.filter((e) => !e.esterno);
	$('[data-conta="tutti"]').textContent = DEMO.length;
	$('[data-conta="rif"]').textContent = EFFETTI.length - DEMO.length;
	const navFonti = $('.fonti');
	const tab = (id, nome, n, colore, riga) => el('button', {
		class: 'fonte-tab', type: 'button', 'aria-pressed': 'false', 'data-fonte': id ?? '', title: riga || '',
		onclick: () => { stato.fonte = stato.fonte === id ? null : id; aggiorna(); },
	}, colore ? el('span', { class: 'punto', style: `--c:${colore}` }) : null, el('b', { text: nome }), el('small', { text: String(n) }));
	navFonti.append(tab(null, 'Tutti', EFFETTI.length));
	for (const f of FONTI) {
		const n = EFFETTI.filter((e) => fonteDi(e).id === f.id).length;
		if (n) navFonti.append(tab(f.id, f.nome, n, f.colore, f.riga));
	}
	const chip = (gruppo, k) => el('button', {
		class: 'chip', type: 'button', 'aria-pressed': 'false', 'data-k': k,
		onclick: (ev) => { const s = stato[gruppo]; s.has(k) ? s.delete(k) : s.add(k); aggiorna(); },
	}, et(k));
	const attPresenti = ATT_FILTRI.filter((k) => EFFETTI.some((e) => e.attivazione?.includes(k)));
	const tecPresenti = TEC_FILTRI.filter((k) => EFFETTI.some((e) => e.tecnica?.includes(k)));
	$('[data-gruppo="attivazione"]').append(...attPresenti.map((k) => chip('att', k)));
	$('[data-gruppo="tecnica"]').append(...tecPresenti.map((k) => chip('tec', k)));
	$('#solo-touch').addEventListener('click', () => { stato.touch = !stato.touch; aggiorna(); });
	$('#cerca').addEventListener('input', (e) => { stato.q = e.target.value.trim().toLowerCase(); aggiorna(); });
	$('#azzera').addEventListener('click', () => {
		Object.assign(stato, { fonte: null, touch: false, q: '' }); stato.att.clear(); stato.tec.clear(); $('#cerca').value = ''; aggiorna();
	});

	const passa = (e) => {
		if (stato.fonte && fonteDi(e).id !== stato.fonte) return false;
		for (const a of stato.att) if (!e.attivazione?.includes(a)) return false;
		for (const t of stato.tec) if (!e.tecnica?.includes(t)) return false;
		if (stato.touch && e.mobile !== 'ok') return false;
		if (stato.q) {
			const pagliaio = [e.id, e.cartella, e.nome, e.titolo, e.descrizione, e.fonte, e.ref, ...(e.attivazione || []), ...(e.tecnica || []), ...(e.categorie || [])].join(' ').toLowerCase();
			if (!stato.q.split(/\s+/).every((p) => pagliaio.includes(p))) return false;
		}
		return true;
	};

	// ---------- griglia ----------
	const griglia = $('#griglia');
	// scheda di un effetto esterno (GSAP Vault a pagamento): apre la demo ufficiale in una nuova scheda
	function cardEsterna(e) {
		const f = fonteDi(e);
		const media = el('a', { class: 'card-media', href: e.url, target: '_blank', rel: 'noopener', 'aria-label': `Apri ${e.nome} su gsapvault.com (nuova scheda)` });
		media.append(el('img', { src: e.poster, alt: '', loading: 'lazy', decoding: 'async', width: '920', height: '575', referrerpolicy: 'no-referrer' }));
		media.append(el('span', { class: 'num', text: e.home ? 'in homepage' : 'GSAP Vault' }), el('span', { class: 'play', text: 'Demo su gsapvault.com ↗' }));
		const bLink = el('button', { class: 'cartella', type: 'button', title: 'Copia il link della demo', onclick: (ev) => copia(e.url, ev.currentTarget, 'Link copiato') });
		bLink.innerHTML = ICONA_COPIA;
		bLink.append(el('span', { 'data-lbl': '', text: e.slug }));
		const tag = el('div', { class: 'tag' },
			el('span', { text: (e.categorie || []).join(' · ') }),
			el('span', { class: 'pagamento', text: 'a pagamento' }),
		);
		return el('article', { class: 'card esterna' + (e.home ? ' in-home' : ''), 'data-cartella': e.cartella, style: `--c:${f.colore}` },
			media,
			el('div', { class: 'card-corpo' },
				el('h3', { text: e.titolo }),
				bLink,
				el('p', { class: 'titolo', text: `${e.nome}. ${e.descrizione}` }),
				tag,
			),
		);
	}

	function card(e) {
		if (e.esterno) return cardEsterna(e);
		const f = fonteDi(e);
		const media = el('button', { class: 'card-media', type: 'button', 'aria-label': `Apri la demo ${e.id} ${e.nome}`, onclick: () => apri(e.cartella) });
		if (e.poster) media.append(el('img', { src: e.poster, alt: '', loading: 'lazy', decoding: 'async', width: '1280', height: '800' }));
		else media.append(el('span', { class: 'vuoto', text: 'anteprima in arrivo' }));
		media.append(el('span', { class: 'num', text: e.id }), el('span', { class: 'play', text: 'Guarda la demo' }));
		const bCartella = el('button', { class: 'cartella', type: 'button', title: 'Copia il nome della cartella', onclick: (ev) => copia(e.cartella, ev.currentTarget) });
		bCartella.innerHTML = ICONA_COPIA;
		bCartella.append(el('span', { 'data-lbl': '', text: e.cartella }));
		const tag = el('div', { class: 'tag' },
			el('span', { text: (e.attivazione || []).map(et).join(' · ') }),
			el('span', { class: e.mobile === 'ok' ? 'touch' : 'adatta', text: e.mobile === 'ok' ? 'touch ok' : 'variante touch' }),
		);
		if ((e.tecnica || []).some((t) => t === 'three.js' || t === 'shader')) tag.append(el('span', { text: (e.tecnica.includes('shader') ? 'shader' : 'three.js') }));
		return el('article', { class: 'card', 'data-cartella': e.cartella, style: `--c:${f.colore}` },
			media,
			el('div', { class: 'card-corpo' },
				el('h3', { text: e.nome }),
				bCartella,
				el('p', { class: 'titolo', text: e.titolo || e.descrizione }),
				tag,
			),
		);
	}

	function aggiorna() {
		visibili = EFFETTI.filter(passa);
		griglia.replaceChildren();
		for (const f of FONTI) {
			const gruppo = visibili.filter((e) => fonteDi(e).id === f.id);
			if (!gruppo.length) continue;
			const tot = EFFETTI.filter((e) => fonteDi(e).id === f.id).length;
			griglia.append(el('section', { class: 'sezione', 'aria-labelledby': 's-' + f.id.replace(/\W/g, '') },
				el('div', { class: 'sezione-testa' },
					el('span', { class: 'punto', style: `--c:${f.colore}` }),
					el('h2', { id: 's-' + f.id.replace(/\W/g, ''), text: f.nome }),
					el('small', { text: gruppo.length === tot ? `${tot}` : `${gruppo.length} di ${tot}` }),
					el('p', { text: f.riga }),
				),
				el('div', { class: 'griglia' }, ...gruppo.map(card)),
			));
		}
		if (!visibili.length) griglia.append(el('p', { class: 'vuota', text: 'Nessun effetto con questi filtri.' }));
		// stato visivo dei controlli
		navFonti.querySelectorAll('.fonte-tab').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.fonte || null) === stato.fonte)));
		document.querySelectorAll('[data-gruppo="attivazione"] .chip').forEach((b) => b.setAttribute('aria-pressed', String(stato.att.has(b.dataset.k))));
		document.querySelectorAll('[data-gruppo="tecnica"] .chip').forEach((b) => b.setAttribute('aria-pressed', String(stato.tec.has(b.dataset.k))));
		$('#solo-touch').setAttribute('aria-pressed', String(stato.touch));
		const filtrato = stato.fonte || stato.att.size || stato.tec.size || stato.touch || stato.q;
		$('#esito').textContent = filtrato ? `${visibili.length} di ${EFFETTI.length}` : `${DEMO.length} effetti con demo + ${EFFETTI.length - DEMO.length} riferimenti`;
		$('#azzera').hidden = !filtrato;
	}

	// ---------- visore ----------
	const visore = $('#visore');
	const frame = $('#v-frame');
	const palco = $('#v-palco');
	let corrente = null;
	let vista = 'desktop';

	function apri(cartella, daHash = false) {
		const e = EFFETTI.find((x) => x.cartella === cartella);
		if (!e || e.esterno) return;
		corrente = e;
		const f = fonteDi(e);
		$('#v-num').textContent = e.id;
		$('#v-nome').textContent = e.nome;
		$('#v-cartella').textContent = e.cartella;
		$('.v-copia-stato').textContent = 'Copia';
		$('#v-fonte').replaceChildren(el('span', { class: 'punto', style: `--c:${f.colore}` }), document.createTextNode(
			e.fonte === 'MWG' ? 'Serie MWG'
				: e.fonte === 'GSAP Vault' ? `GSAP Vault · ${e.ref.replace(' gratuito', '')}` : `Ispirato a ${e.fonte}${e.ref ? ' · ' + e.ref : ''}`));
		if (e.url) $('#v-fonte').append(' · ', el('a', { href: e.url, target: '_blank', rel: 'noopener', text: 'originale ↗' }));
		$('#v-titolo').textContent = e.titolo || '';
		$('#v-desc').textContent = e.descrizione && e.descrizione !== e.titolo ? e.descrizione : '';
		$('#v-att').textContent = (e.attivazione || []).map(et).join(', ') || '—';
		$('#v-tec').textContent = (e.tecnica || []).map(et).join(', ') || '—';
		$('#v-mob').textContent = (e.mobile === 'ok' ? 'Funziona col touch' : 'Serve una variante touch') + (e.note_mobile ? `. ${e.note_mobile}` : '');
		$('#v-apri').href = e.cartella + '/';
		frame.src = e.cartella + '/';
		if (!visore.open) visore.showModal();
		if (!daHash) history.replaceState(null, '', '#' + e.cartella);
	}
	function chiudi() {
		if (visore.open) visore.close();
	}
	visore.addEventListener('close', () => {
		frame.src = 'about:blank';
		history.replaceState(null, '', location.pathname + location.search);
		document.querySelector(`[data-cartella="${corrente?.cartella}"] .card-media`)?.focus({ preventScroll: true });
	});
	const passo = (d) => {
		const lista = (visibili.length ? visibili : EFFETTI).filter((x) => !x.esterno);
		const i = lista.findIndex((x) => x.cartella === corrente?.cartella);
		const n = lista[(i + d + lista.length) % lista.length];
		if (n) apri(n.cartella);
	};
	$('#v-chiudi').addEventListener('click', chiudi);
	$('#v-prec').addEventListener('click', () => passo(-1));
	$('#v-succ').addEventListener('click', () => passo(1));
	$('#v-copia').addEventListener('click', async (ev) => {
		await copia(corrente.cartella, ev.currentTarget);
		$('.v-copia-stato').textContent = 'Copiato';
		setTimeout(() => { $('.v-copia-stato').textContent = 'Copia'; }, 1300);
	});
	document.querySelectorAll('[data-vista]').forEach((b) => b.addEventListener('click', () => {
		vista = b.dataset.vista;
		palco.classList.toggle('mobile', vista === 'mobile');
		document.querySelectorAll('[data-vista]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
	}));
	visore.addEventListener('keydown', (e) => {
		if (e.key === 'ArrowRight') { e.preventDefault(); passo(1); }
		if (e.key === 'ArrowLeft') { e.preventDefault(); passo(-1); }
	});

	aggiorna();
	// link diretto: index.html#051_cursor_tubes
	const daHash = () => { const h = decodeURIComponent(location.hash.slice(1)); if (h) apri(h, true); };
	window.addEventListener('hashchange', daHash);
	daHash();
})();

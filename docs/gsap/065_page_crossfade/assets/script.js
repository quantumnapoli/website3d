// 065 · Page Crossfade
// Mini SPA a tre pagine: il click su un link non ricarica il documento, la nuova pagina entra
// sopra la vecchia con una dissolvenza incrociata di 0,7 s (più una leggera traslazione e scala).
// L'indirizzo cambia con history.pushState e il tasto Indietro rifà la stessa transizione.

(() => {
	const stage = document.querySelector('.stage');
	const links = [...document.querySelectorAll('.nav a')];
	const PAGES = ['home', 'lavori', 'studio'];
	const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const D = reduce ? 0.01 : 0.7;

	let current = null;
	let currentName = '';
	let tl = null;

	const pageFromUrl = () => {
		const p = new URLSearchParams(location.search).get('p');
		return PAGES.includes(p) ? p : 'home';
	};

	function render(name) {
		const tpl = document.getElementById(`tpl-${name}`);
		return tpl.content.firstElementChild.cloneNode(true);
	}

	function setActive(name) {
		links.forEach((a) => {
			if (a.dataset.page === name) a.setAttribute('aria-current', 'page');
			else a.removeAttribute('aria-current');
		});
		document.title = `065 · Page Crossfade · ${name}`;
	}

	function go(name, push) {
		if (name === currentName) return;
		// una transizione in corso viene chiusa subito
		if (tl) tl.progress(1);
		if (push) history.pushState({ p: name }, '', `?p=${name}`);
		setActive(name);
		currentName = name;

		const next = render(name);
		if (!current) {
			stage.appendChild(next);
			current = next;
			return;
		}

		// la vecchia pagina resta ferma dov'era (fixed alla stessa altezza), poi si torna in cima
		const old = current;
		old.style.top = `${-window.scrollY}px`;
		old.classList.add('is-leaving');
		window.scrollTo(0, 0);

		next.classList.add('is-entering');
		stage.appendChild(next);
		current = next;

		tl = gsap.timeline({
			defaults: { duration: D, ease: 'power2.inOut' },
			onComplete: () => {
				old.remove();
				next.classList.remove('is-entering');
				gsap.set(next, { clearProps: 'all' });
				tl = null;
			},
		});
		tl.fromTo(next, { opacity: 0, y: 28, scale: 1.015 }, { opacity: 1, y: 0, scale: 1 }, 0);
		tl.to(old, { opacity: 0, scale: 0.985, duration: D * 1.1 }, 0);
		// il contenuto della nuova pagina arriva con un piccolo ritardo
		tl.from(next.querySelectorAll('.kicker, h1, .lead, img'), { y: 24, opacity: 0, stagger: 0.06, duration: D, ease: 'power3.out' }, D * 0.25);
	}

	links.forEach((a) => {
		a.addEventListener('click', (e) => {
			e.preventDefault();
			go(a.dataset.page, true);
		});
	});
	window.addEventListener('popstate', () => go(pageFromUrl(), false));

	const first = pageFromUrl();
	history.replaceState({ p: first }, '', `?p=${first}`);
	go(first, false);
})();

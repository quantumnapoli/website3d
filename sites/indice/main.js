// Indice: costruisce schede, raccolte e muro di anteprime da data.js; ricerca e filtro per collezione.
(() => {
  const { hubs, groups } = window.INDICE;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const host = (url) => new URL(url).host;
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const esc = (s = '') => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const local = (s) => s.img && s.img.startsWith('media/');

  const all = groups.flatMap((g) => g.sites);
  $('[data-total]').textContent = all.length;
  $('[data-groups]').textContent = groups.length;

  // copertina: immagine (o, se manca o non si carica, un poster tipografico con le iniziali)
  const initials = (name) => name.replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('');
  const media = (s, eager = false) => `
    <span class="media${local(s) ? '' : ' media--shot'}">
      <span class="media__poster" aria-hidden="true">${esc(initials(s.name))}</span>
      ${s.img ? `<img src="${esc(s.img)}" alt="" loading="${eager ? 'eager' : 'lazy'}" decoding="async" onerror="this.remove()">` : ''}
      ${s.video ? `<video muted loop playsinline preload="none" data-src="${esc(s.video)}"></video>` : ''}
    </span>`;

  // muro di anteprime nell'intestazione: solo immagini della repo, sempre disponibili
  const wallImgs = all.filter(local).map((s) => s.img);
  const cols = 3;
  $('#wall').innerHTML = Array.from({ length: cols }, (_, c) => {
    const list = wallImgs.filter((_, i) => i % cols === c);
    const strip = list.concat(list).map((src) => `<img src="${src}" alt="" decoding="async">`).join('');
    return `<div class="wall__col" style="--d:${36 + c * 8}s;--dir:${c % 2 ? 'reverse' : 'normal'}">${strip}</div>`;
  }).join('');

  // raccolte; la Food Experience Lab non ha screenshot: mosaico di tre siti food
  const foodImgs = groups.find((g) => g.id === 'food')?.sites.filter(local).map((s) => s.img) || [];
  $('#hubs').innerHTML = hubs.map((h) => `
    <li><a class="hub" href="${esc(h.url)}" target="_blank" rel="noopener">
      ${h.img ? media(h) : `<span class="media media--mosaic">${foodImgs.slice(0, 3).map((src) => `<img src="${src}" alt="" loading="lazy">`).join('')}</span>`}
      <span class="hub__text">
        <span class="hub__name">${esc(h.name)}</span>
        <span class="hub__host">${host(h.url)}</span>
      </span>
      <span class="go" aria-hidden="true">↗</span>
    </a></li>`).join('');

  // filtri
  const chips = $('#chips');
  chips.innerHTML = [`<button type="button" class="chip" data-f="all" aria-pressed="true">Tutti <i>${all.length}</i></button>`]
    .concat(groups.map((g) => `<button type="button" class="chip" data-f="${g.id}" aria-pressed="false">${esc(g.short || g.title)} <i>${g.sites.length}</i></button>`))
    .join('');

  // gruppi di schede
  let n = 0;
  $('#groups').innerHTML = groups.map((g) => `
    <section class="group" data-group="${g.id}" aria-labelledby="g-${g.id}">
      <div class="group__head">
        <h2 id="g-${g.id}">${esc(g.title)}</h2>
        <p>${esc(g.lead)}</p>
        <span class="group__count">${g.sites.length}</span>
      </div>
      <ul class="cards">
        ${g.sites.map((s) => {
          n += 1;
          const key = norm(`${s.name} ${s.meta} ${host(s.url)} ${g.title}`);
          const dot = s.color ? ` style="--dot:${s.color}"` : '';
          return `<li class="card" data-key="${esc(key)}">
            <a href="${esc(s.url)}" target="_blank" rel="noopener"${dot}>
              ${media(s)}
              <span class="card__body">
                <span class="card__top"><span class="card__n">${String(n).padStart(2, '0')}</span>${s.video ? '<span class="card__tag">video</span>' : ''}</span>
                <span class="card__name">${esc(s.name)}</span>
                ${s.meta ? `<span class="card__meta">${esc(s.meta)}</span>` : ''}
                <span class="card__host">${host(s.url)}</span>
              </span>
              <span class="go" aria-hidden="true">↗</span>
            </a>
          </li>`;
        }).join('')}
      </ul>
    </section>`).join('');

  // video di anteprima: al passaggio del mouse su desktop, quando la scheda è al centro su touch
  const play = (v) => {
    if (!v || reduced) return;
    if (!v.src) v.src = v.dataset.src;
    v.play().then(() => v.closest('.media').classList.add('is-playing')).catch(() => {});
  };
  const stop = (v) => { if (!v) return; v.pause(); v.closest('.media').classList.remove('is-playing'); };
  if (touch) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      const v = $('video', e.target);
      e.isIntersecting ? play(v) : stop(v);
    }), { rootMargin: '-35% 0px -35% 0px' });
    $$('.card').filter((c) => $('video', c)).forEach((c) => io.observe(c));
  } else {
    $$('.card').forEach((c) => {
      const v = $('video', c);
      if (!v) return;
      c.addEventListener('pointerenter', () => play(v));
      c.addEventListener('pointerleave', () => stop(v));
      c.addEventListener('focusin', () => play(v));
      c.addEventListener('focusout', () => stop(v));
    });
  }

  // entrata delle schede allo scorrimento
  if (!reduced && 'IntersectionObserver' in window) {
    const rio = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const siblings = $$('.card:not(.in), .hubs__list > li:not(.in)', e.target.parentElement);
      e.target.style.setProperty('--delay', `${Math.max(0, siblings.indexOf(e.target)) * 60}ms`);
      e.target.classList.add('in');
      rio.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('.card, .hubs__list > li').forEach((el) => { el.classList.add('pre'); rio.observe(el); });
  }

  // ricerca e filtri
  let filter = 'all';
  const q = $('#q');
  const apply = () => {
    const term = norm(q.value.trim());
    let visible = 0;
    $$('.group').forEach((sec) => {
      const inFilter = filter === 'all' || sec.dataset.group === filter;
      let shown = 0;
      $$('.card', sec).forEach((c) => {
        const ok = inFilter && (!term || c.dataset.key.includes(term));
        c.hidden = !ok;
        if (ok) { shown += 1; c.classList.add('in'); }
      });
      sec.hidden = shown === 0;
      $('.group__count', sec).textContent = shown;
      visible += shown;
    });
    $('.hubs').hidden = filter !== 'all' || !!term;
    $('#empty').hidden = visible > 0;
    // se la lista è già scorsa, riporta l'inizio dei risultati sotto la barra
    const bar = $('.bar').getBoundingClientRect().height;
    const top = $('#elenco').getBoundingClientRect().top + scrollY - bar;
    if (scrollY > top) scrollTo(0, top);
  };

  chips.addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (!b) return;
    filter = b.dataset.f;
    $$('.chip', chips).forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
    apply();
  });
  q.addEventListener('input', apply);
  addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
    if (e.key === 'Escape' && document.activeElement === q) { q.value = ''; apply(); }
  });

  document.documentElement.classList.add('ready');
})();

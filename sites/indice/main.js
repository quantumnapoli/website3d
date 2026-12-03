// Indice: costruisce l'elenco dei siti da data.js, con ricerca e filtro per collezione.
(() => {
  const { hubs, groups } = window.INDICE;
  const $ = (s) => document.querySelector(s);
  const host = (url) => new URL(url).host;
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const total = groups.reduce((n, g) => n + g.sites.length, 0);
  $('[data-total]').textContent = total;
  $('[data-groups]').textContent = groups.length;

  // raccolte (le pagine che a loro volta elencano una collezione)
  $('#hubs').innerHTML = hubs.map((h) => `
    <li><a class="hub" href="${h.url}" target="_blank" rel="noopener">
      <span class="hub__name">${h.name}</span>
      <span class="hub__host">${host(h.url)}</span>
      <span class="arrow" aria-hidden="true">↗</span>
    </a></li>`).join('');

  // filtri
  const chips = $('#chips');
  chips.innerHTML = [`<button type="button" class="chip" data-f="all" aria-pressed="true">Tutti <i>${total}</i></button>`]
    .concat(groups.map((g) => `<button type="button" class="chip" data-f="${g.id}" aria-pressed="false">${g.short || g.title} <i>${g.sites.length}</i></button>`))
    .join('');

  // gruppi
  let n = 0;
  $('#groups').innerHTML = groups.map((g) => `
    <section class="group" data-group="${g.id}" aria-labelledby="g-${g.id}">
      <div class="group__head">
        <h2 id="g-${g.id}">${g.title}</h2>
        <p>${g.lead}</p>
        <span class="group__count">${g.sites.length}</span>
      </div>
      <ol class="rows">
        ${g.sites.map((s) => {
          n += 1;
          const key = norm(`${s.name} ${s.meta} ${host(s.url)} ${g.title}`);
          const dot = s.color ? ` style="--dot:${s.color}"` : '';
          return `<li class="row" data-key="${key}" style="--i:${n}">
            <a href="${s.url}" target="_blank" rel="noopener"${dot}>
              <span class="row__n">${String(n).padStart(2, '0')}</span>
              <span class="row__name">${s.name}</span>
              <span class="row__meta">${s.meta || ''}</span>
              <span class="row__host">${host(s.url)}</span>
              <span class="arrow" aria-hidden="true">↗</span>
            </a>
          </li>`;
        }).join('')}
      </ol>
    </section>`).join('');

  let filter = 'all';
  const q = $('#q');
  const apply = () => {
    const term = norm(q.value.trim());
    let visible = 0;
    document.querySelectorAll('.group').forEach((sec) => {
      const inFilter = filter === 'all' || sec.dataset.group === filter;
      let shown = 0;
      sec.querySelectorAll('.row').forEach((r) => {
        const ok = inFilter && (!term || r.dataset.key.includes(term));
        r.hidden = !ok;
        if (ok) shown += 1;
      });
      sec.hidden = shown === 0;
      sec.querySelector('.group__count').textContent = shown;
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
    chips.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
    apply();
  });
  q.addEventListener('input', apply);
  addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
    if (e.key === 'Escape' && document.activeElement === q) { q.value = ''; apply(); }
  });

  document.documentElement.classList.add('ready');
})();

let playing;
for (const toggle of document.querySelectorAll('[data-preview]')) {
  const film = toggle.parentElement.querySelector('video');
  toggle.hidden = false;

  function reset() {
    film.hidden = true;
    toggle.textContent = 'Riproduci anteprima';
    if (playing === film) playing = undefined;
  }

  film.addEventListener('pause', reset);
  film.addEventListener('error', reset);
  film.addEventListener('ended', reset);

  toggle.addEventListener('click', async () => {
    if (!film.paused) {
      film.pause();
      return;
    }
    playing?.pause();
    playing = film;
    film.src ||= film.dataset.src;
    film.hidden = false;
    try {
      await film.play();
      toggle.textContent = 'Ferma anteprima';
    } catch {
      reset();
    }
  });
}

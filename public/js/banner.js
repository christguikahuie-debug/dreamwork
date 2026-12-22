(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const slides = [...hero.querySelectorAll('.hero-slide')];
  const dots = [...hero.querySelectorAll('.slide-dots button')];
  const pauseButton = hero.querySelector('.slide-pause');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (slides.length < 2) return;

  let current = 0;
  let paused = reducedMotion;
  let timer;

  if (reducedMotion) {
    pauseButton.textContent = '▶';
    pauseButton.setAttribute('aria-label', 'Reprendre le diaporama');
  }

  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle('on', i === current));
    dots.forEach((dot, i) => {
      const active = i === current;
      dot.classList.toggle('on', active);
      dot.setAttribute('aria-pressed', String(active));
    });
  }

  function stop() {
    clearInterval(timer);
    timer = undefined;
  }

  function play() {
    stop();
    if (!paused && !document.hidden) {
      timer = setInterval(() => show(current + 1), 5500);
    }
  }

  hero.querySelectorAll('[data-slide]').forEach(button => {
    button.addEventListener('click', () => {
      const target = button.dataset.slide;
      if (target === 'next') show(current + 1);
      else if (target === 'prev') show(current - 1);
      else show(Number(target));
      play();
    });
  });

  pauseButton.addEventListener('click', () => {
    paused = !paused;
    pauseButton.innerHTML = paused ? '&#x25B6;' : '&#x275A;&#x275A;';
    pauseButton.setAttribute('aria-label', paused ? 'Reprendre le diaporama' : 'Mettre le diaporama en pause');
    play();
  });

  document.addEventListener('visibilitychange', play);
  play();
})();

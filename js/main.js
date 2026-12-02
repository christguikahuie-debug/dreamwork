(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- Offres : chargées depuis data/offers.json (gérées par la page admin) ---- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wa = t => 'https://wa.me/905391118804?text=' + encodeURIComponent(t);
  fetch('data/offers.json', { cache: 'no-cache' }).then(r => r.json()).then(d => {
    const tickets = $('#tickets');
    tickets.replaceChildren();
    if (d.tickets.length) {
      d.tickets.forEach(t => {
        const article = document.createElement('article');
        article.className = 'tk';
        const route = document.createElement('div');
        route.className = 'rt';
        route.append(document.createTextNode(t.from ?? ''));
        const plane = document.createElement('i');
        plane.textContent = '✈';
        route.append(plane, document.createTextNode(t.to ?? ''));
        const airline = document.createElement('span');
        airline.textContent = t.airline ?? '';
        const price = document.createElement('strong');
        price.textContent = t.price ?? '';
        const note = document.createElement('small');
        note.textContent = t.note ?? '';
        const reserve = document.createElement('a');
        reserve.href = wa(`Bonjour, je suis intéressé par le billet ${t.from} → ${t.to} (${t.price}).`);
        reserve.target = '_blank';
        reserve.rel = 'noopener';
        reserve.textContent = 'Réserver';
        article.append(route, airline, price, note, reserve);
        tickets.append(article);
      });
    } else {
      const empty = document.createElement('p');
      empty.className = 'none';
      empty.textContent = 'Aucune offre affichée pour le moment. Écrivez-nous sur WhatsApp pour un devis.';
      tickets.append(empty);
    }
    const destinations = $('#dest');
    const visaCards = d.visas.map(x => {
      const button = document.createElement('button');
      if (x.image) {
        button.dataset.img = x.image;
        const image = document.createElement('img');
        image.src = x.image;
        image.alt = `Affiche visa de travail ${x.country ?? ''}`;
        image.loading = 'lazy';
        button.append(image);
      } else {
        const placeholder = document.createElement('div');
        placeholder.className = 'noimg';
        placeholder.textContent = x.flag || '🌍';
        button.append(placeholder);
      }
      const details = document.createElement('div');
      const country = document.createElement('strong');
      country.textContent = `${x.flag ?? ''} ${x.country ?? ''}`;
      details.append(country);
      [x.price, x.desc].forEach(value => {
        const span = document.createElement('span');
        span.textContent = value ?? '';
        details.append(span);
      });
      button.append(details);
      return button;
    });
    destinations.replaceChildren(...visaCards);
    const n = $('[data-n]'); if (n) n.dataset.n = d.visas.length;
  }).catch(() => {
    const message = document.createElement('p');
    message.className = 'none';
    message.textContent = 'Offres indisponibles. Lancez le site via un serveur (ex. php -S localhost:8000).';
    $('#tickets').replaceChildren(message);
  });

  /* ---- Onglets (routage par #hash) ---- */
  const views = $$('.view'), links = $$('#nav a, .brand');
  function show() {
    const id = (location.hash || '#accueil').slice(1);
    const v = views.find(x => x.id === id) || views[0];
    views.forEach(x => x.classList.toggle('on', x === v));
    $$('#nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + v.id));
    $('#nav').classList.remove('open');
    $('.burger').setAttribute('aria-expanded', 'false');
    scrollTo({ top: 0, behavior: 'instant' });
    document.title = (v.id === 'accueil' ? '' : v.querySelector('h2').textContent + ' – ') + 'Amiral Conseiller Travel';
    if (v.id === 'apropos') count();
  }
  addEventListener('hashchange', show);
  show();

  /* ---- Menu mobile ---- */
  $('.burger').onclick = e => {
    const o = $('#nav').classList.toggle('open');
    e.currentTarget.setAttribute('aria-expanded', o);
  };

  /* ---- Compteurs ---- */
  function count() {
    $$('[data-n]').forEach(el => {
      const end = +el.dataset.n, t0 = performance.now();
      (function tick(t) {
        const k = Math.min((t - t0) / 1200, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    });
  }

  /* ---- Lightbox (affiches et visas) ---- */
  const lb = $('#lb'), lbi = $('img', lb);
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-img]');
    if (t) { lbi.src = t.dataset.img.includes('/') ? t.dataset.img : 'img/' + t.dataset.img; lbi.alt = t.querySelector('img')?.alt || t.alt || ''; lb.hidden = false; return; }
    if (e.target === lb || e.target.closest('.lb button')) lb.hidden = true;
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') lb.hidden = true; });

  /* ---- Formulaire : message prêt à envoyer sur WhatsApp ---- */
  $('#send').onclick = () => {
    const f = $('#form');
    const nom = f.nom.value.trim();
    if (!nom) { f.nom.focus(); return; }
    const txt = `Bonjour, je m'appelle ${nom}. Projet : ${f.projet.value}.${f.msg.value.trim() ? ' ' + f.msg.value.trim() : ''}`;
    $('#ok').hidden = false;
    open('https://wa.me/905391118804?text=' + encodeURIComponent(txt), '_blank', 'noopener');
  };
})();

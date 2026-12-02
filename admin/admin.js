(() => {
  const $ = s => document.querySelector(s);
  const SCHEMA = {
    tickets: {
      title: "Billets d'avion", one: "Billet d'avion",
      fields: [['from', 'Départ (ex. Abidjan)'], ['to', 'Destination (ex. Paris)'], ['airline', 'Compagnie'], ['price', 'Prix (ex. 350 000 F CFA)'], ['note', 'Détails (dates, conditions)', 'textarea']]
    },
    visas: {
      title: 'Visas de travail', one: 'Visa de travail', image: true,
      fields: [['flag', 'Drapeau (emoji, ex. 🇵🇹)'], ['country', 'Pays'], ['price', 'Prix'], ['desc', 'Description', 'textarea']]
    }
  };
  let csrf = '', tab = 'tickets', data = { tickets: [], visas: [] };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; setTimeout(() => t.hidden = true, 2500); };
  const userFacingFormError = () => 'Impossible d’enregistrer cet élément. Veuillez réessayer.';

  async function api(a, body, extra = '') {
    const opt = { method: 'POST', headers: { 'X-CSRF': csrf } };
    if (body instanceof FormData) opt.body = body;
    else if (body) { opt.body = JSON.stringify(body); opt.headers['Content-Type'] = 'application/json'; }
    const r = await fetch('api.php?a=' + a + extra, opt);
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || 'Erreur');
    return j;
  }

  async function start() {
    const me = await (await fetch('api.php?a=me')).json();
    csrf = me.csrf;
    if (me.auth) { data = await api('list'); $('#login').hidden = true; $('#app').hidden = false; render(); }
    else { $('#login').hidden = false; $('#app').hidden = true; }
  }

  $('#lf').onsubmit = async e => {
    e.preventDefault();
    try { const r = await api('login', { password: $('#pw').value }); csrf = r.csrf; $('#pw').value = ''; $('#le').textContent = ''; start(); }
    catch { $('#le').textContent = 'Identifiants invalides ou erreur de connexion.'; }
  };
  $('#out').onclick = async e => { e.preventDefault(); await api('logout'); start(); };

  document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
    tab = b.dataset.t;
    document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    render();
  });

  function render() {
    const S = SCHEMA[tab], items = data[tab];
    $('#ttl').textContent = S.title + ' (' + items.length + ')';
    const list = $('#list');
    list.replaceChildren();

    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = 'Rien pour le moment. Cliquez sur « Ajouter ».';
      list.append(empty);
      return;
    }

    items.forEach(o => {
      const row = document.createElement('div');
      row.className = 'row';

      if (tab === 'visas' && o.image) {
        const img = document.createElement('img');
        img.src = '../' + o.image;
        img.alt = '';
        row.append(img);
      }

      const text = document.createElement('div');
      text.className = 't';
      const title = document.createElement('b');
      const details = document.createElement('span');

      if (tab === 'tickets') {
        title.textContent = (o.from ?? '') + ' → ' + (o.to ?? '');
        details.textContent = (o.airline ?? '') + ' · ' + (o.price ?? '');
      } else {
        title.textContent = (o.flag ?? '') + ' ' + (o.country ?? '');
        details.textContent = (o.price ?? '') + ' · ' + (o.desc ?? '');
      }
      text.append(title, details);
      row.append(text);

      const edit = document.createElement('button');
      edit.className = 'btn ghost sm';
      edit.dataset.e = o.id;
      edit.textContent = 'Modifier';
      const remove = document.createElement('button');
      remove.className = 'btn red sm';
      remove.dataset.d = o.id;
      remove.textContent = 'Supprimer';
      row.append(edit, remove);
      list.append(row);
    });
  }

  $('#list').onclick = async e => {
    const ed = e.target.dataset.e, del = e.target.dataset.d;
    if (ed) form(data[tab].find(o => o.id === ed));
    if (del && confirm('Supprimer cet élément définitivement ?')) {
      try { data = await api('delete', { type: tab, id: del }); render(); toast('Supprimé'); } catch { alert('Impossible de supprimer cet élément. Veuillez réessayer.'); }
    }
  };
  $('#add').onclick = () => form(null);

  function form(item) {
    const S = SCHEMA[tab], f = $('#df');
    f.replaceChildren();
    const heading = document.createElement('h1');
    heading.textContent = `${item ? 'Modifier' : 'Ajouter'} : ${S.one}`;
    f.append(heading);

    S.fields.forEach(([k, labelText, type]) => {
      const label = document.createElement('label');
      label.append(document.createTextNode(labelText));
      const control = document.createElement(type ? 'textarea' : 'input');
      control.name = k;
      control.value = item?.[k] ?? '';
      if (type) control.rows = 3;
      label.append(control);
      f.append(label);
    });

    if (S.image) {
      const label = document.createElement('label');
      label.append(document.createTextNode('Affiche (JPG, PNG, WEBP, 5 Mo max)'));
      const file = document.createElement('input');
      file.type = 'file';
      file.id = 'file';
      file.accept = 'image/jpeg,image/png,image/webp';
      label.append(file);
      f.append(label);

      const image = document.createElement('input');
      image.type = 'hidden';
      image.name = 'image';
      image.value = item?.image ?? '';
      f.append(image);

      const current = document.createElement('small');
      current.id = 'cur';
      current.textContent = item?.image ? 'Image actuelle : ' + item.image : '';
      f.append(current);
    }

    const error = document.createElement('p');
    error.className = 'err';
    error.id = 'fe';
    f.append(error);

    const actions = document.createElement('div');
    actions.className = 'acts';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'btn ghost';
    cancel.id = 'cancel';
    cancel.textContent = 'Annuler';
    const save = document.createElement('button');
    save.className = 'btn red';
    save.textContent = 'Enregistrer';
    actions.append(cancel, save);
    f.append(actions);
    $('#cancel').onclick = () => $('#dlg').close();
    f.onsubmit = async e => {
      e.preventDefault();
      const o = Object.fromEntries(new FormData(f)); o.type = tab; o.id = item?.id || '';
      try {
        const file = $('#file')?.files[0];
        if (file) { const fd = new FormData(); fd.append('f', file); o.image = (await api('upload', fd)).path; }
        data = await api('save', o); render(); $('#dlg').close(); toast('Enregistré');
      } catch { $('#fe').textContent = userFacingFormError(); }
    };
    $('#dlg').showModal();
  }
  start();
})();

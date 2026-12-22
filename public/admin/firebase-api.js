// Remplace l'ancien serveur : mêmes actions qu'avant, exécutées avec Firebase.
(() => {
  const db = firebase.firestore();
  const auth = firebase.auth();
  const pret = new Promise(ok => { const stop = auth.onAuthStateChanged(u => { stop(); ok(u); }); });

  // Copie une seule fois les offres de l'ancien document site/offers.
  async function migrer() {
    const marque = db.doc('site/migration');
    if ((await marque.get()).exists) return;
    const ancien = (await db.doc('site/offers').get()).data();
    const lot = db.batch();
    for (const type of ['tickets', 'visas']) {
      (ancien?.[type] || []).forEach((o, i) => {
        const { id, ...champs } = o;
        lot.set(db.collection(type).doc(id), { ...champs, created: Date.now() - i });
      });
    }
    lot.set(marque, { fait: true });
    await lot.commit();
  }

  // Réduit l'image pour qu'elle tienne dans un document Firestore.
  async function reduire(fichier) {
    const image = await createImageBitmap(fichier);
    const echelle = Math.min(1, 900 / Math.max(image.width, image.height));
    const toile = document.createElement('canvas');
    toile.width = Math.round(image.width * echelle);
    toile.height = Math.round(image.height * echelle);
    const ctx = toile.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, toile.width, toile.height);
    ctx.drawImage(image, 0, 0, toile.width, toile.height);
    const resultat = toile.toDataURL('image/jpeg', 0.8);
    if (resultat.length > 700000) throw new Error('Image trop lourde.');
    return resultat;
  }

  window.firebaseApi = {
    pret,
    connexion: (email, motDePasse) => auth.signInWithEmailAndPassword(email, motDePasse),
    async appel(action, corps) {
      if (action === 'logout') return auth.signOut();
      if (action === 'upload') return { path: await reduire(corps.get('f')) };
      if (action === 'list') await migrer();
      if (action === 'save') {
        const { type, id, ...champs } = corps;
        if (type === 'visas' ? !champs.country?.trim() : !(champs.from?.trim() && champs.to?.trim())) throw new Error('Champs obligatoires.');
        if (id) await db.collection(type).doc(id).update(champs);
        else await db.collection(type).add({ ...champs, created: Date.now() });
      }
      if (action === 'delete') await db.collection(corps.type).doc(corps.id).delete();
      return window.chargerOffres();
    }
  };
})();

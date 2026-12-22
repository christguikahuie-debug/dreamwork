// Lecture des offres dans Firestore.
window.chargerOffres = async () => {
  const lire = async nom => (await firebase.firestore().collection(nom).orderBy('created', 'desc').get())
    .docs.map(d => ({ ...d.data(), id: d.id }));
  const [tickets, visas] = await Promise.all([lire('tickets'), lire('visas')]);
  return { tickets, visas };
};

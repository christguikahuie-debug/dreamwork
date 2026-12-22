// Toutes les offres sont dans le document Firestore site/offers,
// avec la même forme que l'ancien data/offers.json.
const db = require('./firebase');
const ref = db.collection('site').doc('offers');
const complet = d => ({ tickets: [], visas: [], ...d });

module.exports = {
  async lire() {
    return complet((await ref.get()).data());
  },
  // Transaction : deux enregistrements simultanés ne s'écrasent pas.
  modifier(changer) {
    return db.runTransaction(async t => {
      const donnees = complet((await t.get(ref)).data());
      changer(donnees);
      t.set(ref, donnees);
      return donnees;
    });
  }
};

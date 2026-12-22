// Copie data/offers.json dans Firestore (à lancer une seule fois).
require('dotenv').config({ quiet: true });
const db = require('../server/firebase');
const donnees = require('../data/offers.json');

(async () => {
  const ref = db.collection('site').doc('offers');
  if ((await ref.get()).exists && !process.argv.includes('--force')) {
    console.log('Des données existent déjà : rien n\'a été modifié (--force pour écraser).');
    return;
  }
  await ref.set(donnees);
  console.log(`Importé : ${donnees.tickets.length} billet(s), ${donnees.visas.length} visa(s).`);
})().catch(e => { console.error(e.message); process.exitCode = 1; });

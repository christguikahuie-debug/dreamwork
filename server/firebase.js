const fs = require('fs');
const path = require('path');
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

// Clé de compte de service : contenu JSON (hébergeur) ou fichier local.
function lireCle() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  const fichier = path.resolve(__dirname, '..', process.env.FIREBASE_KEY_FILE || 'serviceAccountKey.json');
  if (!fs.existsSync(fichier)) throw new Error(`Clé Firebase introuvable : ${fichier} (voir README).`);
  return JSON.parse(fs.readFileSync(fichier, 'utf8'));
}

initializeApp({ credential: cert(lireCle()) });
module.exports = getFirestore();

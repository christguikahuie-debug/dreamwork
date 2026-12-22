# dreamwork
Votre plateforme utile pour tous renseignements.

## Installation (Node.js 22 ou plus récent)
1. `npm install`
2. Sur https://console.firebase.google.com : créer un projet, puis **Firestore Database > Créer une base de données** (mode production).
3. **Paramètres du projet > Comptes de service > Générer une nouvelle clé privée**. Renommer le fichier `serviceAccountKey.json` et le placer à la racine. Ne jamais le publier.
4. Copier `.env.example` en `.env`, puis changer `ADMIN_PASSWORD` et `SESSION_SECRET`.
5. `npm run importer` (copie les offres actuelles dans Firestore, une seule fois)
6. `npm start`, puis ouvrir http://localhost:3000 (admin : http://localhost:3000/admin/)

## Règles Firestore
Seul le serveur accède à la base. Garder les règles fermées :
`allow read, write: if false;`

## Images ajoutées par l'admin
Elles sont enregistrées dans `img/uploads/` sur le serveur (pas dans Firebase).

L'ancien code PHP est dans `_ancien_php/` (non utilisé).
ajout dunom utilisateur

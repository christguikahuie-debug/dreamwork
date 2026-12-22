require('dotenv').config({ quiet: true, override: true });
const { creerApp } = require('./server/app');
const store = require('./server/store');

for (const nom of ['ADMIN_PASSWORD', 'SESSION_SECRET']) {
  if (!process.env[nom]) throw new Error(`Variable ${nom} manquante (voir .env.example).`);
}

const port = process.env.PORT || 3000;
creerApp(store).listen(port, () => console.log(`Site lancé : http://localhost:${port}`));

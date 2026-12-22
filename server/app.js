const { rateLimit } = require('express-rate-limit');
const path = require('path');
const express = require('express');
const cookieSession = require('cookie-session');
const routesAdmin = require('./admin-routes');

const racine = path.join(__dirname, '..');

function creerApp(store) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieSession({
    name: 'session',
    secret: process.env.SESSION_SECRET,
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000
  }));

  // Lecture publique des offres (remplace data/offers.json)
  app.get('/api/offers', async (req, res) => {
    res.set('Cache-Control', 'no-cache').json(await store.lire());
  });
  app.post('/api/admin', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  skip: req => req.query.a !== 'login'
}));
  app.use('/api/admin', routesAdmin(store));

  // Seuls ces dossiers sont publics : le code serveur et la clé Firebase ne le sont pas.
  for (const dossier of ['css', 'js', 'img', 'admin']) {
    app.use(`/${dossier}`, express.static(path.join(racine, dossier)));
  }
  app.get(['/', '/index.html'], (req, res) => res.sendFile(path.join(racine, 'index.html')));

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({ error: 'Erreur du serveur.' });
  });
  return app;
}

module.exports = { creerApp };

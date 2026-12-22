// Remplace admin/api.php (mêmes actions, mêmes réponses).
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const express = require('express');
const multer = require('multer');

const UPLOADS = path.join(__dirname, '..', 'img', 'uploads');
const CHAMPS = {
  tickets: ['from', 'to', 'airline', 'price', 'note'],
  visas: ['flag', 'country', 'price', 'desc']
};
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

const hasard = n => crypto.randomBytes(n).toString('hex');
const hacher = v => crypto.createHash('sha256').update(String(v)).digest();
const egal = (a, b) => crypto.timingSafeEqual(hacher(a), hacher(b));
const nettoyer = (v, n = 200) => [...String(v ?? '').replace(/<[^>]*>?/g, '').trim()].slice(0, n).join('');
const erreur = (res, code, message) => res.status(code).json({ error: message });

// Le type d'image est vérifié sur le contenu du fichier, pas sur son nom.
function extension(b) {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

module.exports = store => {
  const router = express.Router();

  router.all('/', async (req, res) => {
    const action = req.query.a;
    const corps = req.body || {};
    req.session.csrf ||= hasard(16);

    if (action === 'me') return res.json({ auth: !!req.session.ok, csrf: req.session.csrf });
    if (req.method !== 'POST') return erreur(res, 405, 'Méthode non autorisée.');

    if (action === 'login') {
      const bonNom = egal(process.env.ADMIN_USER, corps.username ?? '');
      const bonMotDePasse = egal(process.env.ADMIN_PASSWORD, corps.password ?? '');
      if (bonNom && bonMotDePasse) {
        req.session = { ok: true, csrf: hasard(16) };
        return res.json({ auth: true, csrf: req.session.csrf });
      }
      await new Promise(r => setTimeout(r, 1000));
      return erreur(res, 401, 'Nom d\'utilisateur ou mot de passe incorrect.');
    }

    if (!req.session.ok) return erreur(res, 401, 'Connexion requise.');
    if (!egal(req.session.csrf, req.get('X-CSRF') || '')) return erreur(res, 403, 'Session expirée, rechargez la page.');

    if (action === 'logout') { req.session = null; return res.json({ ok: true }); }
    if (action === 'list') return res.json(await store.lire());

    if (action === 'upload') {
      try {
        await new Promise((ok, ko) => upload.single('f')(req, res, e => e ? ko(e) : ok()));
      } catch { return erreur(res, 422, 'Fichier invalide (5 Mo max).'); }
      if (!req.file) return erreur(res, 422, 'Fichier invalide (5 Mo max).');
      const ext = extension(req.file.buffer);
      if (!ext) return erreur(res, 422, 'Formats acceptés : JPG, PNG, WEBP.');
      const nom = `${hasard(8)}.${ext}`;
      await fs.mkdir(UPLOADS, { recursive: true });
      await fs.writeFile(path.join(UPLOADS, nom), req.file.buffer);
      return res.json({ path: `img/uploads/${nom}` });
    }

    const type = corps.type;
    if (!['tickets', 'visas'].includes(type)) return erreur(res, 400, 'Type invalide.');

    if (action === 'save') {
      const item = { id: nettoyer(corps.id, 40) };
      for (const c of CHAMPS[type]) item[c] = nettoyer(corps[c], c === 'desc' || c === 'note' ? 300 : 80);
      if (type === 'visas') {
        const img = String(corps.image ?? '');
        item.image = /^img\/(uploads\/)?[\w.-]+\.(jpe?g|png|webp)$/i.test(img) ? img : '';
        if (!item.country) return erreur(res, 422, 'Le pays est obligatoire.');
      } else if (!item.from || !item.to) {
        return erreur(res, 422, 'Départ et destination obligatoires.');
      }
      const nouveau = !item.id;
      if (nouveau) item.id = type[0] + hasard(8);
      return res.json(await store.modifier(d => {
        if (nouveau) d[type].unshift(item);
        else d[type] = d[type].map(o => o.id === item.id ? item : o);
      }));
    }

    if (action === 'delete') {
      let images = [];
      const donnees = await store.modifier(d => {
        images = d[type].filter(o => o.id === corps.id && o.image?.startsWith('img/uploads/')).map(o => o.image);
        d[type] = d[type].filter(o => o.id !== corps.id);
      });
      for (const img of images) await fs.unlink(path.join(UPLOADS, path.basename(img))).catch(() => {});
      return res.json(donnees);
    }

    return erreur(res, 404, 'Action inconnue.');
  });

  return router;
};

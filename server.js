require('dotenv').config();
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const session = require('express-session');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// MIDDLEWARE SÉCURITÉ & PERFORMANCE
// ============================================
app.use(helmet({
  contentSecurityPolicy: false
}));
app.use(compression());

// Rate limiting
const limiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX || 100,
  message: 'Trop de requêtes, veuillez réessayer plus tard.'
});
app.use('/api/', limiter);

// ============================================
// CONFIGURATION EXPRESS
// ============================================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: process.env.NODE_ENV === 'production' ? '30d' : '0',
  etag: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Sessions
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24h
  }
}));

// ============================================
// MIDDLEWARE SEO GLOBAL
// ============================================
const seoMiddleware = require('./middleware/seo');
app.use(seoMiddleware);

// Variables globales pour les vues
app.use((req, res, next) => {
  res.locals.baseUrl = process.env.BASE_URL || `http://localhost:${PORT}`;
  res.locals.currentYear = new Date().getFullYear();
  res.locals.currentPath = req.path;
  next();
});

// ============================================
// ROUTES
// ============================================
const pageRoutes = require('./routes/pages');
const apiRoutes = require('./routes/api');
const simulationRoutes = require('./routes/simulation');

app.use('/', pageRoutes);
app.use('/api', apiRoutes);
app.use('/simulation', simulationRoutes);

// ============================================
// ROBOTS.TXT & SITEMAP
// ============================================
app.get('/robots.txt', (req, res) => {
  const baseUrl = process.env.BASE_URL || `http://localhost:${PORT}`;
  res.type('text/plain');
  res.send(`User-agent: *
Allow: /
Disallow: /api/
Disallow: /simulation/save

Sitemap: ${baseUrl}/sitemap.xml`);
});

app.get('/sitemap.xml', require('./utils/sitemap'));

// ============================================
// GESTION D'ERREURS
// ============================================
// 404
app.use((req, res) => {
  res.status(404).render('pages/404', {
    seo: {
      title: 'Page introuvable - Immo Rentable',
      description: 'La page que vous recherchez n\'existe pas.',
      canonical: '',
      noindex: true
    }
  });
});

// 500
app.use((err, req, res, next) => {
  console.error('Erreur serveur:', err);
  res.status(500).render('pages/500', {
    seo: {
      title: 'Erreur serveur - Immo Rentable',
      description: 'Une erreur est survenue.',
      canonical: '',
      noindex: true
    }
  });
});

// ============================================
// DÉMARRAGE
// ============================================
app.listen(PORT, () => {
  console.log(`\n🏠 Immo Rentable démarré sur http://localhost:${PORT}`);
  console.log(`📊 Environnement: ${process.env.NODE_ENV || 'development'}\n`);
});

module.exports = app;

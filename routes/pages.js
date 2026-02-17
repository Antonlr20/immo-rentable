const express = require('express');
const router = express.Router();
const pageController = require('../controllers/pageController');

// ============================================
// PAGES STATIQUES (SEO)
// ============================================

// Accueil
router.get('/', pageController.home);

// Simulateur de rentabilité
router.get('/simulateur', pageController.simulateur);

// Estimateur de travaux
router.get('/estimateur-travaux', pageController.estimateurTravaux);

// Prix immobilier (liste des villes)
router.get('/prix-immobilier', pageController.prixImmobilier);

// Prix immobilier par ville (pages SEO dynamiques)
router.get('/prix-immobilier/:slug', pageController.prixVille);

// Guide investissement
router.get('/guide', pageController.guide);

// Mentions légales
router.get('/mentions-legales', (req, res) => {
  res.locals.seo = {
    ...res.locals.seo,
    title: 'Mentions légales — Immo Rentable',
    description: 'Mentions légales du site Immo Rentable.',
    noindex: true
  };
  res.render('pages/mentions-legales');
});

module.exports = router;

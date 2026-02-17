const express = require('express');
const router = express.Router();
const apiController = require('../controllers/apiController');

// ============================================
// API DVF - Données de transactions
// ============================================

// Recherche DVF par code postal / commune
router.get('/dvf/recherche', apiController.rechercheDVF);

// Prix moyens par commune
router.get('/dvf/prix-moyens/:codePostal', apiController.prixMoyens);

// ============================================
// API CALCULS
// ============================================

// Calcul frais de notaire
router.post('/calcul/frais-notaire', apiController.calculFraisNotaire);

// Calcul mensualité emprunt
router.post('/calcul/mensualite', apiController.calculMensualite);

// Calcul rentabilité complète
router.post('/calcul/rentabilite', apiController.calculRentabilite);

// ============================================
// API TRAVAUX
// ============================================

// Récupérer la grille de travaux
router.get('/travaux/grille', apiController.grilleTravaux);

// Estimation rapide des travaux par type de rénovation
router.post('/travaux/estimation', apiController.estimationTravaux);

// ============================================
// API VILLES (autocomplétion)
// ============================================
router.get('/villes/search', apiController.searchVilles);

module.exports = router;
